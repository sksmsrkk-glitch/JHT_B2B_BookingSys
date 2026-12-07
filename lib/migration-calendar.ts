import {readFareAppendRow,fareBindingKey,type FareCalendarBinding} from './migration-fare-calendar';
import {AppError} from './booking-logic';
import {currencies,dateValue,minor} from './commerce';
import {mappedCsv,type MigrationFile} from './migration-csv';
import type {MigrationPlan} from './migration-plan';
import type {SellingModel} from './selling-types';
import type {AddonModel} from './addon-types';

export const calendarEntities=['product_calendar','pool_calendar','option_calendar','addon_calendar','fare_calendar'] as const;
export type CalendarTarget={id:string;externalId:string;title:string;currency:string;status:string;productRevision:number;modelRevision:number|null;addonRevision:number|null};
export type CalendarContext=CalendarTarget&{model:SellingModel|null;addons:AddonModel|null};
export type CalendarReference={entity:string;externalKey:string;targetId:string};
export type CalendarAppend={targets:CalendarTarget[];references:CalendarReference[];requiresAddons:boolean;fareBindings?:FareCalendarBinding[];review:{entity:string;productId:string;externalId:string;childExternalId:string;slotExternalId:string;fareExternalId?:string;rows:number;from:string;to:string}[]};
export type CalendarRow={file:string;record:number;entity:string;v:Record<string,string>};
export function readCalendarFiles(files:MigrationFile[]){
 if(!Array.isArray(files)||!files.length||files.length>20)throw new AppError('CSV 파일 1~20개를 선택해 주세요.');
 const rows:CalendarRow[]=[],errors:MigrationPlan['errors']=[],warnings:MigrationPlan['warnings']=[];
 for(const f of files){try{if(!f||typeof f.name!=='string'||!f.name.trim()||f.name.length>200||typeof f.text!=='string')throw Error('CSV 이름·텍스트를 확인해 주세요.');if(!(calendarEntities as readonly string[]).includes(f.entity))throw Error('운영일 추가 모드에서는 product/pool/option/addon/fare_calendar만 사용할 수 있습니다.');const parsed=mappedCsv(f);if(parsed.unmapped.length)warnings.push({file:f.name,record:1,message:'실행에 매핑되지 않은 열을 원본에 보존합니다: '+parsed.unmapped.join(', ')});for(const r of parsed.rows)rows.push({file:f.name,record:r.record,entity:f.entity,v:r.values});}catch(e:any){errors.push({file:f?.name??'CSV',record:1,message:e.message});}}
 if(rows.length>10000)throw new AppError('한 배치는 최대 10,000행입니다. 운영일을 나누어 추가해 주세요.');
 if(new Set(rows.map(r=>r.v.productExternalId)).size>200)throw new AppError('한 배치는 최대 200개 기존 상품입니다.');
 if(!rows.length&&!errors.length)errors.push({file:'CSV',record:1,message:'추가할 운영일 행이 없습니다.'});
 return {rows,errors,warnings};
}
const integer=(v:string,label:string)=>{if(!/^\d+$/.test(v)||!Number.isSafeInteger(Number(v))||Number(v)>100000)throw Error(label+': 0~100000 정수를 명시해 주세요.');return Number(v);};
const rate=(v:string,currency:string)=>{if(v==='')return null;if(!/^\d+(\.\d+)?$/.test(v))throw Error('요금은 음수가 아닌 십진수로 입력해 주세요.');return minor(Number(v),currency);};
const flag=(v:string)=>{if(['','false','0','no','N'].includes(v))return 0;if(['true','1','yes','Y'].includes(v))return 1;throw Error('Black-out은 true/false 또는1/0이어야 합니다.');};
export function buildCalendarAppendPlan(parsed:ReturnType<typeof readCalendarFiles>,contexts:CalendarContext[],references:CalendarReference[]):MigrationPlan{
 const plan:MigrationPlan={version:4,products:[],models:[],productDays:[],poolDays:[],optionDays:[],addonDays:[],addonPoolDays:[],assets:[],translations:[],references:[],errors:[...parsed.errors],warnings:[...parsed.warnings],counts:{},sourceRows:parsed.rows.length,calendarAppend:{targets:[],references:[],requiresAddons:false,review:[]}};
 if(parsed.rows.some(r=>r.entity==='fare_calendar')){plan.version=13;plan.fareDays=[];plan.calendarAppend!.fareBindings=[];}
 const fareBindings=new Map<string,FareCalendarBinding>(),validatedFareModels=new WeakSet<object>();
 const meta=plan.calendarAppend!,byExternal=new Map(contexts.map(c=>[c.externalId,c])),refs=new Map(references.map(r=>[JSON.stringify([r.entity,r.externalKey]),r])),usedRefs=new Map<string,CalendarReference>(),targets=new Map<string,CalendarTarget>(),seen=new Set<string>(),review=new Map<string,CalendarAppend['review'][number]>();
 const link=(entity:string,key:string)=>{const r=refs.get(JSON.stringify([entity,key]));if(!r)throw Error('먼저 이전한 원본 ID를 찾을 수 없습니다: '+entity+' / '+key);usedRefs.set(JSON.stringify([entity,key]),r);return r.targetId;};
 for(const r of parsed.rows)try{
  const v=r.v,c=byExternal.get(v.productExternalId);if(!c)throw Error('먼저 이전한 상품 원본 ID가 없습니다: '+v.productExternalId);if(link('product',v.productExternalId)!==c.id)throw Error('원본 상품 연결이 변경되었습니다.');if(!(c.currency in currencies))throw Error('상품 통화를 확인해 주세요.');
  const date=dateValue(v.date),note=v.note??'';if(note.length>(r.entity==='fare_calendar'?1000:300))throw Error('운영 메모 길이를 확인해 주세요.');const base={productId:c.id,date,blackout:flag(v.blackout),note},model=c.model;let child='',slot='',fareExternalId='';
  if(r.entity==='product_calendar'){if(model?.enabled)throw Error('패키지 상품은 pool/option_calendar를 사용해 주세요.');plan.productDays.push({...base,capacity:integer(v.capacity,'재고'),price:rate(v.price,c.currency)});}
  if(r.entity==='pool_calendar'){child=v.poolExternalId;const poolId=link('pool',v.productExternalId+'/'+child);if(!model?.pools.some(p=>p.id===poolId))throw Error('해당 상품에 속하지 않는 공유 재고 그룹입니다.');plan.poolDays.push({...base,poolId,capacity:v.capacity==='-1'||v.capacity==="'-1"?-1:integer(v.capacity,'공유 재고')});}
  if(r.entity==='option_calendar'){
   child=v.optionExternalId;slot=v.slotExternalId;const optionId=link('option',v.productExternalId+'/'+child),slotId=link('slot',v.productExternalId+'/'+slot),option=model?.packages.flatMap(p=>p.options).find(o=>o.id===optionId),pool=model?.pools.find(p=>p.id===option?.poolId);
   if(!option||!option.slotIds.includes(slotId)||!pool?.slots.some(s=>s.id===slotId))throw Error('옵션·시간대·공유 그룹이 해당 상품에서 연결되지 않았습니다.');
   if(option.fareCategories&&['adultPrice','childPrice','infantPrice','unitPrice'].some(k=>v[k]!==''))throw Error('Passenger fare options cannot use legacy option_calendar prices. Use fare_calendar rows for the selected fare.');
   if(option.pricingMode==='UNIT'&&['adultPrice','childPrice','infantPrice'].some(k=>v[k]!==''))throw Error('UNIT 옵션에는 unitPrice만 입력해 주세요.');if(option.pricingMode==='PAX'&&v.unitPrice!=='')throw Error('PAX 옵션에는 연령별 요금만 입력해 주세요.');if(!option.childAllowed&&v.childPrice!==''||!option.infantAllowed&&v.infantPrice!=='')throw Error('허용되지 않는 연령의 요금을 입력할 수 없습니다.');
   const rates=Object.fromEntries(['adultPrice','childPrice','infantPrice','unitPrice'].map(k=>[k,rate(v[k],c.currency)]));plan.optionDays.push({...base,optionId,slotId,poolId:pool.id,...rates,quota:v.quota===''?null:integer(v.quota,'옵션 한도')});
  }
  if(r.entity==='fare_calendar'){const result=readFareAppendRow(v,c,link,validatedFareModels);if(seen.has(JSON.stringify([r.entity,c.id,v.optionExternalId,v.slotExternalId,v.fareExternalId,date])))throw Error('중복 운영일·옵션·요금·시간대입니다.');plan.fareDays!.push(result.row);fareBindings.set(fareBindingKey(result.binding),result.binding);child=v.optionExternalId;slot=v.slotExternalId;fareExternalId=v.fareExternalId;}
  if(r.entity==='addon_calendar'){
   child=v.addonExternalId;const addonId=link('addon',v.productExternalId+'/'+child),a=c.addons?.addons.find(a=>a.id===addonId);if(!a)throw Error('해당 상품에 속하지 않는 추가 옵션입니다.');if(a.inventory==='SHARED'&&!model?.pools.some(p=>p.id===a.poolId))throw Error('추가 옵션의 공유 재고 연결이 유효하지 않습니다.');if(a.inventory!=='DAILY'&&v.capacity!=='')throw Error('DAILY 추가 옵션에만 capacity를 입력해 주세요.');
   const row={...base,addonId,price:rate(v.unitPrice,c.currency),poolId:a.inventory==='SHARED'?a.poolId:''};plan.addonDays!.push(row);if(a.inventory==='DAILY')plan.addonPoolDays!.push({...row,capacity:integer(v.capacity,'추가 옵션 재고')});meta.requiresAddons=true;
  }
  const key=JSON.stringify([r.entity,c.id,child,slot,fareExternalId,date]);if(seen.has(key))throw Error('중복 운영일·옵션·시간대입니다.');seen.add(key);
  const {model:_m,addons:_a,...target}=c;targets.set(c.id,target);const rk=JSON.stringify([r.entity,c.id,child,slot,fareExternalId]),existing=review.get(rk);if(existing){existing.rows++;if(date<existing.from)existing.from=date;if(date>existing.to)existing.to=date;}else review.set(rk,{entity:r.entity,productId:c.id,externalId:c.externalId,childExternalId:child,slotExternalId:slot,...(fareExternalId?{fareExternalId}:{}),rows:1,from:date,to:date});
 }catch(e:any){if(plan.errors.length<200)plan.errors.push({file:r.file,record:r.record,message:e.message});}
 if(meta.fareBindings)meta.fareBindings=[...fareBindings.values()];
 meta.targets=[...targets.values()];meta.references=[...usedRefs.values()];meta.review=[...review.values()];
 for(const key of ['models','assets','translations','productDays','poolDays','optionDays','addonDays','addonPoolDays'] as const)plan.counts[key]=plan[key]?.length??0;plan.counts.products=meta.targets.length;if(plan.fareDays)plan.counts.fareDays=plan.fareDays.length;
 return plan;
}

// Fixed identifiers only; input values are always bound, never SQL identifiers.
export const calendarTables=[
 {table:'product_calendar',rows:'productDays',keys:{product_id:'productId',date:'date'},fields:{price:'price',capacity:'capacity',blackout:'blackout',note:'note'}},
 {table:'pool_calendar',rows:'poolDays',keys:{product_id:'productId',pool_id:'poolId',date:'date'},fields:{capacity:'capacity',blackout:'blackout',note:'note'}},
 {table:'option_calendar',rows:'optionDays',keys:{product_id:'productId',option_id:'optionId',date:'date',slot_id:'slotId'},fields:{adult_price:'adultPrice',child_price:'childPrice',infant_price:'infantPrice',unit_price:'unitPrice',quota:'quota',blackout:'blackout',note:'note'}},
 {table:'fare_calendar',rows:'fareDays',keys:{product_id:'productId',option_id:'optionId',fare_id:'fareId',date:'date',slot_id:'slotId'},fields:{price_minor:'priceMinor',quota:'quota',blackout:'blackout',note:'note'}},
 {table:'addon_calendar',rows:'addonDays',keys:{product_id:'productId',addon_id:'addonId',date:'date'},fields:{price:'price',blackout:'blackout'}},
 {table:'addon_pool_calendar',rows:'addonPoolDays',keys:{product_id:'productId',addon_id:'addonId',date:'date'},fields:{capacity:'capacity',blackout:'blackout'}}
] as const;
