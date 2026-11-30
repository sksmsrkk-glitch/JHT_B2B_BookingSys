import {catalog} from './catalog';
import {AppError} from './booking-logic';
import type {SellingModel} from './selling-types';
import type {ServiceAreaSet} from './service-area-core';
import {serviceAreaDatabase} from './service-area-state';
/** Check every link again in the final SQL transaction, including model ownership and UNIT mode. */
export function serviceAreaBindingGuard(document:ServiceAreaSet){
 const fallback=Object.fromEntries(catalog.map(p=>[p.id,{unit:p.unit,sellingModel:p.sellingModel??null}])),model="COALESCE(m.document,json_extract(p.document,'$.sellingModel'),json_extract(c.value,'$.sellingModel'))";
 return {sql:`NOT EXISTS(SELECT 1 FROM json_each(?) b LEFT JOIN products p ON p.id=json_extract(b.value,'$.productId') LEFT JOIN selling_models m ON m.product_id=json_extract(b.value,'$.productId') LEFT JOIN json_each(?) c ON c.key=json_extract(b.value,'$.productId') WHERE (p.id IS NULL AND c.key IS NULL) OR CASE WHEN json_extract(b.value,'$.optionId')='' THEN COALESCE(json_extract(${model},'$.enabled'),0)=1 OR COALESCE(json_extract(p.document,'$.unit'),json_extract(c.value,'$.unit'),'')<>'VEHICLE' ELSE NOT(COALESCE(json_extract(${model},'$.enabled'),0)=1 AND EXISTS(SELECT 1 FROM json_each(${model},'$.packages') pk,json_each(pk.value,'$.options') opt WHERE json_extract(opt.value,'$.id')=json_extract(b.value,'$.optionId') AND json_extract(opt.value,'$.pricingMode')='UNIT')) END)`,args:[JSON.stringify(document.bindings),JSON.stringify(fallback)]};
}
export async function assertServiceAreaBindings(document:ServiceAreaSet){const guard=serviceAreaBindingGuard(document),ok=await serviceAreaDatabase().prepare('SELECT CASE WHEN '+guard.sql+' THEN 1 ELSE 0 END AS valid').bind(...guard.args).first<any>();if(!ok?.valid)throw new AppError('AREA_PRODUCT_BINDING_INVALID',409);}
export async function assertServiceAreaProductBindings(productId:string,unit:string,model?:SellingModel){
 const row=await serviceAreaDatabase().prepare("SELECT document FROM service_area_state WHERE id='global'").first<any>();if(!row)return;const document:ServiceAreaSet=JSON.parse(row.document);
 for(const b of document.bindings.filter(b=>b.productId===productId))if(b.optionId?!model?.enabled||!model.packages.some(p=>p.options.some(o=>o.id===b.optionId&&o.pricingMode==='UNIT')):!!model?.enabled||unit!=='VEHICLE')throw new AppError('AREA_UNLINK_BEFORE_PRODUCT_CHANGE',409);
}
