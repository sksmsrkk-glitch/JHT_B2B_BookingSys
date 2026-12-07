import {AppError} from './booking-logic';
import type {StockPool} from './selling-types';

export const fareKinds=['PAX','ADULT','CHILD','SENIOR','YOUTH','STUDENT','INFANT'] as const;
export type FareKind=typeof fareKinds[number];
export const fareKindDefaultNames:Record<FareKind,string>={PAX:'Passenger',ADULT:'Adult',CHILD:'Child',SENIOR:'Senior',YOUTH:'Youth',STUDENT:'Student',INFANT:'Infant'};
export type FareAgeBound={value:number;unit:'MONTH'|'YEAR'};
export type FareAgeRange={min?:FareAgeBound;max?:FareAgeBound};
export type FareReturnTime={time:string;description:string};
export type FareInventoryBinding={poolId:string;slots:{slotId:string;poolSlotId:string}[]};
export type FareCategory={id:string;kind:FareKind;name:string;enabled:boolean;price:number;priceConfigured?:boolean;remarks:string;age?:FareAgeRange;inventory?:FareInventoryBinding;returnTimes?:FareReturnTime[]};
export type FareSelection={id:string;kind:FareKind;name:string;count:number;remarks:string;age?:FareAgeRange;returnTimes?:FareReturnTime[]};
export type FareCounts=Record<string,number>;
export type FareStockDemand={poolId:string;poolName:string;scope:StockPool['scope'];unit:StockPool['unit'];unitLabel:string;quantity:number;startMinute:number;endMinute:number;optionId:string;slotId:string;fareIds:string[]};
export type FareOptionContext={id:string;poolId:string;slotIds:string[];unitsPerBooking:number};
export const fareErrors={configuration:'Check the passenger fare categories.',counts:'Check the selected passenger fare quantities.',age:'Check the traveler age against the selected fare category.',inventory:'Check the fare category stock and service-time bindings.'};
function fail(message:string=fareErrors.configuration):never{throw new AppError(message)}
const object=(v:unknown):v is Record<string,unknown>=>!!v&&Object.prototype.toString.call(v)==='[object Object]'&&!Array.isArray(v);
function keys(value:unknown,allowed:string[]):asserts value is Record<string,any>{if(!object(value)||Object.keys(value).some(k=>!allowed.includes(k)))fail();}
function identifier(v:unknown){if(typeof v!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(v)||['__proto__','prototype','constructor'].includes(v))fail();return v;}
export const fareCategoryId=(value:unknown)=>identifier(value);
function text(v:unknown,max:number){if(typeof v!=='string'||v.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v))fail();return v.trim();}
function integer(v:unknown,min:number,max:number,message=fareErrors.configuration){if(typeof v!=='number'||!Number.isSafeInteger(v)||v<min||v>max)fail(message);return v as number;}
function time(v:unknown){if(typeof v!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(v))fail();return v;}
function minute(v:string,end=false){if(end&&v==='24:00')return 1440;const value=time(v);return Number(value.slice(0,2))*60+Number(value.slice(3));}
function ageBound(value:unknown):FareAgeBound{keys(value,['value','unit']);if(value.unit!=='MONTH'&&value.unit!=='YEAR')fail();return {value:integer(value.value,value.unit==='MONTH'?1:0,value.unit==='MONTH'?12:99),unit:value.unit};}
export function normalizeFareAge(value:unknown):FareAgeRange|undefined{
 if(value===undefined||value===null)return undefined;keys(value,['min','max']);const min=value.min===undefined||value.min===null?undefined:ageBound(value.min),max=value.max===undefined||value.max===null?undefined:ageBound(value.max);
 // A maximum in years includes the entire completed year; a monthly maximum is
 // exact in completed months. Zero, no bound and twelve months stay distinct.
 if(min&&max){const lower=min.unit==='YEAR'?min.value*12:min.value,upper=max.unit==='YEAR'?(max.value+1)*12-1:max.value;if(lower>upper)fail();}
 return min||max?{...(min?{min}:{}),...(max?{max}:{})}:undefined;
}
function inventoryBinding(value:unknown):FareInventoryBinding|undefined{
 if(value===undefined||value===null)return undefined;keys(value,['poolId','slots']);if(!Array.isArray(value.slots)||!value.slots.length||value.slots.length>24)fail();
 const slots=value.slots.map(row=>{keys(row,['slotId','poolSlotId']);return {slotId:identifier(row.slotId),poolSlotId:identifier(row.poolSlotId)}});if(new Set(slots.map(s=>s.slotId)).size!==slots.length)fail();
 return {poolId:identifier(value.poolId),slots:slots.sort((a,b)=>a.slotId.localeCompare(b.slotId,'en'))};
}
function returnTimes(value:unknown):FareReturnTime[]|undefined{
 if(value===undefined||value===null)return undefined;if(!Array.isArray(value)||value.length>24)fail();const rows=value.map(row=>{keys(row,['time','description']);return {time:time(row.time),description:text(row.description??'',300)}});if(new Set(rows.map(r=>r.time)).size!==rows.length)fail();return rows.length?rows:undefined;
}
// The caller supplies the existing product-currency normalizer. This module
// never introduces a second currency/rounding contract or accepts string prices.
export function normalizeFareCategories(value:unknown,normalizePrice:(value:unknown)=>number):FareCategory[]|undefined{
 if(value===undefined||value===null)return undefined;if(!Array.isArray(value)||!value.length||value.length>30)fail();
 const result=value.map(row=>{keys(row,['id','kind','name','enabled','price','priceConfigured','remarks','age','inventory','returnTimes']);if(!fareKinds.includes(row.kind)||typeof row.enabled!=='boolean'||typeof row.price!=='number'||!Number.isFinite(row.price)||row.price<0)fail();if(row.priceConfigured!==undefined&&row.priceConfigured!==false||row.priceConfigured===false&&(row.enabled||row.price!==0))fail();const age=normalizeFareAge(row.age),inventory=inventoryBinding(row.inventory),times=returnTimes(row.returnTimes),price=normalizePrice(row.price);if(!Number.isFinite(price)||price<0)fail();return {id:identifier(row.id),kind:row.kind as FareKind,name:text(row.name??'',150),enabled:row.enabled,price,...(row.priceConfigured===false?{priceConfigured:false}:{}),remarks:text(row.remarks??'',1000),...(age?{age}:{}),...(inventory?{inventory}:{}),...(times?{returnTimes:times}:{})};});
 if(new Set(result.map(r=>r.id)).size!==result.length)fail();return result;
}
export function normalizeFareCounts(value:unknown,categories:FareCategory[],{partial=false,project=false}={}):FareCounts{
 if(value===undefined&&partial)return {};if(!object(value))fail(fareErrors.counts);const out:FareCounts={};
 for(const [id,count]of Object.entries(value)){const category=categories.find(c=>c.id===id&&c.enabled);if(!category){if(project)continue;fail(fareErrors.counts)}integer(count,0,100,fareErrors.counts);}
 for(const category of categories){if(!category.enabled)continue;const count=Object.hasOwn(value,category.id)?integer(value[category.id],0,100,fareErrors.counts):0;if(count)out[category.id]=count;}
 const total=Object.values(out).reduce((n,c)=>n+c,0);if(total>100||!partial&&total<1)fail(fareErrors.counts);return out;
}
export function freezeFareSelection(categories:FareCategory[],value:unknown,limits:{minPeople:number;maxPeople:number;minAdults:number}){
 const counts=normalizeFareCounts(value,categories),fares:FareSelection[]=categories.filter(c=>counts[c.id]>0).map(c=>({id:c.id,kind:c.kind,name:c.name,count:counts[c.id],remarks:c.remarks,...(c.age?{age:structuredClone(c.age)}:{}),...(c.returnTimes?{returnTimes:structuredClone(c.returnTimes)}:{})}));
 const byKind=Object.fromEntries(fareKinds.map(kind=>[kind,fares.filter(f=>f.kind===kind).reduce((n,f)=>n+f.count,0)])) as Record<FareKind,number>,travelers=Object.values(byKind).reduce((n,v)=>n+v,0);
 const min=integer(limits.minPeople,1,100),max=integer(limits.maxPeople,1,100),adults=integer(limits.minAdults,0,100);if(min>max||adults>max||travelers<min||travelers>max||byKind.ADULT<adults)fail(fareErrors.counts);
 return {fares,counts,byKind,travelers,adults:byKind.ADULT,children:byKind.CHILD,infants:byKind.INFANT};
}
/** Read the booked identities and metadata, without consulting today's catalogue. */
export function readFrozenFares(selection:unknown,travelers:number):FareSelection[]|undefined{
 try{
 if(!object(selection)||selection.fares===undefined)return undefined;
 if(!Array.isArray(selection.fares)||!selection.fares.length||selection.fares.length>30)fail(fareErrors.counts);
 const result=selection.fares.map(row=>{keys(row,['id','kind','name','count','remarks','age','returnTimes']);if(!fareKinds.includes(row.kind))fail(fareErrors.counts);const age=normalizeFareAge(row.age),times=returnTimes(row.returnTimes);return {id:identifier(row.id),kind:row.kind as FareKind,name:text(row.name??'',150),count:integer(row.count,1,100,fareErrors.counts),remarks:text(row.remarks??'',1000),...(age?{age}:{}),...(times?{returnTimes:times}:{})}});
 if(new Set(result.map(f=>f.id)).size!==result.length||result.reduce((n,f)=>n+f.count,0)!==integer(travelers,1,100,fareErrors.counts))fail(fareErrors.counts);
 for(const [key,kind]of [['adults','ADULT'],['children','CHILD'],['infants','INFANT']] as const)if(integer(selection[key],0,100,fareErrors.counts)!==result.filter(f=>f.kind===kind).reduce((n,f)=>n+f.count,0))fail(fareErrors.counts);
 return result;
 }catch(error){if(error instanceof AppError)throw new AppError('Stored passenger fare quantities require operational review.',409);throw error;}
}
function iso(value:unknown){if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))fail(fareErrors.age);const date=new Date(value+'T00:00:00Z');if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==value)fail(fareErrors.age);return date;}
export function fareAgeEligible(range:FareAgeRange|undefined,birthDate:string,serviceDate:string){
 const birth=iso(birthDate),service=iso(serviceDate);if(birth>service)return false;const years=service.getUTCFullYear()-birth.getUTCFullYear()-(service.getUTCMonth()<birth.getUTCMonth()||service.getUTCMonth()===birth.getUTCMonth()&&service.getUTCDate()<birth.getUTCDate()?1:0),months=(service.getUTCFullYear()-birth.getUTCFullYear())*12+service.getUTCMonth()-birth.getUTCMonth()-(service.getUTCDate()<birth.getUTCDate()?1:0),r=normalizeFareAge(range);return (!r?.min||(r.min.unit==='YEAR'?years:months)>=r.min.value)&&(!r?.max||(r.max.unit==='YEAR'?years:months)<=r.max.value);
}
// Intake positions use the frozen category order/count. Callers must show that
// same order when collecting travelers; a submitted label never reclassifies one.
export function fareForTraveler(fares:FareSelection[],index:number){integer(index,0,99,fareErrors.counts);let start=0;for(const fare of fares){if(index<start+fare.count)return fare;start+=fare.count}fail(fareErrors.counts);}
export function assertFareTravelerAges(fares:FareSelection[],travelers:Array<{birthDate?:string}>,serviceDate:string){if(travelers.length>fares.reduce((n,f)=>n+f.count,0))fail(fareErrors.counts);travelers.forEach((traveler,index)=>{const fare=fareForTraveler(fares,index);if(traveler.birthDate&&!fareAgeEligible(fare.age,traveler.birthDate,serviceDate))fail(fareErrors.age)});}
function binding(category:FareCategory,option:FareOptionContext,pools:StockPool[],slotId:string,active:boolean){
 const base=pools.find(p=>p.id===option.poolId),service=base?.slots.find(s=>s.id===slotId&&(!active||s.enabled));if(!base||!service||!option.slotIds.includes(slotId))fail(fareErrors.inventory);
 const poolId=category.inventory?.poolId??base.id,pool=pools.find(p=>p.id===poolId),mapped=category.inventory?category.inventory.slots.find(s=>s.slotId===slotId)?.poolSlotId:slotId,slot=pool?.slots.find(s=>s.id===mapped&&(!active||s.enabled));if(!pool||!slot||slot.start!==service.start||slot.end!==service.end)fail(fareErrors.inventory);return {pool,slot};
}
export function assertFareInventoryBindings(categories:FareCategory[],option:FareOptionContext,pools:StockPool[]){
 integer(option.unitsPerBooking,1,100);if(!option.slotIds.length||new Set(option.slotIds).size!==option.slotIds.length)fail(fareErrors.inventory);for(const category of categories){if(category.inventory&&(category.inventory.slots.length!==option.slotIds.length||category.inventory.slots.some(s=>!option.slotIds.includes(s.slotId))))fail(fareErrors.inventory);for(const id of option.slotIds)binding(category,option,pools,id,false);}
}
export function fareStockDemands(categories:FareCategory[],value:unknown,option:FareOptionContext,pools:StockPool[],slotId:string):FareStockDemand[]{
 const counts=normalizeFareCounts(value,categories),groups=new Map<string,FareStockDemand>();integer(option.unitsPerBooking,1,100);
 for(const category of categories){const count=counts[category.id];if(!count)continue;const {pool,slot}=binding(category,option,pools,slotId,true),start=pool.scope==='DAY'?0:minute(slot.start),end=pool.scope==='DAY'?1440:minute(slot.end,true),key=JSON.stringify([pool.id,start,end]),group=groups.get(key);if(group){if(pool.unit==='PERSON'&&(category.kind!=='INFANT'||pool.countInfants))group.quantity+=count;group.fareIds.push(category.id)}else groups.set(key,{poolId:pool.id,poolName:pool.name,scope:pool.scope,unit:pool.unit,unitLabel:pool.unitLabel,quantity:pool.unit==='UNIT'?option.unitsPerBooking:category.kind==='INFANT'&&!pool.countInfants?0:count,startMinute:start,endMinute:end,optionId:option.id,slotId:slot.id,fareIds:[category.id]});}
 return [...groups.values()].sort((a,b)=>Number(b.poolId===option.poolId)-Number(a.poolId===option.poolId)||a.poolId.localeCompare(b.poolId,'en')||a.startMinute-b.startMinute);
}
