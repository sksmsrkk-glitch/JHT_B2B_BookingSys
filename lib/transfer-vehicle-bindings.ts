import {env}from'cloudflare:workers';
import {AppError}from'./booking-logic';
import type{SellingModel}from'./selling-types';
import type{VehicleDocument}from'./transfer-vehicle-core';
export async function assertNoActiveVehicleMappings(productIds:string[]){
 if(!env.DB)throw new AppError('Database unavailable.',503);
 const row=await env.DB.prepare("SELECT document FROM transfer_vehicle_state WHERE id='global'").first<{document:string}>();
 if(row&&(JSON.parse(row.document) as VehicleDocument).mappings.some(m=>m.status==='ACTIVE'&&productIds.includes(m.productId)))throw new AppError('VM_TARGET_IN_USE',409);
}
export async function assertVehicleProductBindings(productId:string,unit:string,model?:SellingModel){
 if(!env.DB)throw new AppError('Database unavailable.',503);
 const row=await env.DB.prepare("SELECT document FROM transfer_vehicle_state WHERE id='global'").first<{document:string}>();
 if(!row)return;const document:VehicleDocument=JSON.parse(row.document);
 for(const mapping of document.mappings.filter(m=>m.productId===productId&&m.status==='ACTIVE')){
  if(mapping.optionId?!model?.enabled||!model.packages.some(p=>p.options.some(o=>o.id===mapping.optionId&&o.pricingMode==='UNIT')):!!model?.enabled||unit!=='VEHICLE')throw new AppError('VM_TARGET_IN_USE',409);
 }
}
