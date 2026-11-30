import {areaId,ServiceAreaError} from './service-area-core';
export type AreaLocationChoice={kind:'AIRPORT';airportId:string}|{kind:'PLACE';placeId:string};
export type AreaSelection={from:AreaLocationChoice;to:AreaLocationChoice};
function fields(value:any,keys:string[]){if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!keys.includes(k)))throw new ServiceAreaError('AREA_SELECTION_INVALID');}
export function normalizeAreaLocationChoice(value:any):AreaLocationChoice{
 if(value?.kind==='AIRPORT'){fields(value,['kind','airportId']);return {kind:'AIRPORT',airportId:areaId(value.airportId)};}
 fields(value,['kind','placeId']);if(value.kind!=='PLACE')throw new ServiceAreaError('AREA_SELECTION_INVALID');return {kind:'PLACE',placeId:areaId(value.placeId)};
}
/** Public selections carry identifiers only. Addresses, coordinates, fees and route IDs are resolved by the server. */
export function normalizeAreaSelection(value:any):AreaSelection{fields(value,['from','to']);return {from:normalizeAreaLocationChoice(value.from),to:normalizeAreaLocationChoice(value.to)};}
