import {env} from 'cloudflare:workers';
import {AppError} from './booking-logic';
import {activePartnerGuard,type PortalUser} from './partners';
import {productTimezone} from './product-rules';
import {quoteLogChannel,quoteLogSelection,projectQuoteLogResult,quoteLogOutcome,type QuoteLogKind,type QuoteTrace} from './quote-log-core';

const db=()=>env.DB!;
const reference=(v:any)=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(v)?v:'';
export async function beginQuoteTrace(input:any,kind:QuoteLogKind,user:PortalUser,partner:any):Promise<QuoteTrace|undefined>{
 const selections:any[]=kind==='SINGLE'?[input]:Array.isArray(input?.lines)?input.lines.slice(0,20).map((x:any)=>x?.selection):[],ids=[...new Set(selections.map(v=>reference(v?.productId)).filter(Boolean))];if(!ids.length)return;
 const createdAt=Date.now(),wanted=JSON.stringify(ids);
 const [products,mappings,bindings]=await Promise.all([
  db().prepare("SELECT p.id,json_extract(p.document,'$.unit') AS unit,json_extract(p.document,'$.timezone') AS timezone,s.document AS model FROM products p LEFT JOIN selling_models s ON s.product_id=p.id WHERE p.id IN(SELECT value FROM json_each(?))").bind(wanted).all<any>(),
  db().prepare('SELECT * FROM quote_log_mappings WHERE product_id IN(SELECT value FROM json_each(?))').bind(wanted).all<any>(),
  db().prepare("SELECT json_extract(j.value,'$.productId') AS productId,json_extract(j.value,'$.optionId') AS optionId FROM transfer_rule_state s,json_each(s.document,'$.bindings') j WHERE s.id='global' AND json_extract(j.value,'$.productId') IN(SELECT value FROM json_each(?))").bind(wanted).all<any>()
 ]);
 const byId=new Map(products.results.map(p=>[p.id,p])),items:any[]=[];let invalidReferences=0;
 for(const [index,inputSelection]of selections.entries()){
  const v=inputSelection&&typeof inputSelection==='object'?inputSelection:{},p=byId.get(reference(v.productId));if(!p)continue;let model:any;try{model=p.model?JSON.parse(p.model):null;}catch{model=null;}
  const option=model?.enabled?model.packages?.flatMap((p:any)=>p.options??[]).find((o:any)=>o.id===reference(v.optionId)):undefined,pool=model?.pools?.find((g:any)=>g.id===option?.poolId),slot=pool?.slots?.find((s:any)=>s.id===reference(v.slotId)&&option?.slotIds?.includes(s.id)),optionId=option?.id??'',slotId=slot?.id??'';
  const mapping=mappings.results.find(m=>m.product_id===p.id&&m.option_id===optionId),bound=bindings.results.some(b=>b.productId===p.id&&b.optionId===optionId),configured=!!mapping&&(mapping.airport_code||mapping.service_type)&&(optionId?option.pricingMode==='UNIT':!model?.enabled&&p.unit==='VEHICLE');
  if(p.unit!=='VEHICLE'&&!bound&&!configured&&(v.transfer===null||v.transfer===undefined))continue;
  if(v.optionId&&!optionId||v.slotId&&!slotId)invalidReferences++;
  let timezone='';try{timezone=productTimezone(p.timezone);}catch{}
  items.push(quoteLogSelection(v,{productId:p.id,optionId,slotId,slotTime:slot?.start??'',timezone},index+1,configured?{productId:p.id,optionId,airportCode:mapping.airport_code,serviceType:mapping.service_type,revision:mapping.revision}:undefined));
 }
 if(!items.length)return;
 const trace:QuoteTrace={id:crypto.randomUUID(),quoteId:crypto.randomUUID(),kind,subject:user.userId,agencyId:partner.kind==='MEMBER'?partner.agency.id:null,persisting:false,failedPosition:kind==='SINGLE'?1:0,createdAt},guard=activePartnerGuard(partner,user.userId),summary={requestedLines:kind==='SINGLE'?1:Array.isArray(input?.lines)?Math.min(input.lines.length,1000000):0,trackedLines:items.length,couponRequested:!!input?.couponCode,invalidReferences};
 const statements=[db().prepare("INSERT INTO quote_logs(id,quote_id,kind,channel,actor_subject,agency_id,status,http_status,failure_code,request_summary,result_summary,created_at,updated_at,finished_at,deadline_at,revision) SELECT ?,?,?,?,?,?,'STARTED',0,'',?,NULL,?,?,0,?,1 WHERE "+guard.sql).bind(trace.id,trace.quoteId,kind,quoteLogChannel,trace.subject,trace.agencyId,JSON.stringify(summary),createdAt,createdAt,createdAt+120000,...guard.args),db().prepare("INSERT INTO quote_log_items(trace_id,position,product_id,option_id,slot_id,airport_code,service_type,service_date,service_time,timezone,mapping_revision,selection) SELECT ?,json_extract(value,'$.position'),json_extract(value,'$.productId'),json_extract(value,'$.optionId'),json_extract(value,'$.slotId'),json_extract(value,'$.airportCode'),json_extract(value,'$.serviceType'),json_extract(value,'$.serviceDate'),json_extract(value,'$.serviceTime'),json_extract(value,'$.timezone'),json_extract(value,'$.mappingRevision'),value FROM json_each(?) WHERE EXISTS(SELECT 1 FROM quote_logs WHERE id=?)").bind(trace.id,JSON.stringify(items),trace.id)];
 const results=await db().batch(statements);if(results[0].meta.changes!==1)throw new AppError('Your account permissions changed. Refresh and review.',409);return trace;
}
export async function savedQuoteForLog(trace:Pick<QuoteTrace,'quoteId'|'kind'|'subject'|'agencyId'>){
 const row=trace.kind==='SINGLE'?await db().prepare("SELECT snapshot AS document,expires_at,json_extract(snapshot,'$.commerceRevision') AS commerce_revision FROM quotes WHERE id=? AND owner_id=? AND agency_id IS ?").bind(trace.quoteId,trace.subject,trace.agencyId).first<any>():await db().prepare('SELECT document,expires_at,commerce_revision FROM order_quotes WHERE id=? AND owner_id=? AND agency_id IS ?').bind(trace.quoteId,trace.subject,trace.agencyId).first<any>();
 return row?projectQuoteLogResult(trace.kind,row):null;
}
export async function settleQuoteTrace(trace:QuoteTrace|undefined,error?:unknown){
 if(!trace)return;
 try{
  // A stored offer is authoritative even if a later response/write failed.
  // Otherwise an uncertain persistence outcome must never become FAILED.
  const result=await savedQuoteForLog(trace),outcome=quoteLogOutcome(trace,error,!!result),now=Date.now(),finished=['SUCCEEDED','REJECTED','FAILED'].includes(outcome.status)?now:0;
  await db().prepare("UPDATE quote_logs SET status=?,http_status=?,failure_code=?,result_summary=?,updated_at=?,finished_at=?,revision=revision+1 WHERE id=? AND status='STARTED' AND revision=1").bind(outcome.status,outcome.httpStatus,outcome.failureCode,result?JSON.stringify(result):null,now,finished,trace.id).run();
 }catch{
  // The durable STARTED row becomes UNKNOWN after its deadline. Operators can
  // reconcile it against the reserved offer ID without replaying a request.
 }
}
