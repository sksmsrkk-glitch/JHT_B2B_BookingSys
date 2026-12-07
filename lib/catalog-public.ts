import {publicClassification} from './catalog-organization-types';
import type {Media,Product} from './catalog';
import {productCatalogFacets,legacyProductTypes,type CatalogFacets} from './product-discovery';
import type {FareKind} from './fare-categories';

// List cards intentionally exclude body HTML, full galleries, operational schemas and source mappings.
export type ProductCard=Pick<Product,'sourceLocale'|'id'|'productType'|'title'|'subtitle'|'region'|'category'|'unit'|'price'|'duration'|'tone'|'tag'|'currency'|'demo'|'hasDailyPrice'|'sortOrder'|'classification'> & {
 startingPrice:number|null;startingFare?:{id:string;kind:FareKind;name:string;packageId:string;optionId:string};sellingEnabled:boolean;cover?:Media;searchText:string;facets:CatalogFacets;translationState?:string;
};
export function productCard(p:Product):ProductCard{
 type Candidate={price:number;fare?:ProductCard['startingFare']};
 const enabled=!!p.sellingModel?.enabled,candidates:Candidate[]=enabled?p.sellingModel!.packages.filter(x=>x.enabled).flatMap(k=>k.options.filter(o=>o.enabled).flatMap<Candidate>(o=>o.pricingMode==='PAX'&&o.fareCategories?o.fareCategories.filter(f=>f.enabled).map(f=>({price:f.price,fare:{id:f.id,kind:f.kind,name:f.name,packageId:k.id,optionId:o.id}})):[{price:o.pricingMode==='PAX'?o.adultPrice:o.unitPrice}])):[],starting=candidates.reduce<Candidate|undefined>((best,current)=>!best||current.price<best.price?current:best,undefined);
 const facets=productCatalogFacets(p);
 return {...(p.sourceLocale?{sourceLocale:p.sourceLocale}:{}),facets,translationState:(p as any).translation?.status??'SOURCE',productType:p.productType??null,sortOrder:p.sortOrder??0,classification:publicClassification(p),id:p.id,title:p.title,subtitle:p.subtitle,region:p.region,category:p.category,unit:p.unit,price:p.price,duration:p.duration,tone:p.tone,tag:p.tag,currency:p.currency,demo:p.demo,hasDailyPrice:p.hasDailyPrice,startingPrice:enabled?(starting?.price??null):p.price,...(starting?.fare?{startingFare:starting.fare}:{}),sellingEnabled:enabled,cover:p.media?.find(m=>m.kind==='image'),searchText:[...publicClassification(p).flatMap(c=>[c.groupName,...c.path.map(n=>n.name)]),p.content?.country,p.content?.city,...(p.content?.pois.map(x=>x.name)??[])].filter(Boolean).join(' ')};
}
// Unversioned v0.59 clients decode only these nine enum values. Preserve their
// usable cards while newer clients explicitly request the expanded taxonomy.
export function legacyProductCard(p:Product):ProductCard{const card=productCard(p);return card.productType&&!(legacyProductTypes as readonly string[]).includes(card.productType)?{...card,productType:null}:card;}
export function publicProduct(p:Product):Product{
 // Source IDs/raw supplier mappings stay in the operator's migration workspace.
 const {source,...product}=p;return {...product,classification:publicClassification(product)};
}
export function publicCalendar(data:any){
 const fields=['date','slotId','slotName','start','end','price','adultPrice','childPrice','infantPrice','unitPrice','remaining','configured','poolConfigured','blackout','poolBlackout','unlimited','poolUnlimited','bookingCutoffAt','available'];
 const fareFields=['id','kind','name','price','remaining','poolRemaining','poolConfigured','poolBlackout','unlimited','poolUnlimited','blackout','available'];
 return {productId:data.product?.id??data.productId,currency:data.currency,unit:data.product?.unit??data.unit,timezone:data.product?.timezone??data.timezone??'Asia/Seoul',revision:data.revision,days:data.days.map((day:any)=>({...Object.fromEntries(fields.filter(k=>Object.hasOwn(day,k)).map(k=>[k,day[k]])),...(Array.isArray(day.fares)?{optionRemaining:day.optionRemaining,fares:day.fares.map((fare:any)=>Object.fromEntries(fareFields.filter(key=>Object.hasOwn(fare,key)).map(key=>[key,fare[key]])))}:{})}))};
}
