import {AppError} from './booking-logic';
import {fareCategoryId,fareKindDefaultNames,freezeFareSelection,type FareCategory} from './fare-categories';

export type FareCalendarRow={product_id:string;option_id:string;fare_id:string;date:string;slot_id:string;price_minor:number|null;quota:number|null;blackout:number;note:string;revision:number};
export type FareCalendarPatch={priceMinor?:number|null;quota?:number|null;blackout?:number;note?:string};
export type FareCalendarScope={productId:string;optionId:string;fareId:string};
const error='Check the fare category calendar and price changes.';
function fail():never{throw new AppError(error)}
function integer(value:unknown,max:number){if(typeof value!=='number'||!Number.isSafeInteger(value)||value<0||value>max)fail();return value;}
function day(value:unknown){if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||!Number.isFinite(Date.parse(value))||new Date(value).toISOString().slice(0,10)!==value)fail();return value;}
function scope(value:FareCalendarScope){return {productId:fareCategoryId(value.productId),optionId:fareCategoryId(value.optionId),fareId:fareCategoryId(value.fareId)}}
function note(value:unknown){if(typeof value!=='string'||value.length>1000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value))fail();return value.trim();}
export function normalizeFareCalendarPatch(value:unknown,toMinor:(value:unknown)=>number):FareCalendarPatch{
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['price','quota','blackout','note'].includes(k))||!Object.keys(value).length)fail();const v=value as Record<string,unknown>,out:FareCalendarPatch={};
 if(Object.hasOwn(v,'price')){if(v.price===null)out.priceMinor=null;else{if(typeof v.price!=='number'||!Number.isFinite(v.price)||v.price<0)fail();out.priceMinor=integer(toMinor(v.price),10000000000)}}
 if(Object.hasOwn(v,'quota'))out.quota=v.quota===null?null:integer(v.quota,100000);
 if(Object.hasOwn(v,'blackout')){if(typeof v.blackout!=='boolean')fail();out.blackout=Number(v.blackout)}
 if(Object.hasOwn(v,'note'))out.note=note(v.note);return out;
}
function existingRows(rows:FareCalendarRow[],selected:FareCalendarScope){const found=new Map<string,FareCalendarRow>();for(const row of rows){if(row.product_id!==selected.productId||row.option_id!==selected.optionId||row.fare_id!==selected.fareId)continue;day(row.date);fareCategoryId(row.slot_id);if(row.price_minor!==null)integer(row.price_minor,10000000000);if(row.quota!==null)integer(row.quota,100000);if(![0,1].includes(row.blackout)||!Number.isSafeInteger(row.revision)||row.revision<1)fail();note(row.note);const key=JSON.stringify([row.date,row.slot_id]);if(found.has(key))fail();found.set(key,row)}return found;}
export function planFareCalendar(selected:FareCalendarScope,dates:unknown,slotIds:unknown,rows:FareCalendarRow[],patch:FareCalendarPatch){
 const identity=scope(selected);if(!Array.isArray(dates)||!dates.length||dates.length>370||!Array.isArray(slotIds)||!slotIds.length||slotIds.length>24||dates.length*slotIds.length>2000)fail();const days=dates.map(day).sort(),slots=slotIds.map(fareCategoryId).sort();if(new Set(days).size!==days.length||new Set(slots).size!==slots.length)fail();
 // A normalized patch is a separate API value, not an unchecked caller object.
 if(!patch||!Object.keys(patch).length||Object.keys(patch).some(k=>!['priceMinor','quota','blackout','note'].includes(k)))fail();if(Object.hasOwn(patch,'priceMinor')&&patch.priceMinor!==null)integer(patch.priceMinor,10000000000);if(Object.hasOwn(patch,'quota')&&patch.quota!==null)integer(patch.quota,100000);if(Object.hasOwn(patch,'blackout')&&![0,1].includes(patch.blackout!))fail();if(Object.hasOwn(patch,'note'))note(patch.note);
 const current=existingRows(rows,identity);return days.flatMap(date=>slots.map(slotId=>{const old=current.get(JSON.stringify([date,slotId]));return {date,slotId,priceMinor:Object.hasOwn(patch,'priceMinor')?patch.priceMinor!:old?.price_minor??null,quota:Object.hasOwn(patch,'quota')?patch.quota!:old?.quota??null,blackout:Object.hasOwn(patch,'blackout')?patch.blackout!:old?.blackout??0,note:Object.hasOwn(patch,'note')?patch.note!:old?.note??'',oldRevision:old?.revision??0};}));
}
export function fareSelectionRates(categories:FareCategory[],value:unknown,limits:{minPeople:number;maxPeople:number;minAdults:number},identity:{productId:string;optionId:string},serviceDate:string,slotId:string,rows:FareCalendarRow[],toMinor:(value:unknown)=>number){
 const selected=freezeFareSelection(categories,value,limits),date=day(serviceDate),slot=fareCategoryId(slotId);fareCategoryId(identity.productId);fareCategoryId(identity.optionId);let gross=BigInt(0);
 const lines=selected.fares.map(fare=>{const definition=categories.find(c=>c.id===fare.id)!,daily=existingRows(rows,{...identity,fareId:fare.id}).get(JSON.stringify([date,slot]));if(daily?.blackout||daily?.quota!==undefined&&daily.quota!==null&&fare.count>daily.quota)throw new AppError('This passenger fare is not available for the selected date and time.',409);const unitPriceMinor=daily?.price_minor??integer(toMinor(definition.price),10000000000),totalMinor=unitPriceMinor*fare.count;gross+=BigInt(totalMinor);return {fareId:fare.id,type:fare.kind,label:fare.name||fareKindDefaultNames[fare.kind],count:fare.count,unitPriceMinor,totalMinor,quota:daily?.quota??null};});
 if(gross>BigInt('1000000000000'))fail();return {...selected,lines,grossMinor:Number(gross)};
}
