import {normalizeAddonModel,addonMinor,addonInteger} from './addon-core';
import type {AddonModel} from './addon-types';
import {dateValue} from './commerce';

// Source IDs are translated through the same batch's product/package/pool map.
// Supplier fields deliberately require existing JHT IDs; source supplier IDs
// cannot silently turn into an unrelated internal supplier or an empty link.
export async function migrationAddons(rows:any[],products:any[],child:(kind:string,pid:string,eid:string)=>string,ref:(kind:string,key:string)=>Promise<string>,issue:(row:any,message:string,warning?:boolean)=>void){
 const models=new Map<string,{productId:string;document:AddonModel}>(),definitions=new Map<string,any>(),days:any[]=[],poolDays:any[]=[],seen=new Set<string>();
 const list=(v:string)=>v?.trim().startsWith('[')?JSON.parse(v):v?.split('|').map(s=>s.trim()).filter(Boolean)??[];
 const bool=(v:string,fallback:boolean)=>{if(!v)return fallback;if(['true','1','yes','Y'].includes(v))return true;if(['false','0','no','N'].includes(v))return false;throw Error('추가 옵션 불리언은 true/false 또는1/0으로 입력해 주세요.');};
 const product=(v:any)=>{const p=products.find(p=>p.source.externalId===v.productExternalId);if(!p)throw Error('추가 옵션에 연결할 같은 배치의 상품이 없습니다.');return p;};
 for(const r of rows.filter(r=>r.entity==='addons'))try{
  const v=r.v,p=product(v);if(!v.externalId?.trim()||v.externalId.length>200)throw Error('추가 옵션 원본 ID를 확인해 주세요.');
  const id=await ref('addon',v.productExternalId+'/'+v.externalId),packageIds=list(v.packageExternalIds).map((id:string)=>child('package',v.productExternalId,id)),inventory=v.inventory||'UNLIMITED';
  const a=normalizeAddonModel({addons:[{id,name:v.name,description:v.description??'',enabled:bool(v.enabled,true),packageIds,limitToBookingQuantity:bool(v.limitToBookingQuantity,true),maxQuantity:v.maxQuantity===''?100:Number(v.maxQuantity),applyAgencyPricing:bool(v.applyAgencyPricing,true),unitPrice:Number(v.unitPrice),inventory,poolId:inventory==='SHARED'?child('pool',v.productExternalId,v.poolExternalId):'',supplierId:v.supplierId??'',resourceId:v.resourceId??'',cost:v.cost===''?null:Number(v.cost),costCurrency:v.costCurrency??'',translations:v.translationsJson?JSON.parse(v.translationsJson):{}}]},p.currency).addons[0];
  if(v.unitPrice==='')throw Error('추가 옵션 기본 판매가는 필수입니다. 무료인 경우0을 입력해 주세요.');
  if(!['DAILY','SHARED'].includes(inventory)&&v.poolExternalId||inventory==='DAILY'&&v.poolExternalId)throw Error('공유 방식만 재고 그룹을 연결할 수 있습니다.');
  if(!models.has(p.id))models.set(p.id,{productId:p.id,document:{addons:[]}});models.get(p.id)!.document.addons.push(a);definitions.set(v.productExternalId+'/'+v.externalId,a);
  if(a.supplierId)issue(r,'supplierId/resourceId는 기존 JHT 내부 ID입니다. BookingMeta 원본 공급사 ID는 자동 연결하지 않으며 현재 등록된 공급사와 대조합니다.',true);
 }catch(e:any){issue(r,e.message);}
 for(const m of models.values())try{m.document=normalizeAddonModel(m.document,products.find(p=>p.id===m.productId).currency);}catch(e:any){issue({file:m.productId,record:0},e.message);}
 for(const r of rows.filter(r=>r.entity==='addon_calendar'))try{
  const v=r.v,p=product(v),a=definitions.get(v.productExternalId+'/'+v.addonExternalId);if(!a)throw Error('추가 옵션 운영일에 대응하는 원본 옵션이 없습니다.');const date=dateValue(v.date),key=p.id+'/'+a.id+'/'+date;if(seen.has(key))throw Error('추가 옵션 운영일이 중복됩니다.');seen.add(key);
  if(a.inventory==='DAILY'&&v.capacity==='')throw Error('일자별 추가 옵션 재고 수량을 명시해 주세요.');if(a.inventory!=='DAILY'&&v.capacity!=='')throw Error('독립 일자별 재고 방식에만 capacity를 입력합니다.');
  const row={productId:p.id,addonId:a.id,date,price:v.unitPrice===''?null:addonMinor(Number(v.unitPrice),p.currency),blackout:Number(bool(v.blackout,false))};days.push(row);if(a.inventory==='DAILY')poolDays.push({...row,capacity:addonInteger(Number(v.capacity))});
 }catch(e:any){issue(r,e.message);}
 for(const m of models.values())for(const a of m.document.addons)if(!days.some(d=>d.productId===m.productId&&d.addonId===a.id))issue({file:m.productId,record:0},'추가 옵션 운영일 미등록: 초안에 보존되며 운영일 등록 전에는 예약할 수 없습니다: '+a.name,true);
 return {addonModels:[...models.values()],addonDays:days,addonPoolDays:poolDays};
}
