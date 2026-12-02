import {AppError} from './booking-logic';
import {priceCurrencies} from './agency-pricing-core';
import {currencyDigits} from './procurement-types';
import {addonLocales,type AddonDefinition,type AddonInput,type AddonModel,type AddonStock} from './addon-types';
const fail=():never=>{throw new AppError('Check the add-on configuration.');};
export function addonId(v:any){if(typeof v!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(v))fail();return v as string;}
export function addonInteger(v:any,min=0,max=1000000){if(!Number.isSafeInteger(v)||v<min||v>max)fail();return v as number;}
function text(v:any,max:number,required=false){if(typeof v!=='string'||v.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v)||required&&(!v.trim()||/[\r\n\t]/.test(v)))fail();return v.trim();}
export function addonMinor(v:any,currency:string){if(!Object.hasOwn(priceCurrencies,currency)||typeof v!=='number'||!Number.isFinite(v)||v<0||v>100000000)fail();const raw=v*10**priceCurrencies[currency],n=Math.round(raw);if(Math.abs(raw-n)>.00001||!Number.isSafeInteger(n))fail();return n;}
export function addonCostMinor(v:any,currency:string){if(!Object.hasOwn(currencyDigits,currency)||typeof v!=='number'||!Number.isFinite(v)||v<0||v>100000000)fail();const raw=v*10**currencyDigits[currency],n=Math.round(raw);if(Math.abs(raw-n)>.00001||!Number.isSafeInteger(n))fail();return n;}
export function normalizeAddonModel(value:any,currency:string):AddonModel{
 if(!value||!Array.isArray(value.addons)||value.addons.length>50)fail();
 const addons:AddonDefinition[]=value.addons.map((v:any)=>{
  if(!v||typeof v.enabled!=='boolean'||typeof v.limitToBookingQuantity!=='boolean'||typeof v.applyAgencyPricing!=='boolean'||!['UNLIMITED','DAILY','SHARED'].includes(v.inventory)||!Array.isArray(v.packageIds)||v.packageIds.length>20)fail();
  const packageIds=v.packageIds.map(addonId).sort();if(new Set(packageIds).size!==packageIds.length)fail();
  const translations:any={};if(v.translations!==undefined){if(!v.translations||typeof v.translations!=='object'||Array.isArray(v.translations)||Object.keys(v.translations).some(k=>!(addonLocales as readonly string[]).includes(k)))fail();for(const [key,t] of Object.entries(v.translations) as [string,any][])translations[key]={name:text(t?.name,150,true),description:text(t?.description??'',2000)};}
  const supplierId=v.supplierId?addonId(v.supplierId):'',resourceId=v.resourceId?addonId(v.resourceId):'';
  if(resourceId&&!supplierId||v.cost!==null&&v.cost!==undefined&&!supplierId)fail();
  const cost=v.cost===null||v.cost===undefined?null:v.cost,costCurrency=cost===null?'':v.costCurrency;if(cost!==null)addonCostMinor(cost,costCurrency);
  const unit=addonMinor(v.unitPrice,currency);
  return {id:addonId(v.id),name:text(v.name,150,true),description:text(v.description??'',2000),enabled:v.enabled,packageIds,limitToBookingQuantity:v.limitToBookingQuantity,maxQuantity:addonInteger(v.maxQuantity,1,1000),applyAgencyPricing:v.applyAgencyPricing,unitPrice:unit/10**priceCurrencies[currency],inventory:v.inventory,poolId:v.inventory==='SHARED'?addonId(v.poolId):'',supplierId,resourceId,cost,costCurrency,translations};
 });
 if(new Set(addons.map(a=>a.id)).size!==addons.length)fail();addons.sort((a,b)=>a.id.localeCompare(b.id));if(new TextEncoder().encode(JSON.stringify(addons)).byteLength>120000)fail();return {addons};
}
export function normalizeAddonInputs(value:any):AddonInput[]{
 if(value===undefined||value===null)return [];if(!Array.isArray(value)||value.length>20)throw new AppError('Select at most 20 add-ons.');
 const result=value.map(v=>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!['id','quantity'].includes(k)))fail();return {id:addonId(v.id),quantity:addonInteger(v.quantity,1,1000)}});
 if(new Set(result.map(a=>a.id)).size!==result.length)throw new AppError('Select each add-on only once.');return result.sort((a,b)=>a.id.localeCompare(b.id));
}
export function addonApplies(a:AddonDefinition,packageId=''){return a.enabled&&(!a.packageIds.length||!!packageId&&a.packageIds.includes(packageId));}
export function validateAddonSelection(model:AddonModel,input:any,packageId:string,bookingQuantity:number){
 return normalizeAddonInputs(input).map(selected=>{const definition=model.addons.find(a=>a.id===selected.id);if(!definition||!addonApplies(definition,packageId))throw new AppError('This add-on is not available for the selected package.',409);if(selected.quantity>definition.maxQuantity||definition.limitToBookingQuantity&&selected.quantity>bookingQuantity)throw new AppError('Add-on quantity exceeds the booking limit.',409);return {definition,quantity:selected.quantity}});
}
export function addonText(a:AddonDefinition,locale:string){const translated=a.translations[locale as keyof typeof a.translations];return {name:translated?.name??a.name,description:translated?.description??a.description};}
export const addonPoolId=(id:string)=>'addon:'+id;
export const addonOptionId=(id:string)=>'addon:'+id;
export function pendingStocks(snapshot:any):Array<AddonStock|any>{return [...(snapshot.stock?[snapshot.stock]:[]),...(snapshot.fareStocks??[]),...(snapshot.addOns??[]).flatMap((a:any)=>a.stock?[a.stock]:[])];}
export function peakQuantity(rows:Array<{startMinute:number;endMinute:number;quantity:number}>){const events=new Map<number,number>();for(const row of rows){events.set(row.startMinute,(events.get(row.startMinute)??0)+row.quantity);events.set(row.endMinute,(events.get(row.endMinute)??0)-row.quantity)}let n=0,peak=0;for(const [,delta]of [...events].sort((a,b)=>a[0]-b[0])){n+=delta;peak=Math.max(n,peak)}return peak;}
