import {fareCategoryId,fareKinds,type FareKind} from './fare-categories';
import {normalizeModel,minute} from './selling-model';
import {minor,currencies} from './commerce-money';
import {normalizeFareCalendarPatch,planFareCalendar} from './fare-calendar-core';
import type {CalendarContext} from './migration-calendar';
import type {FareMigrationDay} from './migration-fares';
import type {MigrationPlan} from './migration-plan';

export type FareCalendarBinding={productId:string;optionId:string;fareId:string;kind:FareKind;name:string;slotId:string;poolId:string;poolSlotId:string;start:string;end:string;optionExternalId:string;fareExternalId:string;slotExternalId:string};
export const fareBindingKey=(b:Pick<FareCalendarBinding,'productId'|'optionId'|'fareId'|'slotId'>)=>JSON.stringify([b.productId,b.optionId,b.fareId,b.slotId]);
export const fareAppendMetadataPlan=(p:MigrationPlan)=>!!p.calendarAppend&&(Object.hasOwn(p,'fareDays')||Object.hasOwn(p.calendarAppend,'fareBindings'));
function fail():never{throw Error('Invalid stored fare calendar append plan.');}
const sourceId=(value:unknown)=>{if(typeof value!=='string'||!value.trim()||value.length>200)fail();return value as string;};
function canonicalBinding(value:any):FareCalendarBinding{
 const fields=['productId','optionId','fareId','kind','name','slotId','poolId','poolSlotId','start','end','optionExternalId','fareExternalId','slotExternalId'];if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).sort().join(',')!==fields.sort().join(','))fail();
 for(const key of ['productId','optionId','fareId','slotId','poolId','poolSlotId'])fareCategoryId(value[key]);for(const key of ['optionExternalId','fareExternalId','slotExternalId'])sourceId(value[key]);
 if(!fareKinds.includes(value.kind)||typeof value.name!=='string'||value.name.trim()!==value.name||value.name.length>150||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value.name)||typeof value.start!=='string'||typeof value.end!=='string'||value.start.length!==5||value.end.length!==5||minute(value.start)>=minute(value.end,true))fail();return value;
}
export function readFareAppendRow(v:Record<string,string>,context:CalendarContext,link:(entity:string,key:string)=>string,validatedModels=new WeakSet<object>()):{row:FareMigrationDay;binding:FareCalendarBinding}{
 if(!context.model)throw Error('Passenger fare calendar requires a current canonical selling model.');if(!validatedModels.has(context.model)){if(JSON.stringify(normalizeModel(context.model,context.currency))!==JSON.stringify(context.model))throw Error('Passenger fare calendar requires a current canonical selling model.');validatedModels.add(context.model);}
 const optionId=link('option',v.productExternalId+'/'+v.optionExternalId),fareId=link('fare',JSON.stringify([v.productExternalId,v.optionExternalId,v.fareExternalId])),slotId=link('slot',v.productExternalId+'/'+v.slotExternalId),o=context.model.packages.flatMap(p=>p.options).find(o=>o.id===optionId),f=o?.fareCategories?.find(f=>f.id===fareId),base=context.model.pools.find(p=>p.id===o?.poolId),service=base?.slots.find(s=>s.id===slotId);
 if(!o||o.pricingMode!=='PAX'||!f||!o.slotIds.includes(slotId)||!service)throw Error('Fare/option/service slot does not belong to this imported product.');const pool=context.model.pools.find(p=>p.id===(f.inventory?.poolId??o.poolId)),physicalId=f.inventory?.slots.find(s=>s.slotId===slotId)?.poolSlotId??(f.inventory?undefined:slotId),physical=pool?.slots.find(s=>s.id===physicalId);if(!pool||!physical||physical.start!==service.start||physical.end!==service.end)throw Error('Fare physical stock does not match the current service time.');
 const price=v.price??'',quota=v.quota??'',flag=v.blackout??'';if(price!==''&&!/^\d+(\.\d+)?$/.test(price)||quota!==''&&!/^\d+$/.test(quota)||!['','true','1','yes','Y','false','0','no','N'].includes(flag))throw Error('Fare calendar requires explicit decimal prices, integer quotas and true/false blackouts.');
 const patch=normalizeFareCalendarPatch({price:price===''?null:Number(price),quota:quota===''?null:Number(quota),blackout:['true','1','yes','Y'].includes(flag),note:v.note??''},n=>minor(n,context.currency)),normalized=planFareCalendar({productId:context.id,optionId,fareId},[v.date],[slotId],[],patch)[0];
 const binding=canonicalBinding({productId:context.id,optionId,fareId,kind:f.kind,name:f.name,slotId,poolId:pool.id,poolSlotId:physical.id,start:service.start,end:service.end,optionExternalId:v.optionExternalId,fareExternalId:v.fareExternalId,slotExternalId:v.slotExternalId});
 return {row:{productId:context.id,optionId,fareId,slotId,date:normalized.date,priceMinor:normalized.priceMinor,quota:normalized.quota,blackout:normalized.blackout,note:normalized.note},binding};
}
export function assertFareCalendarAppendPlan(plan:MigrationPlan){
 const meta=plan.calendarAppend;if(!meta||!Array.isArray(plan.fareDays)||!Array.isArray(meta.fareBindings)||!Array.isArray(meta.targets)||!Array.isArray(meta.references)||!Array.isArray(meta.review)||typeof meta.requiresAddons!=='boolean'||!plan.fareDays.length&&!plan.errors.length)fail();
 if(['products','models','assets','translations','references'].some(k=>!Array.isArray((plan as any)[k])||(plan as any)[k].length)||['registrations','transfer','serviceAreas','organization','addonModels'].some(k=>(plan as any)[k]!==undefined))fail();
 for(const k of ['productDays','poolDays','optionDays','addonDays','addonPoolDays'])if(!Array.isArray((plan as any)[k]))fail();
 const targets=new Map(meta.targets.map(t=>[t.id,t]));if(targets.size!==meta.targets.length)fail();const references=new Map(meta.references.map(r=>[JSON.stringify([r.entity,r.externalKey]),r.targetId]));if(references.size!==meta.references.length)fail();
 const bindings=new Map<string,FareCalendarBinding>();for(const b of meta.fareBindings){canonicalBinding(b);const target=targets.get(b.productId);if(!target||!(target.currency in currencies)||!Number.isSafeInteger(target.productRevision)||target.productRevision<1||!Number.isSafeInteger(target.modelRevision)||target.modelRevision!<1)fail();const k=fareBindingKey(b);if(bindings.has(k))fail();bindings.set(k,b);
  for(const [entity,key,id]of [['product',target.externalId,b.productId],['option',target.externalId+'/'+b.optionExternalId,b.optionId],['fare',JSON.stringify([target.externalId,b.optionExternalId,b.fareExternalId]),b.fareId],['slot',target.externalId+'/'+b.slotExternalId,b.slotId]])if(references.get(JSON.stringify([entity,key]))!==id)fail();
 }
 const used=new Set<string>(),seen=new Set<string>();for(const d of plan.fareDays){if(!d||typeof d!=='object'||Array.isArray(d)||Object.keys(d).sort().join(',')!==['productId','optionId','fareId','slotId','date','priceMinor','quota','blackout','note'].sort().join(','))fail();const k=fareBindingKey(d);if(!bindings.has(k))fail();used.add(k);const dated=JSON.stringify([k,d.date]);if(seen.has(dated))fail();seen.add(dated);
  if(d.priceMinor!==null&&(!Number.isSafeInteger(d.priceMinor)||d.priceMinor<0||d.priceMinor>10000000000)||d.quota!==null&&(!Number.isSafeInteger(d.quota)||d.quota<0||d.quota>100000)||![0,1].includes(d.blackout)||typeof d.note!=='string')fail();const patch=normalizeFareCalendarPatch({price:d.priceMinor,quota:d.quota,blackout:!!d.blackout,note:d.note},n=>n as number),r=planFareCalendar(d,[d.date],[d.slotId],[],patch)[0];if(r.note!==d.note)fail();
 }
 if(used.size!==bindings.size)fail();
}
