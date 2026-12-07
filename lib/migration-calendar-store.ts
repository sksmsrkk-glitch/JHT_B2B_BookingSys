import {fareCalendarAppendChecks} from './migration-fare-calendar-guards';
import {migrationRollbackHistoryGuard} from './migration-rollback-history';
import {optionBookingQuantitySql} from './fare-stock';
import {env} from 'cloudflare:workers';
import {AppError} from './booking-logic';
import {readCalendarFiles,buildCalendarAppendPlan,calendarTables,type CalendarContext} from './migration-calendar';
import type {MigrationFile} from './migration-csv';
import type {MigrationPlan} from './migration-plan';
type Guard={sql:string;args:any[]};
type Check=Guard&{message:string};
export function calendarAppendDetails(plan:MigrationPlan){
 if(!plan.calendarAppend)return [];
 const targets=new Map(plan.calendarAppend.targets.map(t=>[t.id,t])),references=new Map(plan.calendarAppend.references.map(r=>[JSON.stringify([r.entity,r.targetId]),r.externalKey])),capacities=new Map((plan.addonPoolDays??[]).map(r=>[JSON.stringify([r.productId,r.addonId,r.date]),r.capacity])),bindings=plan.calendarAppend.fareBindings??[];
 return calendarTables.filter(d=>d.table!=='addon_pool_calendar').flatMap(d=>(plan[d.rows]??[]).map(r=>{
  const binding=d.table==='fare_calendar'?bindings.find(b=>b.productId===r.productId&&b.optionId===r.optionId&&b.fareId===r.fareId&&b.slotId===r.slotId):undefined;
  return {...r,entity:d.table,externalId:targets.get(r.productId)?.externalId,currency:targets.get(r.productId)?.currency,childExternalId:binding?.optionExternalId??references.get(JSON.stringify([d.table==='option_calendar'?'option':d.table==='addon_calendar'?'addon':'pool',r.optionId||r.addonId||r.poolId]))??'',slotExternalId:binding?.slotExternalId??references.get(JSON.stringify(['slot',r.slotId]))??'',...(d.table==='addon_calendar'?{capacity:capacities.get(JSON.stringify([r.productId,r.addonId,r.date]))??null}:{}),...(binding?{fareExternalId:binding.fareExternalId,fareName:binding.name,fareKind:binding.kind,physicalPoolId:binding.poolId,physicalSlotId:binding.poolSlotId}:{} )};
 }));
}

const db=()=>env.DB!;
const j=(key:string,alias='j')=>`json_extract(${alias}.value,'$.${key}')`;
const active="b.status IN ('REQUESTED','CONFIRMED')";
const combine=(checks:Guard[]):Guard=>({sql:checks.map(c=>'('+c.sql+')').join(' AND ')||'1=1',args:checks.flatMap(c=>c.args)});
export async function calendarAppendPlan(files:MigrationFile[]){
 const parsed=readCalendarFiles(files),wanted=[...new Set(parsed.rows.map(r=>r.v.productExternalId))];
 const targets=await db().prepare("SELECT p.id,p.document,p.revision AS productRevision,s.document AS model,s.revision AS modelRevision,a.document AS addons,a.revision AS addonRevision,r.external_key AS externalId FROM migration_references r JOIN products p ON p.id=r.target_id LEFT JOIN selling_models s ON s.product_id=p.id LEFT JOIN product_addon_models a ON a.product_id=p.id WHERE r.source='BOOKINGMETA' AND r.entity='product' AND r.external_key IN(SELECT value FROM json_each(?))").bind(JSON.stringify(wanted)).all<any>();
 const contexts:CalendarContext[]=targets.results.flatMap(t=>{const p=JSON.parse(t.document);if(p.source?.system!=='BOOKINGMETA'||p.source?.externalId!==t.externalId)return [];return [{id:t.id,externalId:t.externalId,title:p.title,currency:p.currency??'KRW',status:p.status??'PUBLISHED',productRevision:t.productRevision,modelRevision:t.modelRevision,addonRevision:t.addonRevision,model:t.model?JSON.parse(t.model):null,addons:t.addons?JSON.parse(t.addons):null}];});
 const refs=[...new Map(parsed.rows.flatMap(r=>{const v=r.v,p=v.productExternalId,child=r.entity==='pool_calendar'?['pool',v.poolExternalId]:['option_calendar','fare_calendar'].includes(r.entity)?['option',v.optionExternalId]:r.entity==='addon_calendar'?['addon',v.addonExternalId]:null;return [{entity:'product',key:p},...(child?[{entity:child[0],key:p+'/'+child[1]}]:[]),...(['option_calendar','fare_calendar'].includes(r.entity)?[{entity:'slot',key:p+'/'+v.slotExternalId}]:[]),...(r.entity==='fare_calendar'?[{entity:'fare',key:JSON.stringify([p,v.optionExternalId,v.fareExternalId])}]:[])];}).map(r=>[JSON.stringify(r),r])).values()];
 const references=await db().prepare("SELECT r.entity,r.external_key AS externalKey,r.target_id AS targetId FROM json_each(?) w JOIN migration_references r ON r.source='BOOKINGMETA' AND r.entity=json_extract(w.value,'$.entity') AND r.external_key=json_extract(w.value,'$.key')").bind(JSON.stringify(refs)).all<any>();
 const plan=buildCalendarAppendPlan(parsed,contexts,references.results);
 if(!plan.errors.length){const checks=calendarAppendChecks(plan);const results=await db().batch(checks.map(c=>db().prepare('SELECT ('+c.sql+') AS valid').bind(...c.args)));for(let i=0;i<checks.length;i++)if(!(results[i].results[0] as any)?.valid)plan.errors.push({file:'calendar',record:0,message:checks[i].message});}
 return plan;
}
export function calendarAppendChecks(plan:MigrationPlan,rollbackRevision?:number):Check[]{
 const meta=plan.calendarAppend;if(!meta)throw new AppError('운영일 추가 계획이 없습니다.',409);const rollback=rollbackRevision!==undefined,checks:Check[]=[...fareCalendarAppendChecks(plan,rollback)];
 checks.push({message:'기존 상품·옵션 구조 또는 원본 ID가 변경되었습니다. 다시 검증해 주세요.',sql:`NOT EXISTS(SELECT 1 FROM json_each(?) j WHERE NOT EXISTS(SELECT 1 FROM products p LEFT JOIN selling_models s ON s.product_id=p.id LEFT JOIN product_addon_models a ON a.product_id=p.id WHERE p.id=${j('id')} AND p.revision=${j('productRevision')} AND s.revision IS ${j('modelRevision')} AND a.revision IS ${j('addonRevision')} AND json_extract(p.document,'$.source.system')='BOOKINGMETA' AND json_extract(p.document,'$.source.externalId')=${j('externalId')}))`,args:[JSON.stringify(meta.targets)]});
 checks.push({message:'먼저 이전한 원본 ID 연결이 변경되었습니다.',sql:`NOT EXISTS(SELECT 1 FROM json_each(?) j WHERE NOT EXISTS(SELECT 1 FROM migration_references r WHERE r.source='BOOKINGMETA' AND r.entity=${j('entity')} AND r.external_key=${j('externalKey')} AND r.target_id=${j('targetId')}))`,args:[JSON.stringify(meta.references)]});
 if(!rollback&&plan.optionDays.length)checks.push({message:'Passenger fare options cannot use legacy calendar prices. Revalidate with a supported fare calendar plan.',sql:`NOT EXISTS(SELECT 1 FROM json_each(?) j JOIN selling_models sm ON sm.product_id=${j('productId')},json_each(sm.document,'$.packages') pkg,json_each(pkg.value,'$.options') opt WHERE json_extract(opt.value,'$.id')=${j('optionId')} AND json_type(opt.value,'$.fareCategories')='array' AND (${j('adultPrice')} IS NOT NULL OR ${j('childPrice')} IS NOT NULL OR ${j('infantPrice')} IS NOT NULL OR ${j('unitPrice')} IS NOT NULL))`,args:[JSON.stringify(plan.optionDays)]});
 for(const d of calendarTables){const rows=plan[d.rows]??[];if(!rows.length)continue;const match=Object.entries(d.keys).map(([col,key])=>'c.'+col+'='+j(key)).join(' AND '),same=Object.entries(d.fields).map(([col,key])=>'c.'+col+' IS '+j(key)).join(' AND ');
  checks.push({message:rollback?'추가한 운영일이 수정되거나 삭제되어 되돌릴 수 없습니다: '+d.table:'이미 등록된 운영일은 덮어쓰지 않습니다: '+d.table,sql:rollback?`NOT EXISTS(SELECT 1 FROM json_each(?) j WHERE NOT EXISTS(SELECT 1 FROM ${d.table} c WHERE ${match} AND c.revision=? AND ${same}))`:`NOT EXISTS(SELECT 1 FROM json_each(?) j JOIN ${d.table} c ON ${match})`,args:rollback?[JSON.stringify(rows),rollbackRevision]:[JSON.stringify(rows)]});
 }
 if(rollback){
  const checksForRows:[any[],string][]=[
   [plan.productDays,`EXISTS(SELECT 1 FROM bookings b WHERE b.product_id=${j('productId')} AND b.service_date=${j('date')} AND ${active})`],
   [plan.poolDays,`EXISTS(SELECT 1 FROM all_stock_allocations a JOIN bookings b ON b.id=a.booking_id WHERE a.product_id=${j('productId')} AND a.pool_id=${j('poolId')} AND a.date=${j('date')} AND ${active})`],
   [plan.optionDays,`EXISTS(SELECT 1 FROM all_stock_allocations a JOIN bookings b ON b.id=a.booking_id WHERE a.product_id=${j('productId')} AND a.option_id=${j('optionId')} AND a.slot_id=${j('slotId')} AND a.date=${j('date')} AND ${active})`],
   [plan.addonDays??[],`EXISTS(SELECT 1 FROM bookings b WHERE b.product_id=${j('productId')} AND b.service_date=${j('date')} AND ${active} AND (EXISTS(SELECT 1 FROM json_each(b.snapshot,'$.addOns') a WHERE json_extract(a.value,'$.id')=${j('addonId')}) OR EXISTS(SELECT 1 FROM addon_allocations a WHERE a.booking_id=b.id AND a.addon_id=${j('addonId')})))`]
  ];
  for(const [rows,used]of checksForRows)if(rows.length)checks.push({message:'이번 배치의 운영일을 점유한 활성 예약이 있어 되돌릴 수 없습니다.',sql:`NOT EXISTS(SELECT 1 FROM json_each(?) j WHERE ${used})`,args:[JSON.stringify(rows)]});
  return checks;
 }
 const poolDays=JSON.stringify(plan.poolDays);
 for(const rows of [plan.optionDays,(plan.addonDays??[]).filter(r=>r.poolId)])if(rows.length)checks.push({message:'옵션 운영일에 필요한 공유 재고 운영일이 없습니다. 기존 운영일 또는 같은 배치의 pool_calendar를 연결해 주세요.',sql:`NOT EXISTS(SELECT 1 FROM json_each(?) j WHERE NOT EXISTS(SELECT 1 FROM pool_calendar c WHERE c.product_id=${j('productId')} AND c.pool_id=${j('poolId')} AND c.date=${j('date')}) AND NOT EXISTS(SELECT 1 FROM json_each(?) p WHERE ${j('productId','p')}=${j('productId')} AND ${j('poolId','p')}=${j('poolId')} AND ${j('date','p')}=${j('date')}))`,args:[JSON.stringify(rows),poolDays]});
 if(plan.productDays.length)checks.push({message:'일반 상품 재고가 이미 점유한 예약 수량보다 적습니다.',sql:`NOT EXISTS(SELECT 1 FROM json_each(?) j WHERE ${j('capacity')}<(SELECT COALESCE(SUM(CAST(json_extract(b.snapshot,'$.quantity') AS INTEGER)),0) FROM bookings b WHERE b.product_id=${j('productId')} AND b.service_date=${j('date')} AND ${active}))`,args:[JSON.stringify(plan.productDays)]});
 if(plan.poolDays.length)checks.push({message:'공유 재고가 기본·추가 옵션의 실제 시간대 최대 점유량보다 적습니다.',sql:`NOT EXISTS(SELECT 1 FROM json_each(?) j WHERE ${j('capacity')}<>-1 AND ${j('capacity')}<COALESCE((SELECT MAX((SELECT COALESCE(SUM(a.quantity),0) FROM all_stock_allocations a JOIN bookings b ON b.id=a.booking_id WHERE a.product_id=${j('productId')} AND a.pool_id=${j('poolId')} AND a.date=${j('date')} AND ${active} AND a.start_minute<=pt.start_minute AND a.end_minute>pt.start_minute)) FROM all_stock_allocations pt JOIN bookings bp ON bp.id=pt.booking_id WHERE pt.product_id=${j('productId')} AND pt.pool_id=${j('poolId')} AND pt.date=${j('date')} AND bp.status IN ('REQUESTED','CONFIRMED')),0))`,args:[JSON.stringify(plan.poolDays)]});
 if(plan.optionDays.length)checks.push({message:'옵션 한도가 이미 점유한 동일 옵션·시간대 수량보다 적습니다.',sql:`NOT EXISTS(SELECT 1 FROM json_each(?) j WHERE ${j('quota')} IS NOT NULL AND ${j('quota')}<(SELECT COALESCE(SUM(${optionBookingQuantitySql}),0) FROM bookings b WHERE b.product_id=${j('productId')} AND b.service_date=${j('date')} AND ${active} AND ((json_type(b.snapshot,'$.selection.fares')='array' AND json_extract(b.snapshot,'$.selection.optionId')=${j('optionId')} AND json_extract(b.snapshot,'$.selection.slotId')=${j('slotId')}) OR (COALESCE(json_type(b.snapshot,'$.selection.fares'),'')<>'array' AND EXISTS(SELECT 1 FROM stock_allocations sa WHERE sa.booking_id=b.id AND sa.product_id=${j('productId')} AND sa.option_id=${j('optionId')} AND sa.slot_id=${j('slotId')} AND sa.date=${j('date')})))))`,args:[JSON.stringify(plan.optionDays)]});
 if(plan.addonPoolDays?.length)checks.push({message:'추가 옵션 일별 재고가 이미 점유한 수량보다 적습니다.',sql:`NOT EXISTS(SELECT 1 FROM json_each(?) j WHERE ${j('capacity')}<(SELECT COALESCE(SUM(a.quantity),0) FROM addon_allocations a JOIN bookings b ON b.id=a.booking_id WHERE a.product_id=${j('productId')} AND a.addon_id=${j('addonId')} AND a.date=${j('date')} AND a.kind='DAILY' AND ${active}))`,args:[JSON.stringify(plan.addonPoolDays)]});
 return checks;
}
export async function mutateCalendarAppend(plan:MigrationPlan,job:any,actor:string,authorization:Guard,rollbackReason?:string){
 const rollback=rollbackReason!==undefined,expected=rollback?Number((await db().prepare("SELECT revision FROM commerce_state WHERE id='global'").first<any>())?.revision??0):job.expected_revision,now=Date.now(),checks=combine([authorization,...calendarAppendChecks(plan,rollback?job.applied_revision:undefined),...(rollback?[migrationRollbackHistoryGuard(job.applied_revision,expected)]:[])]),status=rollback?'APPLIED':'STAGED';
 const guard=`(SELECT revision FROM commerce_state WHERE id='global')=? AND status=? AND (${checks.sql})`,stamp=rollback?'rolled_back_at':'applied_at';
 const claim=db().prepare(`UPDATE migration_jobs SET status='APPLYING',${stamp}=? WHERE id=? AND ${guard}`).bind(now,job.id,expected,status,...checks.args);
 const after="(SELECT revision FROM commerce_state WHERE id='global')=? AND EXISTS(SELECT 1 FROM migration_jobs WHERE id=? AND status='APPLYING' AND "+stamp+'=?)',args=[expected,job.id,now],statements=[claim];
 for(const d of calendarTables){const rows=plan[d.rows]??[];if(!rows.length)continue;
  if(rollback){const indexedMatch=Object.entries(d.keys).map(([col,key])=>'c.'+col+'='+j(key)).join(' AND ');statements.push(db().prepare(`DELETE FROM ${d.table} WHERE rowid IN(SELECT c.rowid FROM json_each(?) j JOIN ${d.table} c ON ${indexedMatch}) AND ${after}`).bind(JSON.stringify(rows),...args));}
  else{const fields={...d.keys,...d.fields},columns=Object.keys(fields),values=Object.values(fields).map(key=>j(key));statements.push(db().prepare(`INSERT INTO ${d.table}(${columns.join(',')},revision) SELECT ${values.join(',')},? FROM json_each(?) j WHERE ${after}`).bind(expected+1,JSON.stringify(rows),...args));}
 }
 statements.push(db().prepare(`INSERT INTO commerce_audit(id,actor,operation,summary,created_at) SELECT ?,?,?,?,? WHERE ${after}`).bind(crypto.randomUUID(),actor,rollback?'migration-calendar-rollback':'migration-calendar-append',JSON.stringify({jobId:job.id,planHash:job.plan_hash,counts:plan.counts,reason:rollbackReason??'Reviewed CSV calendar append'}),now,...args));
 statements.push(db().prepare(`UPDATE commerce_state SET revision=revision+1 WHERE id='global' AND ${after}`).bind(...args));
 statements.push(db().prepare(`UPDATE migration_jobs SET status=?,applied_revision=? WHERE id=? AND status='APPLYING' AND ${stamp}=? AND (SELECT revision FROM commerce_state WHERE id='global')=?`).bind(rollback?'ROLLED_BACK':'APPLIED',rollback?job.applied_revision:expected+1,job.id,now,expected+1));
 const result=await db().batch(statements);if(result.at(-1)?.meta.changes!==1)throw new AppError('운영일·원본 연결·권한·판매 버전 또는 예약 점유가 변경되었습니다. 배치를 다시 검토해 주세요.',409);
}
