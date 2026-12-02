import {normalizeModel} from './selling-model';
import {fareCalendarRelationIssues} from './fare-migration-relations';
import {normalizeFareCalendarPatch,planFareCalendar} from './fare-calendar-core';
import type {MigrationPlan} from './migration-plan';
const options=(model:any):any[]=>Array.isArray(model?.packages)?model.packages.flatMap((p:any)=>Array.isArray(p?.options)?p.options:[]):[];
export function fareMetadataPlan(plan:MigrationPlan){return Object.hasOwn(plan,'fareDays')||plan.products.some((p:any)=>options(p?.sellingModel).some(o=>o&&Object.hasOwn(o,'fareCategories')))||Array.isArray(plan.models)&&plan.models.some((m:any)=>options(m?.document).some(o=>o&&Object.hasOwn(o,'fareCategories')));}
export function assertFareMigrationPlan(plan:MigrationPlan){
 const invalid=()=>{throw Error('Invalid stored passenger fare migration plan.');};
 if(!Array.isArray(plan.models)||!Array.isArray(plan.fareDays)||!Array.isArray(plan.poolDays)||!Array.isArray(plan.optionDays)||new Set(plan.products.map(p=>p.id)).size!==plan.products.length||new Set(plan.models.map(m=>m.productId)).size!==plan.models.length)invalid();
 for(const model of plan.models){const p=plan.products.find(p=>p.id===model.productId);if(!p||!p.sellingModel||JSON.stringify(p.sellingModel)!==JSON.stringify(model.document)||JSON.stringify(normalizeModel(model.document,p.currency!))!==JSON.stringify(model.document))invalid();}
 for(const p of plan.products)if(p.sellingModel&&!plan.models.some(m=>m.productId===p.id))invalid();
 const seen=new Set<string>();
 for(const d of plan.fareDays!){
  if(!d||typeof d!=='object'||Array.isArray(d)||Object.keys(d).sort().join(',')!==['productId','optionId','fareId','slotId','date','priceMinor','quota','blackout','note'].sort().join(','))invalid();
  const p=plan.products.find(p=>p.id===d.productId),o=p?.sellingModel?.packages.flatMap(pkg=>pkg.options).find(o=>o.id===d.optionId);if(!o?.fareCategories?.some(f=>f.id===d.fareId)||!o.slotIds.includes(d.slotId))invalid();
  const k=JSON.stringify([d.productId,d.optionId,d.fareId,d.slotId,d.date]);if(seen.has(k))invalid();seen.add(k);
  if(d.priceMinor!==null&&(!Number.isSafeInteger(d.priceMinor)||d.priceMinor<0||d.priceMinor>10000000000)||d.quota!==null&&(!Number.isSafeInteger(d.quota)||d.quota<0||d.quota>100000)||![0,1].includes(d.blackout)||typeof d.note!=='string')invalid();
  // The same core validates API and stored CSV notes, prices, quotas and IDs.
  const patch=normalizeFareCalendarPatch({price:d.priceMinor,quota:d.quota,blackout:!!d.blackout,note:d.note},n=>n as number),row=planFareCalendar({productId:d.productId,optionId:d.optionId,fareId:d.fareId},[d.date],[d.slotId],[],patch)[0];if(row.note!==d.note)invalid();
 }
 for(const d of plan.optionDays){const p=plan.products.find(p=>p.id===d.productId),o=p?.sellingModel?.packages.flatMap(pkg=>pkg.options).find(o=>o.id===d.optionId);if(o?.fareCategories&&['adultPrice','childPrice','infantPrice','unitPrice'].some(k=>(d as any)[k]!==null))invalid();}
 if(fareCalendarRelationIssues(plan).length)invalid();
}
