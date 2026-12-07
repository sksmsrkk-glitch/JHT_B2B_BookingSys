import type {ProductType} from './product-discovery';
// Explicit values read from BookingMeta's product edit selects on 2026-12-07.
// Names, units and durations are not mapping evidence. Unknown codes fail closed.
export const sourceTypeSchema='BOOKINGMETA_PRODUCT_TYPES_V1' as const;
export const sourceProductTypeMap={
 '1/101':{productType:'FULL_DAY',label:'Full-day Tour'},
 '1/102':{productType:'HALF_DAY',label:'Half-day Tour'},
 '1/103':{productType:'MULTI_DAY',label:'Multi day tour'},
 '2/201':{productType:'SPA',label:'SPA'},
 '2/209':{productType:'CLASS',label:'Classes/Courses'},
 '3/301':{productType:'ATTRACTION',label:'Attraction Ticket'},
 '4/401':{productType:'SHOW',label:'Shows'},
 '11/1101':{productType:'LOCAL_CHARTER',label:'Local chartered'},
 '11/1102':{productType:'AIRPORT_TRANSFER',label:'Airport transfer'}
} satisfies Record<string,{productType:ProductType;label:string}>;
export type SourceTypeRow={sourceId:string;sourceProductType:number;sourceProductSubType:number};
export function sourceTypeMapping(row:SourceTypeRow){const key=row.sourceProductType+'/'+row.sourceProductSubType;return Object.hasOwn(sourceProductTypeMap,key)?sourceProductTypeMap[key as keyof typeof sourceProductTypeMap]:null;}
export function normalizeSourceTypeRows(value:any):SourceTypeRow[]{
 if(value?.schema!==sourceTypeSchema||!Array.isArray(value.rows)||!value.rows.length||value.rows.length>200)throw Error('SOURCE_TYPE_INPUT');
 const seen=new Set<string>();return value.rows.map((r:any)=>{if(!r||Object.keys(r).some(k=>!['sourceId','sourceProductType','sourceProductSubType'].includes(k))||typeof r.sourceId!=='string'||!/^[A-Za-z0-9_-]{1,100}$/.test(r.sourceId)||seen.has(r.sourceId)||!Number.isSafeInteger(r.sourceProductType)||!Number.isSafeInteger(r.sourceProductSubType)||!sourceTypeMapping(r))throw Error('SOURCE_TYPE_INPUT');seen.add(r.sourceId);return{sourceId:r.sourceId,sourceProductType:r.sourceProductType,sourceProductSubType:r.sourceProductSubType};});
}
