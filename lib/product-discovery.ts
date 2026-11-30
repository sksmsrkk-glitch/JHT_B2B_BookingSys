// Explicit public product taxonomy. Do not infer these codes from a product name,
// legacy category, pricing unit, duration, supplier code or unverified CSV value.
import {additionalProductTypes} from './product-type-library';
export const legacyProductTypes=['AIRPORT_PICKUP','PRIVATE_TRANSFER','MULTI_DAY','FULL_DAY','HALF_DAY','ATTRACTION','CLASS','SPA','SHOW'] as const;
export const productGroups=['TRANSFER','TOUR','TICKET','ACTIVITY','EVENT','FOOD','TRANSPORT','STAY'] as const;
export const productTypes={AIRPORT_PICKUP:'TRANSFER',PRIVATE_TRANSFER:'TRANSFER',MULTI_DAY:'TOUR',FULL_DAY:'TOUR',HALF_DAY:'TOUR',ATTRACTION:'TICKET',CLASS:'ACTIVITY',SPA:'ACTIVITY',SHOW:'EVENT',...additionalProductTypes} as const;
export type ProductGroup=typeof productGroups[number];
export type ProductType=keyof typeof productTypes;
export function isProductType(value:unknown):value is ProductType{return typeof value==='string'&&Object.hasOwn(productTypes,value);}
export function normalizeProductType(value:unknown):ProductType|null{
 if(value===undefined||value===null||value==='')return null;
 if(!isProductType(value))throw Error('상품 종류를 확인해 주세요.');
 return value as ProductType;
}
export type CatalogKeys={country:string;city:string;region:string;category:string};
const fold=(v:string)=>v.normalize('NFKC').trim().replace(/\s+/gu,' ').toLocaleLowerCase('und');
const identity=(kind:string,...parts:string[])=>parts.at(-1)?.trim()?kind+':'+parts.map(v=>encodeURIComponent(fold(v))).join('/'):'';
export function productCatalogKeys(p:{region:string;category:string;content?:{country:string;city:string}}):CatalogKeys{
 const country=p.content?.country??'',city=p.content?.city??'';
 return {country:identity('country',country),city:identity('city',country,city),region:identity('region',p.region),category:identity('category',p.category)};
}
export type DiscoveryFacet={key:string;label:string};
export type CatalogFacets={country:DiscoveryFacet;city:DiscoveryFacet;region:DiscoveryFacet;category:DiscoveryFacet};
export function productCatalogFacets(p:{region:string;category:string;catalogKeys?:CatalogKeys;content?:{country:string;city:string}}):CatalogFacets{
 const keys=p.catalogKeys??productCatalogKeys(p);
 return {country:{key:keys.country,label:p.content?.country??''},city:{key:keys.city,label:p.content?.city??''},region:{key:keys.region,label:p.region},category:{key:keys.category,label:p.category}};
}
