import {unfulfilledSql} from './fulfillment-sql';
import {env} from 'cloudflare:workers';
import {authorizedBatch,type AuthorizationGuard} from './authorization-transaction';
import {AppError,clean,digest} from './booking-logic';
import {activePartnerGuard,bookingScope,requirePartner,type PortalUser} from './partners';
import {changeReservationStatus} from './reservation-workflow';
import {openCancellationStates,cancellationLabels} from './cancellation-types';
import {cancellationQuoteId,prepareCancellationRequestEstimate,cancellationRequestEstimateStatement,prepareCancellationPolicyReview,cancellationPolicyReviewStatement} from './cancellation-policy-quotes';
const db=()=>{if(!env.DB)throw new AppError('데이터베이스 연결이 필요합니다.',503);return env.DB};
const openSql="('PENDING','AWAITING_CONSENT','CONSENTED')";
const keyOf=(v:any)=>{if(typeof v!=='string'||v.length<8||v.length>100||clean(v,100)!==v)throw new AppError('요청 키를 확인해 주세요.');return v};
const reasonOf=(v:any)=>{if(typeof v!=='string'||v.length>1000||clean(v,1000).length<2)throw new AppError('처리 사유는 2~1,000자 이내로 입력해 주세요.');return clean(v,1000)};
const versionOf=(v:any)=>{if(!Number.isSafeInteger(v)||v<0)throw new AppError('요청 버전을 확인해 주세요.');return v};
export function cancellationView(r:any){return {id:r.id,bookingId:r.booking_id,reason:r.reason,status:r.status,baseVersion:r.base_version,revision:r.revision,fee:r.fee,currency:'KRW',supplierResult:r.supplier_result,reviewReason:r.review_reason,createdAt:r.created_at,updatedAt:r.updated_at};}
export async function cancellationList(bookingId:string,user:PortalUser,admin=false){
 const scope=await bookingScope(user,admin),booking=await db().prepare('SELECT b.id FROM bookings b WHERE b.id=? AND '+scope.sql).bind(bookingId,...scope.args).first();if(!booking)throw new AppError('예약을 찾을 수 없습니다.',404);
 const [requests,events]=await db().batch<any>([db().prepare('SELECT r.*,ce.document AS policy_estimate FROM cancellation_requests r LEFT JOIN cancellation_request_estimates ce ON ce.request_id=r.id WHERE r.booking_id=? ORDER BY r.created_at DESC,r.id').bind(bookingId),db().prepare('SELECT e.*,pr.document AS policy_review FROM cancellation_events e JOIN cancellation_requests r ON r.id=e.request_id LEFT JOIN cancellation_policy_reviews pr ON pr.event_id=e.id WHERE r.booking_id=? ORDER BY e.created_at,e.revision').bind(bookingId)]);
 return requests.results.map(r=>({...cancellationView(r),policyEstimate:r.policy_estimate?JSON.parse(r.policy_estimate):null,history:events.results.filter(e=>e.request_id===r.id).map(e=>{const review=e.policy_review?JSON.parse(e.policy_review):null;if(review&&!admin)delete review.overrideReason;return {id:e.id,operation:e.operation,fromStatus:e.from_status,toStatus:e.to_status,revision:e.revision,fee:e.fee,reason:e.reason,supplierResult:e.supplier_result,actorKind:e.actor_kind,createdAt:e.created_at,policyReview:review,...(admin?{actor:e.actor}:{})};})}));
}
async function scopedRequest(id:string,user:PortalUser,admin=false){const scope=await bookingScope(user,admin),r=await db().prepare('SELECT r.*,b.status AS booking_status,b.status_version,b.total FROM cancellation_requests r JOIN bookings b ON b.id=r.booking_id WHERE r.id=? AND '+scope.sql).bind(id,...scope.args).first<any>();if(!r)throw new AppError('취소 요청을 찾을 수 없습니다.',404);return r;}
async function existingEvent(r:any,key:string,fp:string){const e=await db().prepare('SELECT fingerprint FROM cancellation_events WHERE request_id=? AND request_key=?').bind(r.id,key).first<any>();if(e&&e.fingerprint!==fp)throw new AppError('이미 처리된 요청과 내용이 다릅니다.',409);return !!e;}
export async function createCancellation(input:any,user:PortalUser,internalCreate=false){
 const bookingId=clean(input.bookingId,80),key=keyOf(input.requestKey),reason=reasonOf(input.reason),expected=versionOf(input.expectedVersion),quoteId=cancellationQuoteId(input.quoteId),context=await requirePartner(user,internalCreate),scope=await bookingScope(user),guard=activePartnerGuard(context,user.userId),fp=await digest({bookingId,reason,expectedVersion:expected,...(quoteId?{quoteId}:{})});
 if(!await db().prepare('SELECT b.id FROM bookings b WHERE b.id=? AND '+scope.sql).bind(bookingId,...scope.args).first())throw new AppError('예약을 찾을 수 없습니다.',404);
 const old=await db().prepare('SELECT * FROM cancellation_requests WHERE creator_id=? AND request_key=?').bind(user.userId,key).first<any>();if(old){if(old.fingerprint!==fp)throw new AppError('이미 처리된 요청과 내용이 다릅니다.',409);return {bookingId,replayed:true};}
 const id=crypto.randomUUID(),eventId=crypto.randomUUID(),now=Date.now(),estimate=await prepareCancellationRequestEstimate({...input,bookingId,expectedVersion:expected},user,scope,now);
 await db().batch([
  db().prepare(`INSERT INTO cancellation_requests(id,booking_id,creator_id,request_key,fingerprint,reason,status,base_version,revision,fee,supplier_result,review_reason,created_at,updated_at) SELECT ?,b.id,?,?,?,?,'PENDING',b.status_version,1,NULL,'','',?,? FROM bookings b WHERE b.id=? AND b.status IN ('REQUESTED','CONFIRMED') AND b.status_version=? AND ${scope.sql} AND ${guard.sql} AND ${unfulfilledSql('b.id')} AND NOT EXISTS(SELECT 1 FROM change_requests cr WHERE cr.booking_id=b.id AND cr.status IN ${openSql}) AND NOT EXISTS(SELECT 1 FROM cancellation_requests r WHERE r.booking_id=b.id AND r.status IN ${openSql}) AND ${estimate.sql} ON CONFLICT DO NOTHING`).bind(id,user.userId,key,fp,reason,now,now,bookingId,expected,...scope.args,...guard.args,...estimate.args),
  db().prepare("INSERT INTO cancellation_events(id,request_id,request_key,fingerprint,operation,from_status,to_status,revision,fee,reason,supplier_result,actor,actor_kind,created_at) SELECT ?,id,?,?,'CREATE','','PENDING',1,NULL,reason,'',?,'PARTNER',? FROM cancellation_requests WHERE id=?").bind(eventId,key,fp,user.userId,now,id),
  cancellationRequestEstimateStatement(id,estimate,now)
 ]);
 const written=await db().prepare('SELECT id,fingerprint FROM cancellation_requests WHERE creator_id=? AND request_key=?').bind(user.userId,key).first<any>();if(!written)throw new AppError('취소 요청이 이미 있거나 예약 상태가 변경되었습니다.',409);if(written.fingerprint!==fp)throw new AppError('이미 처리된 요청과 내용이 다릅니다.',409);return {bookingId,replayed:written.id!==id};
}
async function mutate(r:any,op:string,target:string,fee:number|null,reason:string,supplierResult:string,user:PortalUser,expected:number,key:string,fp:string,authorization?:AuthorizationGuard,partnerGuard?:AuthorizationGuard,policyReview?:unknown){
 if(await existingEvent(r,key,fp))return {bookingId:r.booking_id,replayed:true};
 if(r.revision!==expected||!openCancellationStates.includes(r.status)||r.status_version!==r.base_version||!['REQUESTED','CONFIRMED'].includes(r.booking_status))throw new AppError('취소 요청 또는 예약 상태가 변경되었습니다.',409);
 const eventId=crypto.randomUUID(),now=Date.now(),guard=partnerGuard??{sql:'1=1',args:[]};
 await authorizedBatch(db(),[
  db().prepare(`INSERT INTO cancellation_events(id,request_id,request_key,fingerprint,operation,from_status,to_status,revision,fee,reason,supplier_result,actor,actor_kind,created_at) SELECT ?,r.id,?,?,?,r.status,?,r.revision+1,?,?,?,?,?,? FROM cancellation_requests r JOIN bookings b ON b.id=r.booking_id WHERE r.id=? AND r.revision=? AND r.status=? AND b.status_version=r.base_version AND b.status IN ('REQUESTED','CONFIRMED') AND ${guard.sql} ON CONFLICT DO NOTHING`).bind(eventId,key,fp,op,target,fee,reason,supplierResult,user.userId,partnerGuard?'PARTNER':'OP',now,r.id,expected,r.status,...guard.args),
  db().prepare('UPDATE cancellation_requests SET status=?,revision=revision+1,fee=?,supplier_result=?,review_reason=?,updated_at=? WHERE id=? AND revision=? AND EXISTS(SELECT 1 FROM cancellation_events WHERE id=?)').bind(target,fee,supplierResult,reason,now,r.id,expected,eventId),
  ...(policyReview?[cancellationPolicyReviewStatement(eventId,r.id,policyReview,now)]:[])
 ],authorization);
 const accepted=await db().prepare('SELECT id,fingerprint FROM cancellation_events WHERE request_id=? AND request_key=?').bind(r.id,key).first<any>();if(!accepted)throw new AppError('취소 요청 또는 예약 상태가 변경되었습니다.',409);if(accepted.fingerprint!==fp)throw new AppError('이미 처리된 요청과 내용이 다릅니다.',409);return {bookingId:r.booking_id,replayed:accepted.id!==eventId};
}
export async function partnerCancellation(input:any,user:PortalUser,internalCreate=false){
 if(input.op==='create')return createCancellation(input,user,internalCreate);
 const context=await requirePartner(user,internalCreate),guard=activePartnerGuard(context,user.userId),r=await scopedRequest(clean(input.requestId,80),user),expected=versionOf(input.revision),key=keyOf(input.requestKey),op=clean(input.op,20);
 if(!['accept','withdraw'].includes(op))throw new AppError('취소 요청 작업을 확인해 주세요.');
 if(op==='accept'&&input.agreed!==true)throw new AppError('제안된 취소료를 확인하고 동의해 주세요.');
 const fp=await digest({op,requestId:r.id,revision:expected,agreed:op==='accept'});if(await existingEvent(r,key,fp))return {bookingId:r.booking_id,replayed:true};
 if(op==='accept'&&r.status!=='AWAITING_CONSENT')throw new AppError('동의할 취소료 제안이 변경되었습니다.',409);
 return mutate(r,op.toUpperCase(),op==='accept'?'CONSENTED':'WITHDRAWN',r.fee,op==='accept'?'제안된 취소료에 동의했습니다.':'파트너가 취소 요청을 철회했습니다.',r.supplier_result,user,expected,key,fp,undefined,guard);
}
export async function reviewCancellation(input:any,user:PortalUser,authorization?:AuthorizationGuard){
 const r=await scopedRequest(clean(input.requestId,80),user,true),expected=versionOf(input.revision),key=keyOf(input.requestKey),op=clean(input.op,20),reason=reasonOf(input.reason);
 if(!['propose','approve','decline'].includes(op))throw new AppError('취소 요청 작업을 확인해 주세요.');
 const fee=op==='propose'?input.fee:r.fee,supplierResult=op==='propose'?reasonOf(input.supplierResult):r.supplier_result;
 if(op!=='decline'&&(input.reviewed!==true||!Number.isSafeInteger(fee)||fee<0||fee>r.total||supplierResult.length<2))throw new AppError('공급사 검토 결과와 취소료를 확인해 주세요.');
 const policyReview=op==='propose'?await prepareCancellationPolicyReview(r.id,fee,input.policyOverrideReason):null;
 const fp=await digest({op,requestId:r.id,revision:expected,reason,fee:op==='decline'?null:fee,supplierResult:op==='decline'?'':supplierResult,...(policyReview?{policyReview}:{})});if(await existingEvent(r,key,fp))return {bookingId:r.booking_id,replayed:true};
 if(op==='approve'){
  if(r.status!=='CONSENTED'||r.revision!==expected||r.status_version!==r.base_version)throw new AppError('파트너 취소료 동의와 최신 요청 상태를 확인해 주세요.',409);
  const result=await changeReservationStatus({bookingId:r.booking_id,targetStatus:'CANCELLED',expectedVersion:r.base_version,requestKey:key,reason},user.userId,authorization,{id:r.id,revision:expected,fee,supplierResult,fingerprint:fp,eventId:crypto.randomUUID()});return {bookingId:r.booking_id,replayed:result.replayed};
 }
 if(op==='propose'&&!['PENDING','AWAITING_CONSENT','CONSENTED'].includes(r.status))throw new AppError('제안할 취소 요청 상태를 확인해 주세요.',409);
 return mutate(r,op.toUpperCase(),op==='decline'?'DECLINED':'AWAITING_CONSENT',fee,reason,supplierResult,user,expected,key,fp,authorization,undefined,policyReview??undefined);
}
export async function cancellationQueue(params:URLSearchParams){
 const status=clean(params.get('status'),30)||'OPEN',page=Number(params.get('page')||1),q=clean(params.get('q'),100);if(!Number.isSafeInteger(page)||page<1||page>100000||!['OPEN','ALL',...Object.keys(cancellationLabels)].includes(status))throw new AppError('취소 요청 필터를 확인해 주세요.');
 let where=status==='ALL'?'1=1':status==='OPEN'?`r.status IN ${openSql}`:'r.status=?';const args:any[]=status==='ALL'||status==='OPEN'?[]:[status];if(q){where+=' AND (b.reference LIKE ? OR b.product_title LIKE ?)';args.push('%'+q+'%','%'+q+'%');}
 const [count,rows]=await db().batch<any>([db().prepare('SELECT COUNT(*) AS total FROM cancellation_requests r JOIN bookings b ON b.id=r.booking_id WHERE '+where).bind(...args),db().prepare('SELECT r.*,b.reference,b.product_title,b.service_date,b.total,b.status AS booking_status,ce.document AS policy_estimate FROM cancellation_requests r JOIN bookings b ON b.id=r.booking_id LEFT JOIN cancellation_request_estimates ce ON ce.request_id=r.id WHERE '+where+' ORDER BY r.updated_at DESC,r.id LIMIT 50 OFFSET ?').bind(...args,(page-1)*50)]);
 return {page,pageSize:50,total:count.results[0].total,requests:rows.results.map(r=>({...cancellationView(r),reference:r.reference,productTitle:r.product_title,serviceDate:r.service_date,total:r.total,bookingStatus:r.booking_status,policyEstimate:r.policy_estimate?JSON.parse(r.policy_estimate):null}))};
}
