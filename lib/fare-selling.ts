import {env} from 'cloudflare:workers';
import {stockRemaining} from './stock-capacity';
import {AppError} from './booking-logic';
import {applyPricing,major,minor,type BatchPricingContext} from './commerce';
import type {Product} from './catalog';
import type {SaleOption,StockPool,TimeSlot,TourPackage} from './selling-types';
import type {AgencyPriceContext} from './agency-pricing-core';
import {fareStockDemands} from './fare-categories';
import {fareSelectionRates,type FareCalendarRow} from './fare-calendar-core';
import {fareUsage,fareUsageProjection,fareUsageRows,type FareBookingUsage} from './fare-stock';
import {peakQuantity} from './addon-core';
import {selectedClassification} from './catalog-organization-types';
import {effectiveBookingRequirements} from './booking-requirements';
import {packageServiceDetailsField} from './package-service-details';
import {packagePickupField} from './package-pickup';
import {freezeOperations,operationDateAvailable} from './package-operations';
import {assertSupplierSelection,perOrderReady} from './supplier-package-source';

export type FareSellingData={optionRows:any[];poolRows:any[];used:any[];fareRows:FareCalendarRow[];fareBookings:FareBookingUsage[]};
export async function fareSellingData(pid:string,from:string,to:string,context?:Partial<FareSellingData>):Promise<FareSellingData>{
 const source=env.DB;const get=async(key:keyof FareSellingData,sql:string)=>{if(context?.[key]!==undefined)return context[key]!;if(!source)throw new AppError('A local fare data source is required.',503);return (await source.prepare(sql).bind(pid,from,to).all<any>()).results;};
 const [optionRows,poolRows,used,fareRows,bookings]=await Promise.all([
  get('optionRows','SELECT * FROM option_calendar WHERE product_id=? AND date>=? AND date<=?'),get('poolRows','SELECT * FROM pool_calendar WHERE product_id=? AND date>=? AND date<=?'),
  get('used',"SELECT a.* FROM all_stock_allocations a JOIN bookings b ON b.id=a.booking_id WHERE a.product_id=? AND a.date>=? AND a.date<=? AND b.status IN ('REQUESTED','CONFIRMED')"),
  get('fareRows','SELECT * FROM fare_calendar WHERE product_id=? AND date>=? AND date<=?'),get('fareBookings',fareUsageProjection+" WHERE b.product_id=? AND b.service_date>=? AND b.service_date<=? AND b.status IN ('REQUESTED','CONFIRMED')")]);
 const match=(r:any)=>r.product_id===pid&&r.date>=from&&r.date<=to;return {optionRows:optionRows.filter(match),poolRows:poolRows.filter(match),used:used.filter(match),fareRows:fareRows.filter(match) as FareCalendarRow[],fareBookings:fareUsageRows(bookings).filter(match)};
}
const peak=(rows:any[],start:number,end:number)=>peakQuantity(rows.filter(r=>r.start_minute<end&&r.end_minute>start).map(r=>({startMinute:Math.max(start,r.start_minute),endMinute:Math.min(end,r.end_minute),quantity:r.quantity})));
export function fareCalendarDay(product:Product,option:SaleOption,pools:StockPool[],slot:TimeSlot,date:string,data:FareSellingData,excludeBookingId='',admin=false){
 const currency=product.currency??'KRW',row=data.optionRows.find(r=>r.option_id===option.id&&r.slot_id===slot.id&&r.date===date),used=fareUsage(data.fareBookings,product.id,option.id,slot.id,date,excludeBookingId),optionRemaining=Math.max(0,row?.quota===null||row?.quota===undefined?100:row.quota-used.optionUsed);
 const fares=option.fareCategories!.filter(c=>admin||c.enabled).map(category=>{
  const daily=data.fareRows.find(r=>r.option_id===option.id&&r.fare_id===category.id&&r.date===date&&r.slot_id===slot.id);let stock:any,capacity=0,poolUsed=0,poolConfigured=false,poolBlackout=true;
  try{stock=fareStockDemands(option.fareCategories!,{[category.id]:1},option,pools,slot.id)[0];const pd=data.poolRows.find(r=>r.pool_id===stock.poolId&&r.date===date);capacity=pd?.capacity??0;poolConfigured=!!pd;poolBlackout=!!pd?.blackout;poolUsed=peak(data.used.filter(r=>r.pool_id===stock.poolId&&r.date===date&&r.booking_id!==excludeBookingId),stock.startMinute,stock.endMinute)}catch(error){if(!(error instanceof AppError))throw error;}
  const poolRemaining=stockRemaining(capacity,poolUsed),fareUsed=used.fares[category.id]??0,quotaRemaining=daily?.quota===null||daily?.quota===undefined?100:Math.max(0,daily.quota-fareUsed),physical=!stock?0:poolRemaining===null?100:stock.unit==='UNIT'?(poolRemaining>=stock.quantity?100:0):stock.quantity===0?100:poolRemaining,remaining=Math.min(100,optionRemaining,quotaRemaining,physical),available=category.enabled&&!!row&&!row.blackout&&poolConfigured&&!poolBlackout&&!daily?.blackout&&remaining>0;
  return {id:category.id,kind:category.kind,name:category.name,price:daily?.price_minor===null||daily?.price_minor===undefined?category.price:major(daily.price_minor,currency),overridePrice:daily?.price_minor===null||daily?.price_minor===undefined?null:major(daily.price_minor,currency),quota:daily?.quota??null,used:fareUsed,remaining,blackout:!!daily?.blackout,configured:!!daily,poolId:stock?.poolId??category.inventory?.poolId??option.poolId,poolConfigured,poolBlackout,poolCapacity:capacity,poolUsed,poolRemaining,...(capacity===-1?{poolUnlimited:true,...(row?.quota===null||row?.quota===undefined?daily?.quota===null||daily?.quota===undefined?{unlimited:true}:{}:{} )}:{}),note:admin?(daily?.note??''):'',available};
 });
 return {fares,optionUsed:used.optionUsed,optionRemaining,remaining:Math.max(0,...fares.filter(f=>f.available).map(f=>f.remaining)),available:fares.some(f=>f.available),...(fares.some(f=>f.available&&f.unlimited)?{unlimited:true}:{})};
}
export async function quoteFareSelling(input:any,product:Product,rev:number,pkg:TourPackage,option:SaleOption,pool:StockPool,slot:TimeSlot,date:string,window:any,excludeBookingId='',context?:BatchPricingContext,agency?:AgencyPriceContext){
 if(['adults','children','infants'].some(k=>Object.hasOwn(input,k)))throw new AppError('Select the passenger fare quantities using their category identities.');
 const data=await fareSellingData(product.id,date,date,context),pricedFares=fareSelectionRates(option.fareCategories!,input.fareCounts,{minPeople:option.minPax,maxPeople:option.maxPax,minAdults:option.minAdults},{productId:product.id,optionId:option.id},date,slot.id,data.fareRows,value=>minor(value,product.currency??'KRW'));
 const day=fareCalendarDay(product,option,product.sellingModel!.pools,slot,date,data,excludeBookingId),selected=pricedFares.fares;
 if(!day.available||!operationDateAvailable(pkg.operations,date,window.timezone))throw new AppError('The selected passenger fares are not available for this service date.',409);
 const common=data.optionRows.find(r=>r.option_id===option.id&&r.slot_id===slot.id&&r.date===date);if(common?.quota!==null&&common?.quota!==undefined&&pricedFares.travelers+day.optionUsed>common.quota)throw new AppError('The selected passenger fares exceed the common option quota.',409);
 for(const fare of selected){const current=day.fares.find(f=>f.id===fare.id);if(!current?.available||current.remaining<fare.count)throw new AppError('The selected passenger fare inventory or quota is insufficient.',409);}
 const stocks=fareStockDemands(option.fareCategories!,pricedFares.counts,option,product.sellingModel!.pools,slot.id);
 for(const stock of stocks){const pd=data.poolRows.find(r=>r.pool_id===stock.poolId&&r.date===date),used=peak(data.used.filter(r=>r.pool_id===stock.poolId&&r.date===date&&r.booking_id!==excludeBookingId),stock.startMinute,stock.endMinute);if(!pd||pd.blackout||pd.capacity!==-1&&pd.capacity<used+stock.quantity)throw new AppError('The selected passenger fares exceed their shared stock.',409);}
 if(pkg.operations?.voucherSource==='PER_ORDER'&&!await perOrderReady(pkg.operations,product.id,option.id))throw new AppError('The supplier ticket source is not ready for this option.',409);
 const currency=product.currency??'KRW',breakdown=pricedFares.lines.map(line=>({type:line.type,fareId:line.fareId,label:line.label,count:line.count,unitPrice:major(line.unitPriceMinor,currency),total:major(line.totalMinor,currency)})),quantity=pricedFares.travelers,priced=await applyPricing(product,date,pricedFares.grossMinor,rev,undefined,breakdown,context,agency?{context:agency,quantity,packageId:pkg.id,optionId:option.id,slotId:slot.id}:undefined),{sellingModel:_model,...productSnapshot}=product;
 const selection={packageId:pkg.id,packageName:pkg.name,optionId:option.id,optionName:option.name,slotId:slot.id,slotName:slot.name,start:slot.start,end:slot.end,adults:pricedFares.adults,children:pricedFares.children,infants:pricedFares.infants,fares:selected,quantity,pricingMode:'PAX' as const,language:option.language,pickup:option.pickup,...packageServiceDetailsField(pkg.serviceDetails),...packagePickupField(pkg.pickupSettings),childMinAge:option.childMinAge,childMaxAge:option.childMaxAge},operations=freezeOperations(pkg.operations,{serviceDate:date,timezone:window.timezone,travelers:quantity,selection});
 const snapshot={...(operations?{operations}:{}),product:productSnapshot,classification:selectedClassification(product,pkg.id),serviceDate:date,quantity,travelers:quantity,luggage:0,timezone:window.timezone,bookingCutoffAt:window.cutoffAt,bookingRules:window.bookingRules,bookingRequirements:effectiveBookingRequirements(product,option),commerceRevision:rev,...priced,selection,stock:stocks[0],...(stocks.length>1?{fareStocks:stocks.slice(1)}:{}),availability:{remaining:Math.min(...selected.map(f=>day.fares.find(c=>c.id===f.id)!.remaining)),...(selected.every(f=>day.fares.find(c=>c.id===f.id)!.unlimited)?{unlimited:true}:{}),unit:'PERSON',unitLabel:'people'}};
 await assertSupplierSelection(snapshot,excludeBookingId);return snapshot;
}
