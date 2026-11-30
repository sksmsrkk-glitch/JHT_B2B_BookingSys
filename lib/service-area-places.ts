import {AppError} from './booking-logic';
import {normalizeResolvedAreaLocation,type AreaLocation,type ResolvedAreaPlace} from './service-area-core';
import {normalizeAreaSelection,type AreaLocationChoice,type AreaSelection} from './service-area-selection';
import {serviceAreaDatabase} from './service-area-state';
export type AreaLocationProof={input:AreaSelection;from:any;to:any};
/** This context is constructed only by authenticated server entry points, never copied from a request body. */
export type AreaQuoteActor={ownerId:string;agencyId:string|null;proofs?:AreaLocationProof[]};
function historicalPlace(actor:AreaQuoteActor,choice:AreaLocationChoice):ResolvedAreaPlace|null{
 if(choice.kind!=='PLACE')return null;
 for(const proof of actor.proofs??[])for(const side of ['from','to'] as const){const old=proof?.input?.[side],location=proof?.[side];if(old?.kind==='PLACE'&&old.placeId===choice.placeId&&location?.kind==='PLACE'&&location.id===choice.placeId)return normalizeResolvedAreaLocation({kind:'PLACE',placeId:location.id,address:location.address,countryCode:location.countryCode,point:location.point,provider:location.provider}) as ResolvedAreaPlace;}
 return null;
}
export async function resolveAreaSelection(input:any,actor:AreaQuoteActor){
 if(!actor?.ownerId||typeof actor.ownerId!=='string')throw new AppError('AREA_LOCATION_IDENTITY_REQUIRED',403);const selection=normalizeAreaSelection(input),resolved={} as Record<'from'|'to',AreaLocation>,locations=Object.values(selection).filter((v):v is {kind:'PLACE';placeId:string}=>v.kind==='PLACE'),ids=[...new Set(locations.map(v=>v.placeId))];
 const rows=ids.length?(await serviceAreaDatabase().prepare('SELECT id,document,expires_at FROM service_area_places WHERE owner_id=? AND agency_id IS ? AND id IN(SELECT value FROM json_each(?)) AND expires_at>?').bind(actor.ownerId,actor.agencyId,JSON.stringify(ids),Date.now()).all<any>()).results:[],expires=[] as number[];
 for(const side of ['from','to'] as const){const choice=selection[side];if(choice.kind==='AIRPORT'){resolved[side]=choice;continue;}const row=rows.find(r=>r.id===choice.placeId);if(row){const value=normalizeResolvedAreaLocation(JSON.parse(row.document));if(value.kind!=='PLACE'||value.placeId!==choice.placeId)throw new AppError('AREA_LOCATION_UNAVAILABLE',409);resolved[side]=value;expires.push(row.expires_at);continue;}const original=historicalPlace(actor,choice);if(!original)throw new AppError('AREA_LOCATION_UNAVAILABLE',409);resolved[side]=original;}
 return {input:selection,...resolved,validUntil:expires.length?Math.min(...expires):null};
}
export function areaLocationProof(value:Awaited<ReturnType<typeof resolveAreaSelection>>):AreaLocationProof{const freeze=(location:AreaLocation)=>location.kind==='PLACE'?{kind:'PLACE',id:location.placeId,address:location.address,countryCode:location.countryCode,point:structuredClone(location.point),provider:location.provider}:{kind:'AIRPORT',id:location.airportId};return {input:structuredClone(value.input),from:freeze(value.from),to:freeze(value.to)};}
/** Only trusted provider results may call this writer. There is deliberately no public raw-coordinate registration endpoint. */
export async function storeResolvedAreaPlaces(values:ResolvedAreaPlace[],actor:AreaQuoteActor,expiresAt:number,guard:{sql:string;args:any[]}){
 if(values.length<1||values.length>10||!actor.ownerId||!Number.isSafeInteger(expiresAt)||expiresAt<=Date.now()||expiresAt>Date.now()+31*86400000)throw new AppError('AREA_PROVIDER_RESULT_INVALID',502);
 const normalized=values.map(value=>normalizeResolvedAreaLocation(value));if(normalized.some(v=>v.kind!=='PLACE')||new Set(normalized.map(v=>(v as ResolvedAreaPlace).placeId)).size!==normalized.length)throw new AppError('AREA_PROVIDER_RESULT_INVALID',502);
 const {authorizedBatch}=await import('./authorization-transaction');await authorizedBatch(serviceAreaDatabase(),normalized.map(value=>serviceAreaDatabase().prepare('INSERT INTO service_area_places(id,owner_id,agency_id,document,expires_at,created_at) VALUES(?,?,?,?,?,?)').bind((value as ResolvedAreaPlace).placeId,actor.ownerId,actor.agencyId,JSON.stringify(value),expiresAt,Date.now())),guard);return normalized as ResolvedAreaPlace[];
}
