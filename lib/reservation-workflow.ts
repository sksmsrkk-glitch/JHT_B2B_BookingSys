import {prepareTicketTransitions} from './ticket-lifecycle';
import {prepareCancellationOperation,cancellationOperationReplay,cancellationOperationReviewStatement,projectCancellationOperationReview} from './cancellation-operation-policy';
import {ensureBookingTicketDocument} from './ticket-documents';
import {fulfillmentSummary} from './fulfillment-types';
import {fulfillmentJoin,fulfillmentColumns,unfulfilledSql} from './fulfillment-sql';
import {flushBookingFinancialNotes} from './financial-notes';
import {refreshOrderDocumentsForBooking} from './order-documents';
import {voidDispatch} from './dispatch';
import {authorizedBatch,authorizedRun,type AuthorizationGuard} from './authorization-transaction';
import {bookingScope} from './partners';
import {env} from 'cloudflare:workers';
import {AppError,clean} from './booking-logic';
import {transitions,type ReservationStatus} from './reservation-status';
import {documentsForBooking,enqueueDocuments,ensureDocuments,issuerSettings,voidDocuments,voidQueuedEmails} from './reservation-documents';
import {emailOverview} from './reservation-mail';
const db=()=>{if(!env.DB)throw new AppError('데이터베이스 연결을 확인해 주세요.',503);return env.DB};
export function serializeBooking(row:any){
 const {owner_id,idempotency_key,fingerprint,quote_id,snapshot_summary,status_reason_operation,fulfillment_state,fulfillment_revision,fulfillment_booking_version,fulfillment_occurred_at,...safe}=row;
 return {...safe,...(status_reason_operation?{statusReasonOperation:status_reason_operation}:{}),...(snapshot_summary?{snapshotSummary:true}:{}),fulfillment:fulfillmentSummary(row),snapshot:JSON.parse(row.snapshot),createdAt:row.created_at,serviceDate:row.service_date,productTitle:row.product_title,contactName:row.contact_name,contactEmail:row.contact_email,partnerReference:row.partner_reference,statusVersion:row.status_version??0,statusUpdatedAt:row.status_updated_at||row.created_at,statusReason:row.status_reason??''};
}
export async function reservationDetail(id:string,user:{userId:string;email:string},admin:boolean){
 const scope=await bookingScope(user,admin);
 const [rows,events]=await db().batch<any>([
  db().prepare('SELECT b.*,'+fulfillmentColumns+' FROM bookings b'+fulfillmentJoin+' WHERE b.id=? AND '+scope.sql).bind(id,...scope.args),
  db().prepare("SELECT e.*,pr.document AS cancellation_policy_review FROM booking_status_events e JOIN bookings b ON b.id=e.booking_id LEFT JOIN cancellation_operation_reviews pr ON pr.booking_event_id=e.id OR (e.operation='ORDER_STATUS' AND pr.order_operation_id=substr(e.request_key,7)) WHERE b.id=? AND "+scope.sql+' ORDER BY e.version').bind(id,...scope.args)
 ]);
 const row=rows.results[0];
 if(!row)throw new AppError('예약을 찾을 수 없습니다.',404);
 const reasonEvent=events.results.find(e=>e.version===row.status_version&&e.to_status===row.status&&e.reason===row.status_reason);
 const booking=serializeBooking({...row,status_reason_operation:reasonEvent?.operation});
 return {booking,documents:await documentsForBooking(booking),...(admin?{email:await emailOverview(booking)}:{}),history:[{id:'created-'+id,fromStatus:null,toStatus:'REQUESTED',reason:'예약 요청 접수',createdAt:row.created_at,version:0},...events.results.map(e=>({id:e.id,fromStatus:e.from_status,toStatus:e.to_status,reason:e.reason,createdAt:e.created_at,version:e.version,operation:e.operation,amendmentId:e.amendment_id,policyReview:projectCancellationOperationReview(e.cancellation_policy_review,admin,id),...(admin?{actor:e.actor}:{})}))]};
}
export async function changeReservationStatus(input:any,actor:string,authorization?:AuthorizationGuard,cancellationReview?:{id:string;revision:number;fee:number;supplierResult:string;fingerprint:string;eventId:string},directPolicy?:{userId:string;financeAuthorization:AuthorizationGuard|null}){
 const id=clean(input.bookingId,80),target=input.targetStatus as ReservationStatus,key=clean(input.requestKey,100),expected=input.expectedVersion;
 if(!id||!['CONFIRMED','REJECTED','CANCELLED'].includes(target)||typeof expected!=='number'||!Number.isSafeInteger(expected)||expected<0||typeof input.requestKey!=='string'||key.length<8||input.requestKey.length>100)throw new AppError('예약과 변경할 상태를 확인해 주세요.');
 if(input.reason!==undefined&&typeof input.reason!=='string'||typeof input.reason==='string'&&input.reason.length>1000)throw new AppError('처리 사유는 1,000자 이내로 입력해 주세요.');
 const reason=clean(input.reason,1000);if(target!=='CONFIRMED'&&reason.length<2)throw new AppError('반려·취소 사유를 2자 이상 입력해 주세요.');
 const replay=await db().prepare('SELECT * FROM booking_status_events WHERE booking_id=? AND request_key=?').bind(id,key).first<any>();
 const matches=(e:any)=>e.to_status===target&&e.reason===reason&&e.version===expected+1;
 if(replay){if(!matches(replay))throw new AppError('이미 처리된 요청과 내용이 다릅니다.',409);if(target==='CANCELLED'&&!cancellationReview)await cancellationOperationReplay(replay.id,'BOOKING',input,directPolicy?.userId??actor);if(target==='CONFIRMED'){const b=await db().prepare('SELECT status FROM bookings WHERE id=?').bind(id).first<any>();if(b?.status==='CONFIRMED'){await ensureDocuments(id);await ensureBookingTicketDocument(id)}}await refreshOrderDocumentsForBooking(id);await flushBookingFinancialNotes(id);return {replayed:true};}
 const row=await db().prepare('SELECT * FROM bookings WHERE id=?').bind(id).first<any>();if(!row)throw new AppError('예약을 찾을 수 없습니다.',404);
 if(row.status_version!==expected)throw new AppError('다른 관리자가 예약 상태를 변경했습니다. 새로고침 후 다시 확인해 주세요.',409);
 if(!transitions[row.status as ReservationStatus]?.includes(target))throw new AppError('현재 상태에서는 이 처리를 할 수 없습니다. 예약 상태를 다시 확인해 주세요.',409);
 if(!cancellationReview&&await db().prepare("SELECT id FROM cancellation_requests WHERE booking_id=? AND status IN ('PENDING','AWAITING_CONSENT','CONSENTED')").bind(id).first())throw new AppError('대기 중인 취소 요청을 먼저 처리해 주세요.',409);
 const requestGuard=cancellationReview?{sql:"EXISTS(SELECT 1 FROM cancellation_requests r WHERE r.id=? AND r.booking_id=bookings.id AND r.status='CONSENTED' AND r.revision=? AND r.base_version=bookings.status_version AND r.fee=?)",args:[cancellationReview.id,cancellationReview.revision,cancellationReview.fee]}:{sql:"NOT EXISTS(SELECT 1 FROM cancellation_requests r WHERE r.booking_id=bookings.id AND r.status IN ('PENDING','AWAITING_CONSENT','CONSENTED'))",args:[]};
 requestGuard.sql+=" AND NOT EXISTS(SELECT 1 FROM change_requests cr WHERE cr.booking_id=bookings.id AND cr.status IN ('PENDING','AWAITING_CONSENT','CONSENTED'))";
 requestGuard.sql+=' AND '+unfulfilledSql('bookings.id');
 const eventId=crypto.randomUUID(),now=Date.now(),policy=target==='CANCELLED'&&!cancellationReview?await prepareCancellationOperation('BOOKING',id,input,directPolicy?.userId??actor,directPolicy?.financeAuthorization??null,now):null;
 if(policy){requestGuard.sql+=' AND ('+policy.guard.sql+')';requestGuard.args.push(...policy.guard.args);}
 // Event insertion and state change share one D1 transaction. A competing request
 // cannot change the same version; stock queries count only active booking states.
 const event=db().prepare(`INSERT INTO booking_status_events(id,booking_id,request_key,from_status,to_status,reason,actor,created_at,version) SELECT ?,id,?,status,?,?,?,?,? FROM bookings WHERE id=? AND status_version=? AND status=? AND ${requestGuard.sql} ON CONFLICT DO NOTHING`).bind(eventId,key,target,reason,actor,now,expected+1,id,expected,row.status,...requestGuard.args);
 const update=db().prepare('UPDATE bookings SET status=?,status_version=?,status_updated_at=?,status_reason=?,cancellation_fee=? WHERE id=? AND status_version=? AND status=? AND EXISTS(SELECT 1 FROM booking_status_events WHERE id=?)').bind(target,expected+1,now,reason,cancellationReview?.fee??0,id,expected,row.status,eventId);
 const statements=[event,update,...(policy?[cancellationOperationReviewStatement(policy,eventId,now)]:[])];
 if(cancellationReview){const r=cancellationReview;statements.push(
  db().prepare("INSERT INTO cancellation_events(id,request_id,request_key,fingerprint,operation,from_status,to_status,revision,fee,reason,supplier_result,actor,actor_kind,created_at) SELECT ?,id,?,?,'APPROVE',status,'APPROVED',revision+1,fee,?,supplier_result,?,'OP',? FROM cancellation_requests WHERE id=? AND revision=? AND status='CONSENTED' AND EXISTS(SELECT 1 FROM booking_status_events WHERE id=?)").bind(r.eventId,key,r.fingerprint,reason,actor,now,r.id,r.revision,eventId),
  db().prepare("UPDATE cancellation_requests SET status='APPROVED',revision=revision+1,review_reason=?,updated_at=? WHERE id=? AND revision=? AND EXISTS(SELECT 1 FROM cancellation_events WHERE id=?)").bind(reason,now,r.id,r.revision,r.eventId)
 );}

 const ticketIssuer=target==='CONFIRMED'?(await issuerSettings()).issuer:undefined;
 if(target==='CONFIRMED')statements.push(enqueueDocuments(row,expected+1,ticketIssuer!,now,eventId));
 else statements.push(voidDocuments(id,eventId),voidQueuedEmails(id,eventId),...voidDispatch(id,actor,reason,now,eventId));
 statements.push(...await prepareTicketTransitions([{booking:row,version:expected+1,targetStatus:target,eventId,issuer:ticketIssuer,actor,reason}]));
 try{await authorizedBatch(db(),statements,authorization)}catch(e){if(String(e).includes('mutation_guard_valid'))throw new AppError('예약·티켓 또는 권한 상태가 변경되어 처리하지 않았습니다. 최신 내용을 다시 검토해 주세요.',409);throw e}
 const accepted=await db().prepare('SELECT * FROM booking_status_events WHERE booking_id=? AND request_key=?').bind(id,key).first<any>();
 if(!accepted)throw new AppError('다른 관리자가 예약 상태를 변경했습니다. 새로고침 후 다시 확인해 주세요.',409);
 if(!matches(accepted))throw new AppError('이미 처리된 요청과 내용이 다릅니다.',409);
 if(target==='CONFIRMED'){await ensureDocuments(id);await ensureBookingTicketDocument(id);}
 await refreshOrderDocumentsForBooking(id);await flushBookingFinancialNotes(id);
 return {replayed:accepted.id!==eventId};
}
