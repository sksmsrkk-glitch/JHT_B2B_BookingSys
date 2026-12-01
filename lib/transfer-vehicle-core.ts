import {AppError} from './booking-logic';
export type VehicleChannel={id:string;agencyId:string;code:string;name:string;status:'ACTIVE'|'INACTIVE'};
export type VehicleMapping={id:string;channelId:string;country:string;externalModelCode:string;externalModelName:string;productId:string;optionId:string;status:'ACTIVE'|'INACTIVE'};
export type VehicleDocument={channels:VehicleChannel[];mappings:VehicleMapping[]};
export type VehicleChange={op:'CHANNEL';value:VehicleChannel}|{op:'MAPPING';value:VehicleMapping}|{op:'STATUS';kind:'CHANNEL'|'MAPPING';id:string;status:'ACTIVE'|'INACTIVE'};
const fail=(code='VM_INPUT'):never=>{throw new AppError(code,400)};
const object=(value:any,keys:string[])=>{if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!keys.includes(k)))fail();return value};
export const vehicleId=(value:any)=>{if(typeof value!=='string'||! /^[A-Za-z0-9_-]{1,80}$/.test(value))fail();return value as string};
export const vehicleVersion=(value:any)=>{if(!Number.isSafeInteger(value)||value<0||value>=Number.MAX_SAFE_INTEGER)fail();return value as number};
const text=(value:any,max:number,empty=false)=>{if(typeof value!=='string'||value.length>max||(!empty&&!value.trim())||/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f]/u.test(value))fail();return value.trim()};
const status=(value:any):'ACTIVE'|'INACTIVE'=>{if(value!=='ACTIVE'&&value!=='INACTIVE')fail();return value};
export const vehicleCountry=(value:any)=>{if(typeof value!=='string'||! /^[A-Z]{2}$/.test(value))fail();return value as string};
// External codes keep their case and Unicode bytes. Do not silently merge distinct supplier IDs.
export const externalVehicleCode=(value:any)=>{const normalized=text(value,80);if(normalized!==value)fail();return normalized};
export function normalizeVehicleChange(input:any):VehicleChange{
 object(input,['op','value','kind','id','status','phase','revision','previewHash','reason','reviewed','requestKey']);
 if(input.op==='CHANNEL'){
  const v=object(input.value,['id','agencyId','code','name','status']);
  if(typeof v.code!=='string'||! /^[a-z0-9][a-z0-9_-]{0,59}$/.test(v.code))fail();
  return{op:'CHANNEL',value:{id:vehicleId(v.id),agencyId:vehicleId(v.agencyId),code:v.code,name:text(v.name,120),status:status(v.status)}};
 }
 if(input.op==='MAPPING'){
  const v=object(input.value,['id','channelId','country','externalModelCode','externalModelName','productId','optionId','status']);
  return{op:'MAPPING',value:{id:vehicleId(v.id),channelId:vehicleId(v.channelId),country:vehicleCountry(v.country),externalModelCode:externalVehicleCode(v.externalModelCode),externalModelName:text(v.externalModelName,120),productId:vehicleId(v.productId),optionId:v.optionId===''?'':vehicleId(v.optionId),status:status(v.status)}};
 }
 if(input.op==='STATUS'){
  if(!['CHANNEL','MAPPING'].includes(input.kind))fail();
  return{op:'STATUS',kind:input.kind,id:vehicleId(input.id),status:status(input.status)};
 }
 return fail();
}
export function applyVehicleChange(document:VehicleDocument,change:VehicleChange){
 const next=structuredClone(document);let before:any,after:any,kind:'CHANNEL'|'MAPPING';
 if(change.op==='STATUS'){
  kind=change.kind;const list=kind==='CHANNEL'?next.channels:next.mappings,item=list.find(v=>v.id===change.id);
  if(!item)throw new AppError('VM_NOT_FOUND',404);before=structuredClone(item);item.status=change.status;after=structuredClone(item);
 }else{
  kind=change.op;const list:any[]=kind==='CHANNEL'?next.channels:next.mappings;
  const old=list.find(v=>v.id===change.value.id);before=old?structuredClone(old):null;
  if(kind==='CHANNEL'&&old&&old.agencyId!==(change.value as VehicleChannel).agencyId)throw new AppError('VM_AGENCY_IMMUTABLE',409);
  if(kind==='CHANNEL'&&old&&old.code!==(change.value as VehicleChannel).code)throw new AppError('VM_CHANNEL_IDENTITY',409);
  if(kind==='MAPPING'&&old){const v=change.value as VehicleMapping;if(old.channelId!==v.channelId||old.country!==v.country||old.externalModelCode!==v.externalModelCode)throw new AppError('VM_MAPPING_IDENTITY',409);}
  const index=list.findIndex(v=>v.id===change.value.id);if(index<0)list.push(change.value);else list[index]=change.value;after=structuredClone(change.value);
 }
 const channelKeys=next.channels.map(c=>JSON.stringify([c.agencyId,c.code])),mappingKeys=next.mappings.map(m=>JSON.stringify([m.channelId,m.country,m.externalModelCode]));
 if(new Set(channelKeys).size!==channelKeys.length||new Set(mappingKeys).size!==mappingKeys.length)throw new AppError('VM_DUPLICATE',409);
 if(next.mappings.some(m=>!next.channels.some(c=>c.id===m.channelId)))throw new AppError('VM_CHANNEL',409);
 if(next.channels.length>500||next.mappings.length>5000||new TextEncoder().encode(JSON.stringify(next)).length>2000000)throw new AppError('VM_LIMIT',409);
 return{document:next,kind,before,after};
}
export type VehicleTarget={productId:string;packageId:string;optionId:string;title:string;optionName:string;ruleId:string;ruleName:string;status:string;enabled:boolean;maxPeople:number;maxLuggage:number};
export function vehicleTarget(product:any,optionId:string,transfer:any):VehicleTarget{
 const link=transfer.bindings.find((b:any)=>b.productId===product.id&&b.optionId===optionId),rule=transfer.rules.find((r:any)=>r.id===link?.ruleId);
 if(!link||!rule||rule.status!=='ACTIVE')throw new AppError('VM_RULE',409);
 let option:any,pkg:any;
 if(optionId){for(const p of product.sellingModel?.packages??[]){const o=p.options.find((x:any)=>x.id===optionId);if(o){pkg=p;option=o;break}}if(!product.sellingModel?.enabled||!option||option.pricingMode!=='UNIT')throw new AppError('VM_TARGET',409)}
 else if(product.sellingModel?.enabled||product.unit!=='VEHICLE')throw new AppError('VM_TARGET',409);
 return{productId:product.id,packageId:pkg?.id??'',optionId,title:product.title,optionName:option?pkg.name+' / '+option.name:'',ruleId:rule.id,ruleName:rule.name,status:product.status,enabled:!optionId||!!pkg.enabled&&!!option.enabled,maxPeople:option?.maxPax??product.maxPeople,maxLuggage:product.maxLuggage};
}
export function vehicleMappingReady(channel:VehicleChannel|undefined,agency:any,mapping:VehicleMapping,target:VehicleTarget|null){
 if(!channel||channel.status!=='ACTIVE')return'VM_CHANNEL_INACTIVE';
 if(!agency||agency.status!=='APPROVED')return'VM_AGENCY';
 if(mapping.status!=='ACTIVE')return'VM_MAPPING_INACTIVE';
 if(!target)return'VM_TARGET';
 if(target.status!=='PUBLISHED'||!target.enabled)return'VM_NOT_SELLING';
 return'READY';
}
