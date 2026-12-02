import type {Product} from './catalog';
import {agencyPriceSource} from './agency-pricing-source';
import {applyAgencyUnitPricing,type AgencyPriceContext} from './agency-pricing-core';
import {productSaleAllowed} from './agency-sales-core';
const configured=(c:AgencyPriceContext)=>c.document.publicPlan!==null||c.document.publicPrecision!==null||c.document.rules.some(r=>r.target==='PUBLIC'&&r.active);
export async function publicPriceCatalog(products:Product[],audience?:AgencyPriceContext){
 const loaded=audience??await agencyPriceSource(null,true),context={...loaded,agencyId:null,publicOnly:true};products=products.filter(p=>productSaleAllowed(loaded,p.id));if(!configured(context))return products;
 return products.map(raw=>{const p=structuredClone(raw),currency=p.currency??'KRW',local={...context,document:{...context.document,groups:[],rules:context.document.rules.filter(r=>r.target==='PUBLIC'&&r.productId===p.id)}};
  const price=(unitPrice:number,type:string,packageId='',optionId='')=>applyAgencyUnitPricing(local,{productId:p.id,packageId,optionId,date:context.bookingDate,currency},[{type,label:type,count:1,unitPrice}]).lines[0].unitPrice;
  if(p.price!==null)p.price=price(p.price,p.unit==='PERSON'?'ADULT':'UNIT');
  if(p.sellingModel)for(const k of p.sellingModel.packages)for(const o of k.options){if(o.pricingMode==='PAX'){o.adultPrice=price(o.adultPrice,'ADULT',k.id,o.id);if(o.childPrice!==null)o.childPrice=price(o.childPrice,'CHILD',k.id,o.id);if(o.infantPrice!==null)o.infantPrice=price(o.infantPrice,'INFANT',k.id,o.id);if(o.fareCategories)for(const fare of o.fareCategories)fare.price=price(fare.price,fare.kind,k.id,o.id);}else o.unitPrice=price(o.unitPrice,'UNIT',k.id,o.id);}
  return p;
 });
}
export async function publicPriceCalendar(data:any,audience?:AgencyPriceContext){
 const loaded=audience??await agencyPriceSource(null,true),context={...loaded,agencyId:null,publicOnly:true};if(!configured(context))return data;
 const productId=data.product?.id??data.productId,currency=data.currency??data.product?.currency??'KRW',local={...context,document:{...context.document,groups:[],rules:context.document.rules.filter(r=>r.target==='PUBLIC'&&r.productId===productId)}};
 return {...data,days:data.days.map((day:any)=>{const fields=[['price',data.unit==='PERSON'?'ADULT':'UNIT'],['adultPrice','ADULT'],['childPrice','CHILD'],['infantPrice','INFANT'],['unitPrice','UNIT']].filter(([field])=>typeof day[field]==='number'),lines=fields.map(([field,type])=>({type,label:type,count:1,unitPrice:day[field]}));const adjusted=applyAgencyUnitPricing(local,{productId,packageId:data.package?.id,optionId:data.option?.id,slotId:day.slotId??data.option?.slotId,date:day.date,currency},lines);return {...day,...Object.fromEntries(fields.map(([field],i)=>[field,adjusted.lines[i].unitPrice])),...(Array.isArray(day.fares)?{fares:day.fares.map((fare:any)=>({...fare,price:applyAgencyUnitPricing(local,{productId,packageId:data.package?.id,optionId:data.option?.id,slotId:day.slotId??data.option?.slotId,date:day.date,currency},[{type:fare.kind,label:fare.name||fare.kind,count:1,unitPrice:fare.price}]).lines[0].unitPrice}))}:{})};})};
}
