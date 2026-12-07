import {env} from 'cloudflare:workers';
import {stockRemaining} from './stock-capacity';
import {AppError} from './booking-logic';
import {applyPricing,dateValue,dates,minor,major,type BatchPricingContext} from './commerce';
import {applyAgencyUnitPricing,priceCurrencies,type AgencyPriceContext} from './agency-pricing-core';
import {addonApplies,addonInteger,addonOptionId,addonPoolId,addonText,normalizeAddonInputs,peakQuantity,pendingStocks,validateAddonSelection} from './addon-core';
import {addonLocales,emptyAddonModel,type AddonDefinition,type AddonModel,type AddonSnapshot,type AddonStock} from './addon-types';
import type {Product} from './catalog';
import {bookingWindow} from './product-rules';

const db=()=>{if(!env.DB)throw new AppError('데이터베이스 연결이 필요합니다.',503);return env.DB;};
export type AddonBatchData={models:any[];calendar:any[];pools:any[]};
export type AddonData={model:AddonModel;modelRevision:number;revision:number;calendar:any[];pools:any[];sharedPools:any[];used:any[]};
export async function addonData(productId:string,from:string,to:string,context?:BatchPricingContext):Promise<AddonData>{
 if(context?.addonData){const model=context.addonData.models.find(m=>m.product_id===productId);return {model:model?JSON.parse(model.document):emptyAddonModel(),modelRevision:model?.revision??0,revision:context.revision,calendar:context.addonData.calendar.filter(c=>c.product_id===productId&&c.date>=from&&c.date<=to),pools:context.addonData.pools.filter(c=>c.product_id===productId&&c.date>=from&&c.date<=to),sharedPools:context.poolRows.filter(c=>c.product_id===productId&&c.date>=from&&c.date<=to),used:context.used.filter(c=>c.product_id===productId&&c.date>=from&&c.date<=to)};}
 const r=await db().batch<any>([
  db().prepare('SELECT document,revision FROM product_addon_models WHERE product_id=?').bind(productId),
  db().prepare('SELECT * FROM addon_calendar WHERE product_id=? AND date>=? AND date<=?').bind(productId,from,to),
  db().prepare('SELECT * FROM addon_pool_calendar WHERE product_id=? AND date>=? AND date<=?').bind(productId,from,to),
  db().prepare('SELECT * FROM pool_calendar WHERE product_id=? AND date>=? AND date<=?').bind(productId,from,to),
  db().prepare("SELECT a.* FROM all_stock_allocations a JOIN bookings b ON b.id=a.booking_id WHERE a.product_id=? AND a.date>=? AND a.date<=? AND b.status IN ('REQUESTED','CONFIRMED')").bind(productId,from,to),
  db().prepare("SELECT COALESCE((SELECT revision FROM commerce_state WHERE id='global'),0) AS revision")
 ]),m=r[0].results[0];return {model:m?JSON.parse(m.document):emptyAddonModel(),modelRevision:m?.revision??0,revision:r[5].results[0].revision,calendar:r[1].results,pools:r[2].results,sharedPools:r[3].results,used:r[4].results};
}
const minute=(v:string)=>v==='24:00'?1440:Number(v.slice(0,2))*60+Number(v.slice(3));
export function addonStock(a:AddonDefinition,quantity:number,product:Product,base:any):AddonStock|null{
 if(a.inventory==='UNLIMITED')return null;
 if(a.inventory==='DAILY')return {addonId:a.id,kind:'DAILY',poolId:addonPoolId(a.id),optionId:addonOptionId(a.id),slotId:'day',quantity,startMinute:0,endMinute:1440};
 const pool=product.sellingModel?.pools.find(p=>p.id===a.poolId),sel=base.selection;
 if(!pool||!sel)throw new AppError('Select a package time slot for shared add-on stock.',409);
 const start=minute(sel.start),end=minute(sel.end),slot=pool.slots.find(s=>s.enabled&&minute(s.start)<=start&&minute(s.end)>=end);
 if(!slot)throw new AppError('The add-on stock pool does not cover the selected time.',409);
 return {addonId:a.id,kind:'SHARED',poolId:pool.id,optionId:addonOptionId(a.id),slotId:slot.id,quantity,startMinute:pool.scope==='DAY'?0:start,endMinute:pool.scope==='DAY'?1440:end};
}
export function addonCapacity(data:AddonData,stock:AddonStock,date:string){const row=stock.kind==='DAILY'?data.pools.find(c=>c.addon_id===stock.addonId&&c.date===date):data.sharedPools.find(c=>c.pool_id===stock.poolId&&c.date===date);return row&&!row.blackout?row.capacity:null;}
function existingRows(data:AddonData,poolId:string,date:string,exclude=''){return data.used.filter(r=>r.pool_id===poolId&&r.date===date&&r.booking_id!==exclude).map(r=>({startMinute:r.start_minute,endMinute:r.end_minute,quantity:r.quantity}));}
export function assertAddonStock(snapshot:any,data:AddonData,exclude=''){
 const pending=pendingStocks(snapshot);for(const a of snapshot.addOns??[]){const stock=a.stock as AddonStock|null;if(!stock)continue;const capacity=addonCapacity(data,stock,snapshot.serviceDate),demand=pending.filter(p=>p.poolId===stock.poolId);if(capacity===null||capacity!==-1&&peakQuantity([...existingRows(data,stock.poolId,snapshot.serviceDate,exclude),...demand])>capacity)throw new AppError('Insufficient combined stock for the service and add-ons.',409);}
}
async function supplierReady(definitions:AddonDefinition[]){const refs=definitions.filter(a=>a.supplierId);if(!refs.length)return;
 const valid=await db().prepare("SELECT COUNT(*) AS n FROM json_each(?) a WHERE EXISTS(SELECT 1 FROM suppliers s WHERE s.id=json_extract(a.value,'$.supplierId') AND s.status='ACTIVE') AND (json_extract(a.value,'$.resourceId')='' OR EXISTS(SELECT 1 FROM supplier_resources r WHERE r.id=json_extract(a.value,'$.resourceId') AND r.supplier_id=json_extract(a.value,'$.supplierId') AND r.status='ACTIVE'))").bind(JSON.stringify(refs.map(a=>({supplierId:a.supplierId,resourceId:a.resourceId})))).first<any>();if(valid.n!==refs.length)throw new AppError('The add-on supplier or resource is inactive.',409);
}
async function availableSupplierIds(definitions:AddonDefinition[]){const rows=await db().prepare("SELECT json_extract(a.value,'$.id') AS id FROM json_each(?) a WHERE json_extract(a.value,'$.supplierId')='' OR (EXISTS(SELECT 1 FROM suppliers s WHERE s.id=json_extract(a.value,'$.supplierId') AND s.status='ACTIVE') AND (json_extract(a.value,'$.resourceId')='' OR EXISTS(SELECT 1 FROM supplier_resources r WHERE r.id=json_extract(a.value,'$.resourceId') AND r.supplier_id=json_extract(a.value,'$.supplierId') AND r.status='ACTIVE')))").bind(JSON.stringify(definitions.map(a=>({id:a.id,supplierId:a.supplierId,resourceId:a.resourceId})))).all<any>();return new Set(rows.results.map(r=>r.id));}
export async function withAddons(base:any,input:any,product:Product,context?:BatchPricingContext,agency?:AgencyPriceContext,exclude=''){
 const selections=normalizeAddonInputs(input.addOns);if(!selections.length)return base;
 const data=await addonData(product.id,base.serviceDate,base.serviceDate,context);if(data.revision!==base.commerceRevision)throw new AppError('Pricing changed. Refresh and review again.',409);
 const selected=validateAddonSelection(data.model,selections,base.selection?.packageId??'',base.quantity);await supplierReady(selected.map(s=>s.definition));
 const locale=(addonLocales as readonly string[]).includes(input.locale)?input.locale:'ko',currency=product.currency??'KRW',addOns:AddonSnapshot[]=[],lines:any[]=[];
 const amountMinor=(n:number)=>{const value=Math.round(n*10**priceCurrencies[currency]);if(!Number.isSafeInteger(value))throw new AppError('Check the add-on amount.');return value};let extraBase=0,extraDelta=0,hasPlan=false;
 for(const {definition:a,quantity}of selected){const row=data.calendar.find(r=>r.addon_id===a.id&&r.date===base.serviceDate);if(!row||row.blackout)throw new AppError('The add-on is closed or not configured for this date.',409);
  const unitPrice=row.price===null?a.unitPrice:major(row.price,currency),text=addonText(a,locale),calc=applyAgencyUnitPricing(a.applyAgencyPricing?agency:undefined,{productId:product.id,packageId:base.selection?.packageId,optionId:addonOptionId(a.id),date:base.serviceDate,currency},[{type:'UNIT',label:text.name,count:quantity,unitPrice}]),priced=calc.lines[0],stock=addonStock(a,quantity,product,base);
  addOns.push({id:a.id,...text,names:Object.fromEntries(addonLocales.map(l=>[l,addonText(a,l).name])),quantity,unitPrice:priced.unitPrice,total:priced.total,applyAgencyPricing:a.applyAgencyPricing,modelRevision:data.modelRevision,stock,...(calc.agencyPricing?{agencyPricing:calc.agencyPricing}:{})});
  lines.push({...priced,type:'ADDON',addonId:a.id});extraBase+=minor(unitPrice,currency)*quantity;extraDelta+=calc.grossMinor-minor(unitPrice,currency)*quantity;hasPlan=hasPlan||!!calc.agencyPricing;
 }
 const baseLines=base.pricing.lines??[{type:product.unit==='PERSON'?'ADULT':'UNIT',label:product.unit==='PERSON'?'성인':'예약 수량',count:base.quantity,unitPrice:base.pricing.unitPrice,total:base.pricing.gross}],allLines=[...baseLines,...lines],gross=allLines.reduce((n,l)=>n+minor(l.unitPrice,currency)*l.count,0),priced=await applyPricing(product,base.serviceDate,gross,base.commerceRevision,base.pricing.unitPrice,allLines,context);
 if(base.pricing.agencyPricing||hasPlan){const p=base.pricing.agencyPricing;priced.pricing={...priced.pricing,agencyPricing:{baseGross:major((p?amountMinor(p.baseGross):amountMinor(base.pricing.gross))+extraBase,currency),adjustment:major((p?amountMinor(p.adjustment):0)+extraDelta,currency),revision:agency?.revision??base.commerceRevision,rounding:'HALF_UP_PER_UNIT',precision:p?.precision??Math.min(priceCurrencies[currency],agency?.document.precision??priceCurrencies[currency])}} as any;}
 const snapshot={...base,...priced,addOns,locale};assertAddonStock(snapshot,data,exclude);return snapshot;
}
export async function publicAddonAvailability(product:Product,date:string,packageId:string,optionId:string,slotId:string,locale:string,agency:AgencyPriceContext,exclude=''){
 date=dateValue(date);const data=await addonData(product.id,date,date);if(data.revision!==agency.revision)throw new AppError('Pricing changed. Refresh and review again.',409);const pkg=product.sellingModel?.packages.find(p=>p.id===packageId),opt=pkg?.options.find(o=>o.id===optionId),basePool=product.sellingModel?.pools.find(p=>p.id===opt?.poolId),slot=basePool?.slots.find(s=>s.id===slotId&&s.enabled&&opt?.slotIds.includes(s.id)),base={selection:slot?{start:slot.start,end:slot.end}:undefined},currency=product.currency??'KRW',publicContext={...agency,publicOnly:true,agencyId:null};
 const supplierIds=await availableSupplierIds(data.model.addons);let windowOpen=false;try{windowOpen=bookingWindow({...product,bookingRules:opt?.bookingRules??product.bookingRules},date,slot?.start??'24:00').open}catch{}
 const addons=data.model.addons.filter(a=>addonApplies(a,packageId)).map(a=>{const row=data.calendar.find(r=>r.addon_id===a.id),text=addonText(a,locale);let stock:AddonStock|null=null,ready=windowOpen&&supplierIds.has(a.id);try{stock=addonStock(a,1,product,base)}catch{ready=false}const capacity=stock?addonCapacity(data,stock,date):null,used=stock?peakQuantity(existingRows(data,stock.poolId,date,exclude).map(r=>({...r,startMinute:Math.max(r.startMinute,stock!.startMinute),endMinute:Math.min(r.endMinute,stock!.endMinute)})).filter(r=>r.startMinute<r.endMinute)):0,remaining=stock?stockRemaining(capacity??0,used):null;
  const raw=row?.price===null||row?.price===undefined?a.unitPrice:major(row.price,currency),unitPrice=applyAgencyUnitPricing(a.applyAgencyPricing?publicContext:undefined,{productId:product.id,packageId,optionId:addonOptionId(a.id),date,currency},[{type:'UNIT',label:text.name,count:1,unitPrice:raw}]).lines[0].unitPrice;
  return {id:a.id,...text,unitPrice,currency,maxQuantity:a.maxQuantity,limitToBookingQuantity:a.limitToBookingQuantity,inventory:a.inventory,remaining,...(capacity===-1?{unlimited:true}:{}),configured:!!row,blackout:!!row?.blackout,available:ready&&!!row&&!row.blackout&&(!stock||capacity!==null&&(remaining===null||remaining>0))};});
 return {productId:product.id,date,revision:data.revision,addons};
}
