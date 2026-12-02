import {packagePickupField} from './package-pickup';
import {packageServiceDetailsField} from './package-service-details';
import {perOrderReady,perOrderSelectionGuard,preloadedModelGuard,supplierAvailability,supplierMinimumAvailable,assertSupplierSelection} from './supplier-package-source';
import {assertAddonModelBindings} from './addon-admin';
import {assertTransferProductBindings} from './transfer-rule-bindings';
import {assertServiceAreaProductBindings} from './service-area-bindings';
import type {AgencyPriceContext} from './agency-pricing-core';
import {normalizePackageOperations,freezeOperations,operationDateAvailable} from './package-operations';
import {assertLinkedPackages} from './catalog-organization-source';
import {selectedClassification} from './catalog-organization-types';
import {authorizedBatch,authorizedRun,type AuthorizationGuard} from './authorization-transaction';
import {env} from 'cloudflare:workers';
import type {Product} from './catalog';
import type {SellingModel,SaleOption,StockPool,TimeSlot,TourPackage} from './selling-types';
import {AppError,clean} from './booking-logic';
import {assertBookingWindow,bookingWindow,normalizeBookingRules} from './product-rules';
import {normalizeBookingRequirements,effectiveBookingRequirements} from './booking-requirements';
import {commit,dateValue,dates,findProduct,major,minor,revision,today,applyPricing,type BatchPricingContext} from './commerce';
const db=()=>{if(!env.DB)throw new AppError('데이터베이스 연결이 필요합니다.',503);return env.DB};
const active="b.status IN ('REQUESTED','CONFIRMED')";
const cas="(SELECT COALESCE(MAX(revision),0) FROM commerce_state WHERE id='global')=?";
export const emptyModel=():SellingModel=>({enabled:false,packages:[],pools:[]});
export const optionEntries=(m:SellingModel)=>m.packages.flatMap(pkg=>pkg.options.map(option=>({pkg,option})));
export function minute(value:unknown,end=false){const t=clean(value,5);if(end&&t==='24:00')return 1440;if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(t))throw new AppError('시간은 HH:mm 형식으로 입력해 주세요.');return Number(t.slice(0,2))*60+Number(t.slice(3));}
function int(v:any,min:number,max:number,label:string){if(typeof v!=='number'||!Number.isSafeInteger(v)||v<min||v>max)throw new AppError(label+' 값을 확인해 주세요.');return v;}
function id(v:any){const x=clean(v,80);if(!/^[A-Za-z0-9_-]{1,80}$/.test(x))throw new AppError('패키지·옵션·재고·시간대 ID를 확인해 주세요.');return x;}
function name(v:any,label:string){const x=clean(v,150);if(!x)throw new AppError(label+' 이름을 입력해 주세요.');return x;}
function array(v:any,max:number,label:string){if(!Array.isArray(v)||v.length>max)throw new AppError(`${label}: 최대 ${max}개를 사용할 수 있습니다.`);return v;}
function unique(ids:string[],label:string){if(new Set(ids).size!==ids.length)throw new AppError(label+' ID가 중복됩니다.');}
export async function sellingModel(productId:string,admin=false):Promise<SellingModel>{const row=await db().prepare('SELECT document FROM selling_models WHERE product_id=?').bind(productId).first<any>();const m:SellingModel=row?JSON.parse(row.document):emptyModel();return admin?m:publicModel(m);}
export function publicModel(m:SellingModel):SellingModel{
 if(!m.enabled)return emptyModel();
 const pools=m.pools.map(p=>({...p,slots:p.slots.filter(s=>s.enabled)}));
 const packages=m.packages.filter(p=>p.enabled).map(p=>({...p,options:p.options.filter(o=>o.enabled).map(o=>({...o,slotIds:o.slotIds.filter(id=>pools.find(g=>g.id===o.poolId)?.slots.some(s=>s.id===id))})).filter(o=>o.slotIds.length)})).filter(p=>p.options.length);
 return {...m,pools,packages};
}
export function normalizeModel(v:any,currency:string):SellingModel{
 if(!v||typeof v.enabled!=='boolean')throw new AppError('패키지 판매 설정을 확인해 주세요.');
 const pools:StockPool[]=array(v.pools,20,'공유 재고 그룹').map(p=>{
  if(!['DAY','TIME'].includes(p.scope)||!['PERSON','UNIT'].includes(p.unit))throw new AppError('재고 공유 방식과 단위를 확인해 주세요.');
  const slots:TimeSlot[]=array(p.slots,24,'시간대').map(s=>{if(minute(s.start)>=minute(s.end,true))throw new AppError('종료 시간은 시작 시간보다 늦어야 합니다.');return {id:id(s.id),name:name(s.name,'시간대'),start:clean(s.start,5),end:clean(s.end,5),enabled:!!s.enabled};});
  unique(slots.map(s=>s.id),'시간대');if(!slots.length)throw new AppError('재고 그룹에 시간대를 추가해 주세요.');
  return {id:id(p.id),name:name(p.name,'재고 그룹'),scope:p.scope,unit:p.unit,unitLabel:clean(p.unitLabel,20)||(p.unit==='PERSON'?'명':'개'),countInfants:p.countInfants!==false,slots};
 });unique(pools.map(p=>p.id),'재고 그룹');
 const packages:TourPackage[]=array(v.packages,20,'패키지').map(p=>({id:id(p.id),name:name(p.name,'패키지'),description:clean(p.description,1000),enabled:!!p.enabled,...packageServiceDetailsField(p.serviceDetails),...packagePickupField(p.pickupSettings),...(p.operations===undefined||p.operations===null?{}:{operations:normalizePackageOperations(p.operations)}),options:array(p.options,30,'패키지별 옵션').map(o=>{
  const pool=pools.find(p=>p.id===o.poolId);if(!pool)throw new AppError('옵션에 연결할 재고 그룹을 선택해 주세요.');
  const slotIds=array(o.slotIds,24,'옵션 시간대').map(id);unique(slotIds,'옵션 시간대');if(!slotIds.length||slotIds.some(s=>!pool.slots.some(x=>x.id===s)))throw new AppError('재고 그룹에 속하는 시간대를 선택해 주세요.');
  if(!['PAX','UNIT'].includes(o.pricingMode))throw new AppError('요금 계산 기준을 선택해 주세요.');
  const rate=(n:any)=>major(minor(n,currency),currency),childAllowed=!!o.childAllowed,infantAllowed=!!o.infantAllowed;
  const minPax=int(o.minPax,1,100,'최소 인원'),maxPax=int(o.maxPax,1,100,'최대 인원'),minAdults=int(o.minAdults,0,100,'최소 성인');
  const childMinAge=int(o.childMinAge,1,17,'아동 최소 나이'),childMaxAge=int(o.childMaxAge,1,17,'아동 최대 나이');
  if(minPax>maxPax||minAdults>maxPax||childMinAge>childMaxAge)throw new AppError('인원·나이 범위를 확인해 주세요.');
  return {id:id(o.id),name:name(o.name,'옵션'),description:clean(o.description,1000),enabled:!!o.enabled,poolId:pool.id,slotIds,pricingMode:o.pricingMode,adultPrice:rate(o.adultPrice??0),childAllowed,childPrice:childAllowed?rate(o.childPrice??0):null,infantAllowed,infantPrice:infantAllowed?rate(o.infantPrice??0):null,unitPrice:rate(o.unitPrice??0),unitsPerBooking:int(o.unitsPerBooking,1,100,'예약 수량당 재고 차감량'),minAdults,minPax,maxPax,childMinAge,childMaxAge,language:clean(o.language,100),pickup:clean(o.pickup,500),...(o.bookingRules?{bookingRules:normalizeBookingRules(o.bookingRules)}:{}),...(o.bookingRequirements?{bookingRequirements:normalizeBookingRequirements(o.bookingRequirements)}:{})};
 })}));unique(packages.map(p=>p.id),'패키지');const opts=optionEntries({enabled:v.enabled,packages,pools});unique(opts.map(x=>x.option.id),'옵션');if(opts.length>100)throw new AppError('상품당 옵션은 최대 100개입니다.');
 if(v.enabled&&!packages.some(p=>p.options.length))throw new AppError('패키지와 옵션을 하나 이상 등록해 주세요.');
 return {enabled:v.enabled,packages,pools};
}
function choose(m:SellingModel,optionId:string,slotId?:string,admin=false){
 const entry=optionEntries(m).find(x=>x.option.id===optionId&&(admin||x.pkg.enabled&&x.option.enabled));if(!entry)throw new AppError('선택한 패키지 옵션을 찾을 수 없습니다.',404);
 const pool=m.pools.find(x=>x.id===entry.option.poolId);if(!pool)throw new AppError('재고 그룹을 찾을 수 없습니다.',404);
 const slot=slotId?pool.slots.find(s=>s.id===slotId&&entry.option.slotIds.includes(s.id)&&(admin||s.enabled)):undefined;if(slotId&&!slot)throw new AppError('선택한 옵션의 시간대를 확인해 주세요.',404);
 return {...entry,pool,slot};
}
export function peakUsed(rows:any[],start=0,end=1440){const changes=new Map<number,number>();for(const a of rows){if(a.start_minute>=end||a.end_minute<=start)continue;const s=Math.max(start,a.start_minute),e=Math.min(end,a.end_minute);changes.set(s,(changes.get(s)??0)+a.quantity);changes.set(e,(changes.get(e)??0)-a.quantity);}let current=0,max=0;for(const [,delta]of [...changes].sort((a,b)=>a[0]-b[0])){current+=delta;max=Math.max(max,current);}return max;}
async function allocations(productId:string,from:string,to:string,poolId?:string,excludeBookingId=''){return (await db().prepare(`SELECT a.* FROM all_stock_allocations a JOIN bookings b ON b.id=a.booking_id WHERE a.product_id=? AND a.date>=? AND a.date<=? AND ${active} AND a.booking_id<>?${poolId?' AND a.pool_id=?':''}`).bind(productId,from,to,excludeBookingId,...(poolId?[poolId]:[])).all<any>()).results;}
const timeInterval=(pool:StockPool,slot:TimeSlot)=>pool.scope==='DAY'?{start:0,end:1440}:{start:minute(slot.start),end:minute(slot.end,true)};
function windowFor(product:Product,date:string,start:string){try{return bookingWindow(product,date,start)}catch{return null}}
export async function sellingCalendar(productId:string,from:string,to:string,optionId?:string,slotId?:string,poolId?:string,admin=true,excludeBookingId='',context?:{product:Product;revision:number;optionRows:any[];poolRows:any[];used:any[]}){
 const ds=dates(from,to);if(ds.length>62)throw new AppError('조회 기간은 최대 62일입니다.');
 const product=context?.product??await findProduct(productId,admin),model=product.sellingModel??await sellingModel(productId,admin),currency=product.currency??'KRW';
 const selected=optionId?choose(model,optionId,slotId,admin):undefined;
 const pool=poolId?model.pools.find(p=>p.id===poolId):selected?.pool;
 if(poolId&&!pool)throw new AppError('재고 그룹을 찾을 수 없습니다.',404);
 const matches=(r:any)=>r.product_id===productId&&r.date>=from&&r.date<=to;const [optionRows,poolRows,used]=context?[{results:context.optionRows.filter(r=>matches(r)&&(!optionId||r.option_id===optionId))},{results:context.poolRows.filter(r=>matches(r)&&(!pool||r.pool_id===pool.id))},context.used.filter(r=>matches(r)&&(!pool||r.pool_id===pool.id)&&r.booking_id!==excludeBookingId)]:await Promise.all([db().prepare('SELECT * FROM option_calendar WHERE product_id=? AND date>=? AND date<=?'+(optionId?' AND option_id=?':'')).bind(productId,from,to,...(optionId?[optionId]:[])).all<any>(),db().prepare('SELECT * FROM pool_calendar WHERE product_id=? AND date>=? AND date<=?'+(pool?' AND pool_id=?':'')).bind(productId,from,to,...(pool?[pool.id]:[])).all<any>(),allocations(productId,from,to,pool?.id,excludeBookingId)]);
 const poolDays=pool?ds.map(date=>{const row=poolRows.results.find(r=>r.pool_id===pool.id&&r.date===date),peak=peakUsed(used.filter(a=>a.pool_id===pool.id&&a.date===date));return {date,poolId:pool.id,capacity:row?.capacity??0,blackout:!!row?.blackout,note:admin?(row?.note??''):'',used:peak,remaining:Math.max(0,(row?.capacity??0)-peak),configured:!!row};}):[];
 const perOrderAvailable=selected?.pkg.operations?.voucherSource==='PER_ORDER'?await perOrderReady(selected.pkg.operations,productId,selected.option.id):true;
 const supplier=selected?.pkg.operations?.voucherSource==='PRELOADED'?await supplierAvailability(selected.pkg.operations,productId,selected.option.id,excludeBookingId):null;
 const slots=selected?selected.pool.slots.filter(s=>selected.option.slotIds.includes(s.id)&&(!slotId||s.id===slotId)&&(admin||s.enabled)):[];
 const days=selected?ds.flatMap(date=>slots.map(slot=>{
  const {option,pool}=selected,interval=timeInterval(pool,slot),row=optionRows.results.find(r=>r.option_id===option.id&&r.slot_id===slot.id&&r.date===date),pd=poolRows.results.find(r=>r.pool_id===pool.id&&r.date===date);
  const activeRows=used.filter(a=>a.pool_id===pool.id&&a.date===date),peak=peakUsed(activeRows,interval.start,interval.end),optionUsed=activeRows.filter(a=>a.option_id===option.id&&a.slot_id===slot.id).reduce((n,a)=>n+a.quantity,0);
  const poolRemaining=Math.max(0,(pd?.capacity??0)-peak),remaining=Math.max(0,Math.min(poolRemaining,row?.quota===null||!row?poolRemaining:row.quota-optionUsed));
  const window=windowFor({...product,bookingRules:option.bookingRules??product.bookingRules},date,slot.start);
  return {date,slotId:slot.id,slotName:slot.name,start:slot.start,end:slot.end,adultPrice:row?.adult_price===null||row?.adult_price===undefined?option.adultPrice:major(row.adult_price,currency),childPrice:option.childAllowed?(row?.child_price===null||row?.child_price===undefined?option.childPrice:major(row.child_price,currency)):null,infantPrice:option.infantAllowed?(row?.infant_price===null||row?.infant_price===undefined?option.infantPrice:major(row.infant_price,currency)):null,unitPrice:row?.unit_price===null||row?.unit_price===undefined?option.unitPrice:major(row.unit_price,currency),overrides:{adultPrice:row?.adult_price===null||row?.adult_price===undefined?null:major(row.adult_price,currency),childPrice:row?.child_price===null||row?.child_price===undefined?null:major(row.child_price,currency),infantPrice:row?.infant_price===null||row?.infant_price===undefined?null:major(row.infant_price,currency),unitPrice:row?.unit_price===null||row?.unit_price===undefined?null:major(row.unit_price,currency)},quota:row?.quota??null,optionUsed,poolCapacity:pd?.capacity??0,poolUsed:peak,poolRemaining,remaining,configured:!!row,poolConfigured:!!pd,blackout:!!row?.blackout,poolBlackout:!!pd?.blackout,note:admin?(row?.note??''):'',bookingCutoffAt:window?.cutoffAt??null,available:perOrderAvailable&&model.enabled&&!!row&&!!pd&&!row.blackout&&!pd.blackout&&remaining>0&&!!window?.open&&operationDateAvailable(selected.pkg.operations,date,product.timezone??'Asia/Seoul')&&(!supplier||supplierMinimumAvailable(supplier,selected.pkg.operations!,productId,selected.pkg.id,option,date,product.timezone??'Asia/Seoul'))};
 })):[];
 return {product,model,revision:context?.revision??await revision(),currency,option: selected?.option,package:selected?.pkg,pool,days,poolDays};
}
export async function sellingOverview(productId:string,from:string,to:string,optionId?:string,slotId?:string,poolId?:string){return sellingCalendar(productId,from,to,optionId,slotId,poolId,true);}

// Both guards are repeated on every statement in the D1 batch, including the version update.
function poolCapacityGuard(plan:any[],productId:string,poolId:string){return {sql:`AND NOT EXISTS(SELECT 1 FROM json_each(?) j WHERE json_extract(j.value,'$.capacity')<COALESCE((SELECT MAX((SELECT COALESCE(SUM(a.quantity),0) FROM all_stock_allocations a JOIN bookings b ON b.id=a.booking_id WHERE a.product_id=? AND a.pool_id=? AND a.date=json_extract(j.value,'$.date') AND ${active} AND a.start_minute<=pt.start_minute AND a.end_minute>pt.start_minute)) FROM all_stock_allocations pt JOIN bookings bp ON bp.id=pt.booking_id WHERE pt.product_id=? AND pt.pool_id=? AND pt.date=json_extract(j.value,'$.date') AND bp.status IN ('REQUESTED','CONFIRMED')),0))`,args:[JSON.stringify(plan),productId,poolId,productId,poolId]};}
function optionQuotaGuard(plan:any[],productId:string,optionId:string){return {sql:`AND NOT EXISTS(SELECT 1 FROM json_each(?) j WHERE json_extract(j.value,'$.quota') IS NOT NULL AND json_extract(j.value,'$.quota')<(SELECT COALESCE(SUM(a.quantity),0) FROM all_stock_allocations a JOIN bookings b ON b.id=a.booking_id WHERE a.product_id=? AND a.option_id=? AND a.slot_id=json_extract(j.value,'$.slotId') AND a.date=json_extract(j.value,'$.date') AND ${active}))`,args:[JSON.stringify(plan),productId,optionId]};}
export async function editSelling(input:any,actor:string,authorization?:AuthorizationGuard){
 const expected=int(input.revision,0,Number.MAX_SAFE_INTEGER,'편집 버전');if(expected!==await revision())throw new AppError('다른 변경이 먼저 반영되었습니다. 새로고침해 주세요.',409);
 const productId=id(input.productId),p=await findProduct(productId,true),old=await sellingModel(productId,true),currency=p.currency??'KRW';
 if(input.op==='save-model'){
  await assertAddonModelBindings(productId,normalizeModel(input.model,currency));
  await assertTransferProductBindings(productId,p.unit,normalizeModel(input.model,currency));
  await assertServiceAreaProductBindings(productId,p.unit,normalizeModel(input.model,currency));
  const model=normalizeModel(input.model,currency);await assertLinkedPackages(productId,model.packages.map(k=>k.id));const future=await allocations(productId,today(),'9999-12-31');
  if(old.enabled&&!model.enabled){const c:any=await db().prepare('SELECT COUNT(*) n FROM option_calendar WHERE product_id=?').bind(productId).first();if(c.n||future.length)throw new AppError('운영일 또는 예약이 있는 상품은 패키지 판매 방식을 유지해 주세요.',409);}
  for(const pool of old.pools){const next=model.pools.find(x=>x.id===pool.id);if(future.some(a=>a.pool_id===pool.id)&&(!next||pool.scope!==next.scope||pool.unit!==next.unit||pool.countInfants!==next.countInfants))throw new AppError('예약이 있는 재고 그룹의 공유 방식·단위를 바꿀 수 없습니다.',409);
   for(const slot of pool.slots){const ns=next?.slots.find(x=>x.id===slot.id);if(future.some(a=>a.pool_id===pool.id&&a.slot_id===slot.id)&&(!ns||ns.start!==slot.start||ns.end!==slot.end))throw new AppError('예약이 있는 시간대는 삭제하거나 시간을 변경할 수 없습니다. 새 시간대를 추가해 주세요.',409);}
  }
  for(const {option:o}of optionEntries(old)){const n=optionEntries(model).find(x=>x.option.id===o.id)?.option;if(future.some(a=>a.option_id===o.id)&&(!n||n.poolId!==o.poolId||n.pricingMode!==o.pricingMode||n.unitsPerBooking!==o.unitsPerBooking))throw new AppError('예약이 있는 옵션의 재고 그룹·요금 기준을 바꿀 수 없습니다.',409);}
  const activating=model.enabled&&!old.enabled;
  const guard=activating?`AND NOT EXISTS(SELECT 1 FROM bookings b WHERE b.product_id=? AND b.service_date>=? AND ${active} AND json_extract(b.snapshot,'$.selection.optionId') IS NULL)`:'';
  const args=activating?[productId,today()]:[];
  if(activating){const count:any=await db().prepare(`SELECT COUNT(*) n FROM bookings b WHERE b.product_id=? AND b.service_date>=? AND ${active} AND json_extract(b.snapshot,'$.selection.optionId') IS NULL`).bind(productId,today()).first();if(count.n)throw new AppError('예정된 기존 방식 예약이 있습니다. 상품을 새로 복제해 패키지 판매를 설정해 주세요.',409);}
  // A live booking must not sneak between structural validation and commit.
  const structural: any[]=[];
  for(const pool of old.pools){const n=model.pools.find(x=>x.id===pool.id);if(!n||n.scope!==pool.scope||n.unit!==pool.unit||n.countInfants!==pool.countInfants)structural.push({poolId:pool.id});for(const slot of pool.slots){const ns=n?.slots.find(x=>x.id===slot.id);if(!ns||ns.start!==slot.start||ns.end!==slot.end)structural.push({poolId:pool.id,slotId:slot.id});}}
  for(const {option:o}of optionEntries(old)){const n=optionEntries(model).find(x=>x.option.id===o.id)?.option;if(!n||n.poolId!==o.poolId||n.pricingMode!==o.pricingMode||n.unitsPerBooking!==o.unitsPerBooking)structural.push({optionId:o.id});}
  const sg=structural.length?`AND NOT EXISTS(SELECT 1 FROM all_stock_allocations a JOIN bookings b ON b.id=a.booking_id JOIN json_each(?) j WHERE a.product_id=? AND a.date>=? AND ${active} AND ((json_extract(j.value,'$.optionId') IS NOT NULL AND a.option_id=json_extract(j.value,'$.optionId')) OR (json_extract(j.value,'$.poolId') IS NOT NULL AND a.pool_id=json_extract(j.value,'$.poolId') AND (json_extract(j.value,'$.slotId') IS NULL OR a.slot_id=json_extract(j.value,'$.slotId')))))`:'';
  const sargs=structural.length?[JSON.stringify(structural),productId,today()]:[];
  const supply=preloadedModelGuard(productId,model);
  const s=db().prepare(`INSERT INTO selling_models(product_id,document,revision,updated_at) SELECT ?,?,?,? WHERE ${cas} ${guard} ${sg} AND ${supply.sql} ON CONFLICT(product_id) DO UPDATE SET document=excluded.document,revision=excluded.revision,updated_at=excluded.updated_at`).bind(productId,JSON.stringify(model),expected+1,Date.now(),expected,...args,...sargs,...supply.args);
  return {...await commit(expected,actor,input.op,`${p.title} · ${model.packages.length}개 패키지 · ${optionEntries(model).length}개 옵션`,[s],guard+' '+sg+' AND '+supply.sql,[...args,...sargs,...supply.args],authorization),model};
 }
 if(!old.enabled)throw new AppError('패키지 판매 설정을 먼저 저장해 주세요.');
 if(input.op==='pool-preview'||input.op==='pool-apply'){
  const pool=old.pools.find(x=>x.id===input.poolId);if(!pool)throw new AppError('재고 그룹을 선택해 주세요.');const ds=dates(input.from,input.to,input.weekdays),patch=input.patch??{};if(!ds.length)throw new AppError('적용할 날짜가 없습니다.');
  if(!['capacity','blackout','note'].some(k=>Object.hasOwn(patch,k)))throw new AppError('변경할 항목을 선택해 주세요.');
  const rows=(await db().prepare('SELECT * FROM pool_calendar WHERE product_id=? AND pool_id=? AND date>=? AND date<=?').bind(productId,pool.id,ds[0],ds.at(-1)).all<any>()).results,used=await allocations(productId,ds[0],ds.at(-1)!,pool.id);
  const plan=ds.map(date=>{const row=rows.find(r=>r.date===date),peak=peakUsed(used.filter(a=>a.date===date));const capacity=Object.hasOwn(patch,'capacity')?int(patch.capacity,0,100000,'공유 재고'):row?.capacity??0;if(capacity<peak)throw new AppError(`${date}: 이미 점유한 최대 ${peak}${pool.unitLabel}보다 적게 설정할 수 없습니다.`,409);return {date,capacity,blackout:Object.hasOwn(patch,'blackout')?Number(!!patch.blackout):row?.blackout??0,note:Object.hasOwn(patch,'note')?clean(patch.note,300):row?.note??'',used:peak,oldCapacity:row?.capacity??0};});
  if(input.op==='pool-preview')return {preview:plan,revision:expected,pool};const g=poolCapacityGuard(plan,productId,pool.id),json=JSON.stringify(plan);
  const s=db().prepare(`INSERT INTO pool_calendar(product_id,pool_id,date,capacity,blackout,note,revision) SELECT ?,?,json_extract(j.value,'$.date'),json_extract(j.value,'$.capacity'),json_extract(j.value,'$.blackout'),json_extract(j.value,'$.note'),? FROM json_each(?) j WHERE ${cas} ${g.sql} ON CONFLICT(product_id,pool_id,date) DO UPDATE SET capacity=excluded.capacity,blackout=excluded.blackout,note=excluded.note,revision=excluded.revision`).bind(productId,pool.id,expected+1,json,expected,...g.args);
  return {...await commit(expected,actor,input.op,`${p.title} · ${pool.name} · ${ds.length}일`,[s],g.sql,g.args,authorization),affected:plan.length};
 }
 if(input.op==='option-preview'||input.op==='option-apply'){
  const {option,pool}=choose(old,id(input.optionId),undefined,true),ds=dates(input.from,input.to,input.weekdays),slotIds=array(input.slotIds,24,'선택 시간대').map(id),patch=input.patch??{};unique(slotIds,'선택 시간대');if(!ds.length||!slotIds.length||slotIds.some(s=>!option.slotIds.includes(s)))throw new AppError('날짜·시간대를 확인해 주세요.');
  if(ds.length*slotIds.length>2000)throw new AppError('한 번에 적용할 날짜·시간대 조합은 최대 2,000개입니다.');
  if(!['adultPrice','childPrice','infantPrice','unitPrice','quota','blackout','note'].some(k=>Object.hasOwn(patch,k)))throw new AppError('변경할 항목을 선택해 주세요.');
  const rows=(await db().prepare('SELECT * FROM option_calendar WHERE product_id=? AND option_id=? AND date>=? AND date<=?').bind(productId,option.id,ds[0],ds.at(-1)).all<any>()).results,used=await allocations(productId,ds[0],ds.at(-1)!,pool.id);
  const plan=ds.flatMap(date=>slotIds.map(slotId=>{const row=rows.find(r=>r.date===date&&r.slot_id===slotId),optionUsed=used.filter(a=>a.date===date&&a.option_id===option.id&&a.slot_id===slotId).reduce((n,a)=>n+a.quantity,0);const quota=Object.hasOwn(patch,'quota')?(patch.quota===null?null:int(patch.quota,0,100000,'옵션 판매 한도')):row?.quota??null;if(quota!==null&&quota<optionUsed)throw new AppError(`${date}: 옵션 판매 한도를 이미 접수된 ${optionUsed}${pool.unitLabel}보다 작게 설정할 수 없습니다.`,409);
   const rate=(key:string,column:string)=>Object.hasOwn(patch,key)?patch[key]===null?null:minor(patch[key],currency):row?.[column]??null;
   return {date,slotId,adultPrice:rate('adultPrice','adult_price'),childPrice:rate('childPrice','child_price'),infantPrice:rate('infantPrice','infant_price'),unitPrice:rate('unitPrice','unit_price'),quota,blackout:Object.hasOwn(patch,'blackout')?Number(!!patch.blackout):row?.blackout??0,note:Object.hasOwn(patch,'note')?clean(patch.note,300):row?.note??'',used:optionUsed};}));
  if(input.op==='option-preview')return {preview:plan.map(x=>({...x,...Object.fromEntries(['adultPrice','childPrice','infantPrice','unitPrice'].map(k=>[k,(x as any)[k]===null?null:major((x as any)[k],currency)]))})),revision:expected,option,pool};
  const g=optionQuotaGuard(plan,productId,option.id),json=JSON.stringify(plan);
  const s=db().prepare(`INSERT INTO option_calendar(product_id,option_id,date,slot_id,adult_price,child_price,infant_price,unit_price,quota,blackout,note,revision) SELECT ?,?,json_extract(j.value,'$.date'),json_extract(j.value,'$.slotId'),json_extract(j.value,'$.adultPrice'),json_extract(j.value,'$.childPrice'),json_extract(j.value,'$.infantPrice'),json_extract(j.value,'$.unitPrice'),json_extract(j.value,'$.quota'),json_extract(j.value,'$.blackout'),json_extract(j.value,'$.note'),? FROM json_each(?) j WHERE ${cas} ${g.sql} ON CONFLICT(product_id,option_id,date,slot_id) DO UPDATE SET adult_price=excluded.adult_price,child_price=excluded.child_price,infant_price=excluded.infant_price,unit_price=excluded.unit_price,quota=excluded.quota,blackout=excluded.blackout,note=excluded.note,revision=excluded.revision`).bind(productId,option.id,expected+1,json,expected,...g.args);
  return {...await commit(expected,actor,input.op,`${p.title} · ${option.name} · ${plan.length}개 일자·시간대`,[s],g.sql,g.args,authorization),affected:plan.length};
 }
 throw new AppError('지원하지 않는 패키지 관리 작업입니다.');
}

export async function quoteSelling(input:any,product:Product,rev:number,excludeBookingId='',context?:BatchPricingContext,agency?:AgencyPriceContext){
 const m=product.sellingModel!;if(!m.enabled)throw new AppError('패키지 판매가 중지되었습니다.',409);
 const {pkg,option,pool,slot}=choose(m,id(input.optionId),id(input.slotId));if(input.packageId!==pkg.id)throw new AppError('패키지와 옵션의 소속이 일치하지 않습니다.');
 const date=dateValue(input.serviceDate),window=assertBookingWindow({...product,bookingRules:option.bookingRules??product.bookingRules},date,slot!.start);
 const adults=int(input.adults,0,100,'성인 수'),children=int(input.children??0,0,100,'아동 수'),infants=int(input.infants??0,0,100,'유아 수'),travelers=adults+children+infants;
 if(adults<option.minAdults||travelers<option.minPax||travelers>option.maxPax||adults+children===0)throw new AppError(`성인 최소 ${option.minAdults}명, 총 ${option.minPax}~${option.maxPax}명 조건을 확인해 주세요.`);
 if(children&&!option.childAllowed||infants&&!option.infantAllowed)throw new AppError('이 옵션에서 선택할 수 없는 인원 구분입니다.');
 const quantity=option.pricingMode==='UNIT'?int(input.quantity,1,100,'예약 수량'):travelers;
 const stockQuantity=pool.unit==='PERSON'?adults+children+(pool.countInfants?infants:0):(option.pricingMode==='UNIT'?quantity:1)*option.unitsPerBooking;
 const result=await sellingCalendar(product.id,date,date,option.id,slot!.id,undefined,false,excludeBookingId,context?{...context,product}:undefined),day=result.days[0];
 if(!day?.available||day.remaining<stockQuantity)throw new AppError(day?.blackout||day?.poolBlackout?'선택한 날짜·시간대는 Black-out 상태입니다.':'선택한 시간대의 요금·재고가 미설정되었거나 잔여 수량이 부족합니다.',409);
 const currency=product.currency??'KRW';
 const lines=option.pricingMode==='PAX'?[{type:'ADULT',label:'성인',count:adults,unitPrice:day.adultPrice},{type:'CHILD',label:'아동',count:children,unitPrice:day.childPrice},{type:'INFANT',label:'유아',count:infants,unitPrice:day.infantPrice}].filter(x=>x.count>0):[{type:'UNIT',label:'예약 수량',count:quantity,unitPrice:day.unitPrice}];
 const breakdown=lines.map(x=>({...x,total:major(minor(x.unitPrice,currency)*x.count,currency)})),grossMinor=lines.reduce((sum,x)=>sum+minor(x.unitPrice,currency)*x.count,0),priced=await applyPricing(product,date,grossMinor,rev,undefined,breakdown,context,agency?{context:agency,quantity,packageId:pkg.id,optionId:option.id,slotId:slot!.id}:undefined);
 const interval=timeInterval(pool,slot!);
 const {sellingModel:config,...productSnapshot}=product;
 const operations=freezeOperations(pkg.operations,{serviceDate:date,timezone:window.timezone,travelers,selection:{adults,children,infants}});
 const snapshot={...(operations?{operations}:{}),product:productSnapshot,classification:selectedClassification(product,pkg.id),serviceDate:date,quantity,travelers,luggage:0,timezone:window.timezone,bookingCutoffAt:window.cutoffAt,bookingRules:window.bookingRules,bookingRequirements:effectiveBookingRequirements(product,option),commerceRevision:rev,...priced,selection:{packageId:pkg.id,packageName:pkg.name,optionId:option.id,optionName:option.name,slotId:slot!.id,slotName:slot!.name,start:slot!.start,end:slot!.end,adults,children,infants,quantity,pricingMode:option.pricingMode,language:option.language,pickup:option.pickup,...packageServiceDetailsField(pkg.serviceDetails),...packagePickupField(pkg.pickupSettings),childMinAge:option.childMinAge,childMaxAge:option.childMaxAge},stock:{poolId:pool.id,poolName:pool.name,scope:pool.scope,unit:pool.unit,unitLabel:pool.unitLabel,quantity:stockQuantity,startMinute:interval.start,endMinute:interval.end,optionId:option.id,slotId:slot!.id},availability:{remaining:day.remaining,unit:pool.unit,unitLabel:pool.unitLabel}};
 await assertSupplierSelection(snapshot,excludeBookingId);return snapshot;
}

// Guard evaluated by SQLite in the same transaction as booking + allocation insertion.
export function sellingBookingGuard(snapshot:any,excludeBookingId=''){
 const s=snapshot.stock,sel=snapshot.selection,date=snapshot.serviceDate,pid=snapshot.product.id;assertBookingWindow({...snapshot.product,bookingRules:snapshot.bookingRules??snapshot.product.bookingRules},date,sel.start);
 const sql=`EXISTS(SELECT 1 FROM pool_calendar pc WHERE pc.product_id=? AND pc.pool_id=? AND pc.date=? AND pc.blackout=0 AND pc.capacity>=?+COALESCE((SELECT MAX((SELECT COALESCE(SUM(a.quantity),0) FROM all_stock_allocations a JOIN bookings b ON b.id=a.booking_id WHERE a.product_id=? AND a.pool_id=? AND a.date=? AND ${active} AND b.id<>? AND a.start_minute<=points.t AND a.end_minute>points.t)) FROM (SELECT ? AS t UNION SELECT aa.start_minute FROM all_stock_allocations aa JOIN bookings bb ON bb.id=aa.booking_id WHERE aa.product_id=? AND aa.pool_id=? AND aa.date=? AND bb.status IN ('REQUESTED','CONFIRMED') AND bb.id<>? AND aa.start_minute>? AND aa.start_minute<?) points),0)) AND EXISTS(SELECT 1 FROM option_calendar oc WHERE oc.product_id=? AND oc.option_id=? AND oc.slot_id=? AND oc.date=? AND oc.blackout=0 AND (oc.quota IS NULL OR oc.quota>=?+(SELECT COALESCE(SUM(a.quantity),0) FROM all_stock_allocations a JOIN bookings b ON b.id=a.booking_id WHERE a.product_id=? AND a.option_id=? AND a.slot_id=? AND a.date=? AND ${active} AND b.id<>?)))`;
 const source=perOrderSelectionGuard(snapshot);return {sql:'('+sql+') AND ('+source.sql+')',args:[pid,s.poolId,date,s.quantity,pid,s.poolId,date,excludeBookingId,s.startMinute,pid,s.poolId,date,excludeBookingId,s.startMinute,s.endMinute,pid,sel.optionId,sel.slotId,date,s.quantity,pid,sel.optionId,sel.slotId,date,excludeBookingId,...source.args]};
}
export function allocationStatement(bookingId:string,snapshot:any){const s=snapshot.stock;return db().prepare('INSERT INTO stock_allocations(booking_id,product_id,pool_id,option_id,slot_id,date,start_minute,end_minute,quantity) SELECT ?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM bookings WHERE id=?) ON CONFLICT DO NOTHING').bind(bookingId,snapshot.product.id,s.poolId,s.optionId,s.slotId,snapshot.serviceDate,s.startMinute,s.endMinute,s.quantity,bookingId);}
