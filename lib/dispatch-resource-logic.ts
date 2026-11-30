import {AppError} from './booking-logic';
import {localInstant,productTimezone,localDate,shiftDate} from './product-rules';
export const resourceKinds=['VEHICLE','DRIVER','GUIDE'] as const;
export type PhysicalResource={kind:typeof resourceKinds[number];name:string;supplierId:string;plate:string;seats:number;luggage:number;languages:string[];timezone:string;status:'ACTIVE'|'INACTIVE';availabilityMode:'OPEN'|'WINDOWS';windows:{kind:'AVAILABLE'|'BLACKOUT';fromDate:string;fromTime:string;toDate:string;toTime:string;start:number;end:number}[]};
const fail=()=>{throw new AppError('Check the resource fields, limits and local times.');};
export const resourceId=(v:any)=>{if(typeof v!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(v))fail();return v as string;};
export const resourceVersion=(v:any)=>{if(!Number.isSafeInteger(v)||v<0)fail();return v as number;};
const integer=(v:any,min:number,max:number)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const label=(v:any,max:number,required=false)=>{if(typeof v!=='string'||v.length>max||/[\u0000-\u001f\u007f]/.test(v)||required&&!v.trim())fail();return v.trim();};
const known=(v:any,keys:string[])=>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!keys.includes(k)))fail();};
export function normalizePhysicalResource(v:any):PhysicalResource{
 known(v,['kind','name','supplierId','plate','seats','luggage','languages','timezone','status','availabilityMode','windows']);
 if(!resourceKinds.includes(v.kind)||!['ACTIVE','INACTIVE'].includes(v.status)||!['OPEN','WINDOWS'].includes(v.availabilityMode)||!integer(v.seats,0,1000)||!integer(v.luggage,0,1000)||!Array.isArray(v.languages)||!v.languages.length||v.languages.length>20||v.languages.some((s:any)=>typeof s!=='string'||!/^(?:\*|[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*)$/.test(s))||new Set(v.languages).size!==v.languages.length||!Array.isArray(v.windows)||v.windows.length>60)fail();
 const timezone=productTimezone(v.timezone),kind=v.kind as PhysicalResource['kind'];
 if(v.supplierId!==undefined&&typeof v.supplierId!=='string')fail();
 if(kind==='VEHICLE'&&v.seats<1||kind!=='VEHICLE'&&(v.seats!==0||v.luggage!==0))fail();
 const windows=v.windows.map((w:any)=>{known(w,['kind','fromDate','fromTime','toDate','toTime','start','end']);if(!['AVAILABLE','BLACKOUT'].includes(w.kind))fail();const start=localInstant(w.fromDate,w.fromTime,timezone),end=localInstant(w.toDate,w.toTime,timezone);if(end<=start||end-start>366*86400000)fail();return {kind:w.kind,fromDate:w.fromDate,fromTime:w.fromTime,toDate:w.toDate,toTime:w.toTime,start,end};});
 if(v.availabilityMode==='WINDOWS'&&!windows.some((w:any)=>w.kind==='AVAILABLE'))fail();
 const plate=label(v.plate,40,kind==='VEHICLE').normalize('NFKC').replace(/[\s-]/g,'').toUpperCase();if(kind!=='VEHICLE'&&plate||kind==='VEHICLE'&&!plate)fail();
 return {kind,name:label(v.name,100,true),supplierId:v.supplierId?resourceId(v.supplierId):'',plate,seats:v.seats,luggage:v.luggage,languages:[...v.languages].sort(),timezone,status:v.status,availabilityMode:v.availabilityMode,windows};
}
export type ResourceReservation={resources:{id:string;revision:number}[];fromDate:string;fromTime:string;toDate:string;toTime:string;beforeMinutes:number;afterMinutes:number;language:string;start:number;end:number;busyStart:number;busyEnd:number;timezone:string};
export function normalizeResourceReservation(v:any,booking:any):ResourceReservation{
 known(v,['resources','fromDate','fromTime','toDate','toTime','beforeMinutes','afterMinutes','language']);
 if(!Array.isArray(v.resources)||!v.resources.length||v.resources.length>20||!integer(v.beforeMinutes,0,1440)||!integer(v.afterMinutes,0,1440)||typeof v.language!=='string'||! /^(?:ANY|[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*)$/.test(v.language))fail();
 const resources=v.resources.map((r:any)=>{known(r,['id','revision']);return {id:resourceId(r.id),revision:resourceVersion(r.revision)};});if(new Set(resources.map((r:any)=>r.id)).size!==resources.length)fail();
 const snapshot=typeof booking.snapshot==='string'?JSON.parse(booking.snapshot):booking.snapshot,timezone=productTimezone(snapshot.timezone),start=localInstant(v.fromDate,v.fromTime,timezone),end=localInstant(v.toDate,v.toTime,timezone);
 if(v.fromDate!==(booking.service_date??snapshot.serviceDate)||end<=start||end-start>7*86400000||localDate(start,timezone)!==snapshot.serviceDate)throw new AppError('The resource interval must start on the booking service date and last at most seven days.');
 if(snapshot.transfer&&(start>snapshot.transfer.startsAt||end<=snapshot.transfer.startsAt))throw new AppError('The resource interval must cover the booked transfer departure.');
 const slot=snapshot.selection;if(slot?.start&&slot?.end){const slotStart=localInstant(snapshot.serviceDate,slot.start,timezone),slotEnd=localInstant(slot.end<=slot.start?shiftDate(snapshot.serviceDate,1):snapshot.serviceDate,slot.end,timezone);if(start>slotStart||end<slotEnd)throw new AppError('The resource interval must cover the entire booked time slot.');}
 return {...v,resources,start,end,busyStart:start-v.beforeMinutes*60000,busyEnd:end+v.afterMinutes*60000,timezone};
}
export function assertResourceCapacity(reservation:ResourceReservation,resources:PhysicalResource[],booking:any){
 const snapshot=typeof booking.snapshot==='string'?JSON.parse(booking.snapshot):booking.snapshot,vehicles=resources.filter(r=>r.kind==='VEHICLE');
 if(vehicles.length&&(vehicles.reduce((n,r)=>n+r.seats,0)<booking.travelers||vehicles.reduce((n,r)=>n+r.luggage,0)<(snapshot.luggage??0))||snapshot.product.unit==='VEHICLE'&&vehicles.length!==snapshot.quantity)throw new AppError('Selected vehicle seats, luggage capacity or vehicle quantity do not cover this booking.');
 for(const r of resources){if(snapshot.transfer&&r.kind==='DRIVER'&&!r.languages.includes('*')&&!r.languages.includes(snapshot.transfer.input.driverLanguage))throw new AppError('The driver does not support the booked transfer language.');if(r.status!=='ACTIVE'||reservation.language!=='ANY'&&r.kind!=='VEHICLE'&&!r.languages.includes('*')&&!r.languages.includes(reservation.language))throw new AppError('A resource is inactive or does not support the required service language.');
  if(r.availabilityMode==='WINDOWS'&&!r.windows.some(w=>w.kind==='AVAILABLE'&&w.start<=reservation.busyStart&&w.end>=reservation.busyEnd)||r.windows.some(w=>w.kind==='BLACKOUT'&&w.start<reservation.busyEnd&&w.end>reservation.busyStart))throw new AppError('The resource interval including buffers is outside availability or overlaps a blackout.');
 }
}
