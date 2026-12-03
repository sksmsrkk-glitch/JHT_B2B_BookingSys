import {AppError} from './booking-logic';
import type {Product} from './catalog';

export type ChannelStatus='ACTIVE'|'INACTIVE';
export type ChannelValue={id:string;agencyId:string;code:string;name:string;protocol:'UNVERIFIED'|'BOOKINGMETA_V23';status:ChannelStatus};
export type ChannelSkuValue={id:string;channelId:string;externalProductId:string;externalSkuId:string;label:string;productId:string;packageId:string;optionId:string;slotId:string;fareId:string;status:ChannelStatus};
export type ChannelChange={kind:'CHANNEL';value:ChannelValue}|{kind:'MAPPING';value:ChannelSkuValue};
export type ChannelTarget={productId:string;productTitle:string;productStatus:string;packageId:string;packageName:string;optionId:string;optionName:string;slotId:string;slotName:string;fareId:string;fareName:string;fareKind:string;pricingMode:string;unit:string;currency:string;enabled:boolean};
const fail=(code='CM_INPUT',status=400):never=>{throw new AppError(code,status)};
export function channelObject(value:any,keys:string[]){if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!keys.includes(k)))fail();return value}
export const channelId=(v:unknown,empty=false)=>{if(empty&&v==='')return '';if(typeof v!=='string'||! /^[A-Za-z0-9_-]{1,80}$/.test(v))fail();return v as string};
export function channelTextValue(v:unknown,max:number,empty=false){if(typeof v!=='string'||v!==v.trim()||v.length>max||!empty&&!v||/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f]/u.test(v))fail();return v as string}
export const channelRevision=(v:unknown)=>{if(!Number.isSafeInteger(v)||Number(v)<0||Number(v)>=Number.MAX_SAFE_INTEGER)fail();return Number(v)};
const status=(v:any):ChannelStatus=>{if(v!=='ACTIVE'&&v!=='INACTIVE')fail();return v};
export function normalizeChannelChange(input:any):ChannelChange{
 channelObject(input,['kind','value','phase','revision','previewHash','reviewed','reason','requestKey']);
 if(input.kind==='CHANNEL'){
  const v=channelObject(input.value,['id','agencyId','code','name','protocol','status']);
  if(typeof v.code!=='string'||! /^[a-z0-9][a-z0-9_-]{0,59}$/.test(v.code)||!['UNVERIFIED','BOOKINGMETA_V23'].includes(v.protocol))fail();
  return{kind:'CHANNEL',value:{id:channelId(v.id),agencyId:channelId(v.agencyId),code:v.code,name:channelTextValue(v.name,160),protocol:v.protocol,status:status(v.status)}};
 }
 if(input.kind==='MAPPING'){
  const v=channelObject(input.value,['id','channelId','externalProductId','externalSkuId','label','productId','packageId','optionId','slotId','fareId','status']);
  const value:ChannelSkuValue={id:channelId(v.id),channelId:channelId(v.channelId),externalProductId:channelTextValue(v.externalProductId,128,true),externalSkuId:channelTextValue(v.externalSkuId,128),label:channelTextValue(v.label,160),productId:channelId(v.productId),packageId:channelId(v.packageId,true),optionId:channelId(v.optionId,true),slotId:channelId(v.slotId,true),fareId:channelId(v.fareId,true),status:status(v.status)};
  if(!!value.packageId!==!!value.optionId||!value.optionId&&(value.slotId||value.fareId))fail();return{kind:'MAPPING',value};
 }
 return fail();
}
export function channelIdentity(change:ChannelChange,before:ChannelValue|ChannelSkuValue|null){
 if(!before)return;const keys=change.kind==='CHANNEL'?['agencyId','code']:['channelId','externalProductId','externalSkuId'];
 if(keys.some(k=>(before as any)[k]!== (change.value as any)[k]))fail('CM_IDENTITY',409);
}
/** Project only current selection identities. No rich content, supplier source, rates or guest data. */
export function channelProductChoices(product:Product){
 const model=product.sellingModel;return{productId:product.id,title:product.title,status:product.status??'DRAFT',unit:product.unit,currency:product.currency??'KRW',sellingEnabled:!!model?.enabled,packages:(model?.packages??[]).map(p=>({id:p.id,name:p.name,enabled:p.enabled,options:p.options.map(o=>({id:o.id,name:o.name,enabled:o.enabled,pricingMode:o.pricingMode,slots:o.slotIds.map(id=>model!.pools.find(pool=>pool.id===o.poolId)?.slots.find(s=>s.id===id)).filter(Boolean).map(s=>({id:s!.id,name:s!.name,start:s!.start,end:s!.end,enabled:s!.enabled})),fares:(o.fareCategories??[]).map(f=>({id:f.id,name:f.name,kind:f.kind,enabled:f.enabled}))}))}))};
}
export function channelTarget(product:Product,value:ChannelSkuValue):ChannelTarget{
 if(product.id!==value.productId)fail('CM_TARGET',409);const model=product.sellingModel;
 const base={productId:product.id,productTitle:product.title,productStatus:product.status??'DRAFT',unit:product.unit,currency:product.currency??'KRW'};
 if(!model?.enabled){if(value.packageId||value.optionId||value.slotId||value.fareId)fail('CM_TARGET',409);return{...base,packageId:'',packageName:'',optionId:'',optionName:'',slotId:'',slotName:'',fareId:'',fareName:'',fareKind:'',pricingMode:product.unit==='PERSON'?'PAX':'UNIT',enabled:product.status==='PUBLISHED'}};
 const pkg=model.packages.find(p=>p.id===value.packageId),option=pkg?.options.find(o=>o.id===value.optionId),pool=model.pools.find(p=>p.id===option?.poolId),slot=pool?.slots.find(s=>s.id===value.slotId&&option?.slotIds.includes(s.id)),fare=value.fareId?option?.fareCategories?.find(f=>f.id===value.fareId):null;
 if(!pkg||!option||!slot||value.fareId&&(!fare||option.pricingMode!=='PAX'))return fail('CM_TARGET',409);
 return{...base,packageId:pkg.id,packageName:pkg.name,optionId:option.id,optionName:option.name,slotId:slot.id,slotName:slot.name,fareId:fare?.id??'',fareName:fare?.name??'',fareKind:fare?.kind??'',pricingMode:option.pricingMode,enabled:product.status==='PUBLISHED'&&pkg.enabled&&option.enabled&&slot.enabled&&(!fare||fare.enabled)};
}
export function channelReadiness(channel:{status:string}|null,agency:{status:string}|null,mapping:{status:string},target:ChannelTarget|null,saleAllowed=true){
 if(!channel||channel.status!=='ACTIVE')return 'CM_CHANNEL_INACTIVE';if(!agency||agency.status!=='APPROVED')return 'CM_AGENCY';if(mapping.status!=='ACTIVE')return 'CM_MAPPING_INACTIVE';if(!target)return 'CM_TARGET';if(!target.enabled)return 'CM_NOT_SELLING';if(!saleAllowed)return 'CM_SALES_BLOCKED';return 'CM_VALID';
}
export const channelCanonical=(v:any):any=>Array.isArray(v)?v.map(channelCanonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,channelCanonical(v[k])])):v;
