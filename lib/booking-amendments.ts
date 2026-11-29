import {prepareTicketTransitions} from './ticket-lifecycle';
import {agencyPriceSource} from './agency-pricing-source';
import {withAddonInventory,addonAllocationStatements} from './addon-stock';
import {supplierPackageRevisionSql} from './supplier-ticket-sql';
import {ensureBookingTicketDocument} from './ticket-documents';
import {unfulfilledSql} from './fulfillment-sql';
import {flushBookingFinancialNotes} from './financial-notes';
import {refreshOrderDocumentsForBooking} from './order-documents';
import {env} from 'cloudflare:workers';
import {AppError,clean,contact,digest} from './booking-logic';
import {listProducts,pricedSelection,revision} from './commerce';
import {allocationStatement,sellingBookingGuard} from './selling';
import {assertBookingWindow} from './product-rules';
import {normalizeBookingAnswers,validateAnswerSelection} from './booking-requirements';
import {authorizedBatch,authorizedRun,type AuthorizationGuard} from './authorization-transaction';
import {ensureDocuments,issuerSettings,replaceDocuments,voidQueuedEmails} from './reservation-documents';
import type {PortalUser} from './partners';
const db=()=>{if(!env.DB)throw new AppError('데이터베이스 연결이 필요합니다.',503);return env.DB};
const open="('PENDING','AWAITING_CONSENT','CONSENTED')";
function text(v:unknown,max:number,label:string,required=false){if(v===undefined||v===null)v='';if(typeof v!=='string'||v.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v))throw new AppError(label+' 형식·길이를 확인해 주세요.');const s=v.trim();if(required&&!s)throw new AppError(label+' 항목을 입력해 주세요.');return s;}
function version(v:unknown){if(!Number.isSafeInteger(v)||Number(v)<0)throw new AppError('예약 변경 버전을 확인해 주세요.');return Number(v)}
async function row(id:string){const b=await db().prepare('SELECT * FROM bookings WHERE id=?').bind(id).first<any>();if(!b)throw new AppError('예약을 찾을 수 없습니다.',404);return b;}
function summary(b:any){const s=typeof b.snapshot==='string'?JSON.parse(b.snapshot):b.snapshot;return {productId:b.product_id,productTitle:b.product_title,serviceDate:b.service_date,timezone:s.timezone??'Asia/Seoul',travelers:b.travelers,quantity:s.quantity,selection:s.selection??null,total:b.total,contactName:b.contact_name,contactEmail:b.contact_email,partnerReference:b.partner_reference,note:b.note,statusVersion:b.status_version};}
export async function originalReplayBooking(b:any){const original=await db().prepare('SELECT document FROM booking_originals WHERE booking_id=?').bind(b.id).first<any>();return original?JSON.parse(original.document):b;}
export async function amendmentHistory(bookingId:string,internal:boolean){const records=await db().prepare('SELECT * FROM booking_amendments WHERE booking_id=? ORDER BY version DESC LIMIT 100').bind(bookingId).all<any>();return records.results.map(r=>({id:r.id,version:r.version,reason:r.reason,delta:r.delta,before:summary(JSON.parse(r.before_json)),after:summary(JSON.parse(r.after_json)),createdAt:r.created_at,...(internal?{actor:r.actor}:{})}));}
export async function amendmentOverview(bookingId:string){const b=await row(bookingId),snapshot=JSON.parse(b.snapshot),catalog=await listProducts();return {booking:{id:b.id,reference:b.reference,status:b.status,...summary(b),bookingAnswers:snapshot.bookingAnswers},products:catalog.map(p=>({id:p.id,title:p.title,unit:p.unit,maxPeople:p.maxPeople,maxLuggage:p.maxLuggage,sellingModel:p.sellingModel??null}))};}
function assertActive(b:any){if(!['REQUESTED','CONFIRMED'].includes(b.status))throw new AppError('접수 대기·확정 예약만 변경할 수 있습니다.',409)}
function details(input:any,b:any){const v=input??{contactName:b.contact_name,contactEmail:b.contact_email,partnerReference:b.partner_reference,note:b.note};for(const [k,max]of Object.entries({contactName:80,contactEmail:160,partnerReference:80,note:1000}))text(v[k],max,k);return contact(v)}
export type AmendmentRequestContext={id:string;revision:number;termsHash?:string;deadline?:number;event?:{id:string;key:string;fingerprint:string;reason:string;actor:string}};
function requestGuard(bookingId:string,context?:AmendmentRequestContext){return context?{sql:"EXISTS(SELECT 1 FROM change_requests r JOIN bookings b ON b.id=r.booking_id WHERE r.id=? AND r.booking_id=? AND r.revision=? AND r.base_version=b.status_version AND r.status IN "+open+(context.event?" AND r.status='CONSENTED' AND r.terms_hash=? AND r.expires_at=? AND CAST(strftime('%s','now') AS INTEGER)*1000<r.expires_at":'')+")",args:[context.id,bookingId,context.revision,...(context.event?[context.termsHash,context.deadline]:[])]}:{sql:'NOT EXISTS(SELECT 1 FROM change_requests WHERE booking_id=? AND status IN '+open+')',args:[bookingId]};}
export async function previewAmendment(input:any,user:PortalUser,authorization:AuthorizationGuard,context?:AmendmentRequestContext){
 const bookingId=text(input.bookingId,80,'예약',true),base=version(input.expectedVersion),b=await row(bookingId);assertActive(b);if(b.status_version!==base)throw new AppError('예약이 변경되었습니다. 최신 상태를 확인해 주세요.',409);
 const snapshot:any=await pricedSelection(input.selection??{},bookingId,undefined,await agencyPriceSource(b.agency_id??null)),c=details(input.contact,b),oldSnapshot=JSON.parse(b.snapshot);snapshot.partner=oldSnapshot.partner??null;
 if(input.agreedTotal!==undefined&&input.agreedTotal!==null){const total=input.agreedTotal,reason=text(input.priceReason,500,'합의 금액 조정 사유',true);if(!Number.isSafeInteger(total)||total<0||total>10000000000||reason.length<2)throw new AppError('합의 금액과 조정 사유를 확인해 주세요.');snapshot.priceAdjustment={automaticTotal:snapshot.total,agreedTotal:total,amount:total-snapshot.total,reason};snapshot.total=total;}
 const id=crypto.randomUUID(),now=Date.now(),expiresAt=Math.min(now+600000,snapshot.bookingCutoffAt??Infinity);
 const request=requestGuard(bookingId,context);
 const result=await authorizedRun(db(),db().prepare("INSERT INTO amendment_quotes(id,booking_id,actor,base_version,commerce_revision,dispatch_revision,fulfillment_revision,ticket_revision,supplier_ticket_revision,snapshot,contact,expires_at,created_at) SELECT ?,?,?,?,?,COALESCE((SELECT revision FROM booking_assignments WHERE booking_id=?),0),COALESCE((SELECT revision FROM booking_fulfillments WHERE booking_id=?),0),COALESCE((SELECT revision FROM booking_ticket_states WHERE booking_id=?),0),"+supplierPackageRevisionSql('?')+",?,?,?,? WHERE EXISTS(SELECT 1 FROM bookings WHERE id=? AND status_version=? AND status IN ('REQUESTED','CONFIRMED')) AND NOT EXISTS(SELECT 1 FROM cancellation_requests WHERE booking_id=? AND status IN "+open+") AND COALESCE((SELECT revision FROM commerce_state WHERE id='global'),0)=? AND "+request.sql+" AND "+unfulfilledSql('?')).bind(id,bookingId,user.userId,base,snapshot.commerceRevision,bookingId,bookingId,bookingId,bookingId,bookingId,JSON.stringify(snapshot),JSON.stringify(c),expiresAt,now,bookingId,base,bookingId,snapshot.commerceRevision,...request.args,bookingId),authorization);
 if(result.meta.changes!==1)throw new AppError('예약·판매 조건이 바뀌었거나 취소 요청 검토 중입니다.',409);
 return {quote:{id,bookingId,baseVersion:base,snapshot,contact:c,expiresAt,previous:summary(b),delta:snapshot.total-b.total},notice:'견적은 재고를 추가 점유하지 않습니다. 최종 적용 시 최신 조건을 다시 검사합니다.'};
}
async function replay(actor:string,key:string,fp:string){const r=await db().prepare('SELECT id,booking_id,fingerprint,version,delta FROM booking_amendments WHERE actor=? AND request_key=?').bind(actor,key).first<any>();if(!r)return null;if(r.fingerprint!==fp)throw new AppError('같은 요청 키의 예약 변경 내용이 다릅니다.',409);return {bookingId:r.booking_id,amendmentId:r.id,version:r.version,delta:r.delta,replayed:true};}
const requestFingerprint=(input:any,context?:AmendmentRequestContext)=>context?.event?digest({request:context.id,revision:context.revision,eventFingerprint:context.event.fingerprint}):digest({bookingId:input.bookingId,quoteId:input.quoteId,reason:input.reason,bookingAnswers:input.bookingAnswers??null,reviewed:input.reviewed??false});
async function apply(input:any,user:PortalUser,authorization:AuthorizationGuard,context?:AmendmentRequestContext){
 const bookingId=text(input.bookingId,80,'예약',true),quoteId=text(input.quoteId,80,'변경 견적',true),key=text(input.requestKey,100,'요청 키',true),reason=text(input.reason,1000,'변경 사유',true);if(key.length<8||reason.length<2||input.reviewed!==true)throw new AppError('변경 사유와 공급사·파트너·차액 검토를 확인해 주세요.');const fp=await requestFingerprint(input,context),again=await replay(user.userId,key,fp);if(again)return again;
 const q=await db().prepare('SELECT * FROM amendment_quotes WHERE id=? AND booking_id=?').bind(quoteId,bookingId).first<any>();if(!q)throw new AppError('예약 변경 견적을 찾을 수 없습니다.',404);const b=await row(bookingId);assertActive(b);if(b.status_version!==q.base_version||q.expires_at<=Date.now()||q.commerce_revision!==await revision())throw new AppError('예약 변경 견적이 만료되었거나 예약·판매 조건이 변경되었습니다.',409);
 const snap=JSON.parse(q.snapshot),c=JSON.parse(q.contact),answers=validateAnswerSelection(normalizeBookingAnswers(input.bookingAnswers,snap.bookingRequirements,snap.travelers,snap.serviceDate),snap);if(answers)snap.bookingAnswers=answers;
 const window=assertBookingWindow({...snap.product,bookingRules:snap.bookingRules??snap.product.bookingRules},snap.serviceDate,snap.selection?.start??'24:00'),now=Date.now(),id=crypto.randomUUID(),eventId=crypto.randomUUID(),nextVersion=q.base_version+1,delta=snap.total-b.total;
 snap.amendment={id,reason,previousTotal:b.total,delta,appliedAt:now};
 const after={...b,product_id:snap.product.id,product_title:snap.product.title,service_date:snap.serviceDate,travelers:snap.travelers,total:snap.total,contact_name:c.contactName,contact_email:c.contactEmail,partner_reference:c.partnerReference,note:c.note,snapshot:JSON.stringify(snap),status_version:nextVersion,status_updated_at:now,status_reason:reason};
 const baseInventory=snap.selection?sellingBookingGuard(snap,bookingId):{sql:"EXISTS(SELECT 1 FROM product_calendar c WHERE c.product_id=? AND c.date=? AND c.blackout=0 AND c.capacity>=?+COALESCE((SELECT SUM(CAST(json_extract(b.snapshot,'$.quantity') AS INTEGER)) FROM bookings b WHERE b.product_id=c.product_id AND b.service_date=c.date AND b.status IN ('REQUESTED','CONFIRMED') AND b.id<>?),0))",args:[snap.product.id,snap.serviceDate,snap.quantity,bookingId]};
 const inventory=withAddonInventory(baseInventory,snap,bookingId);
 const request=requestGuard(bookingId,context);
 const guard="EXISTS(SELECT 1 FROM bookings WHERE id=? AND status=? AND status_version=?) AND NOT EXISTS(SELECT 1 FROM cancellation_requests WHERE booking_id=? AND status IN "+open+") AND NOT EXISTS(SELECT 1 FROM booking_emails WHERE booking_id=? AND status IN ('SENDING','UNKNOWN')) AND NOT EXISTS(SELECT 1 FROM booking_amendments WHERE quote_id=?) AND COALESCE((SELECT revision FROM commerce_state WHERE id='global'),0)=? AND COALESCE((SELECT revision FROM booking_assignments WHERE booking_id=?),0)=? AND CAST(strftime('%s','now') AS INTEGER)*1000<? AND "+request.sql+" AND "+inventory.sql+" AND "+unfulfilledSql('?')+" AND COALESCE((SELECT revision FROM booking_fulfillments WHERE booking_id=?),0)=? AND COALESCE((SELECT revision FROM booking_ticket_states WHERE booking_id=?),0)=? AND "+supplierPackageRevisionSql('?')+"=?";
 const args=[bookingId,b.status,q.base_version,bookingId,bookingId,quoteId,q.commerce_revision,bookingId,q.dispatch_revision,Math.min(q.expires_at,window.cutoffAt),...request.args,...inventory.args,bookingId,bookingId,q.fulfillment_revision,bookingId,q.ticket_revision,bookingId,bookingId,q.supplier_ticket_revision],assertion=crypto.randomUUID(),{issuer}=await issuerSettings();
 const statements=[
  db().prepare('INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN '+guard+' THEN 1 ELSE 0 END').bind(assertion,...args),
  db().prepare('INSERT INTO booking_originals(booking_id,document,created_at) VALUES(?,?,?) ON CONFLICT(booking_id) DO NOTHING').bind(bookingId,JSON.stringify(b),now),
  db().prepare('INSERT INTO booking_amendments(id,booking_id,quote_id,actor,request_key,fingerprint,version,reason,before_json,after_json,delta,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').bind(id,bookingId,quoteId,user.userId,key,fp,nextVersion,reason,JSON.stringify(b),JSON.stringify(after),delta,now),
  db().prepare("INSERT INTO booking_status_events(id,booking_id,request_key,from_status,to_status,operation,amendment_id,reason,actor,created_at,version) VALUES(?,?,?,?,?,'AMENDMENT',?,?,?,?,?)").bind(eventId,bookingId,'amend:'+key,b.status,b.status,id,reason,user.userId,now,nextVersion),
  db().prepare('DELETE FROM stock_allocations WHERE booking_id=?').bind(bookingId),db().prepare('DELETE FROM addon_allocations WHERE booking_id=?').bind(bookingId),
  db().prepare('UPDATE bookings SET product_id=?,product_title=?,service_date=?,travelers=?,total=?,contact_name=?,contact_email=?,partner_reference=?,note=?,snapshot=?,status_version=?,status_updated_at=?,status_reason=? WHERE id=?').bind(after.product_id,after.product_title,after.service_date,after.travelers,after.total,after.contact_name,after.contact_email,after.partner_reference,after.note,after.snapshot,nextVersion,now,reason,bookingId)
 ];
 if(snap.selection)statements.push(allocationStatement(bookingId,snap));statements.push(...addonAllocationStatements(bookingId,snap));
 // Preserve dispatch details but require operational review and stop sharing them.
 statements.push(db().prepare("INSERT INTO dispatch_events(id,kind,target_id,operation_id,operation,actor,reason,before_json,after_json,revision,created_at) SELECT ?,'BOOKING',booking_id,?,'AMENDMENT_REVIEW',?,?,json_object('status',status,'details',json(details)),json_object('status','DRAFT','details',json(json_set(details,'$.shareWithPartner',json('false')))),revision+1,? FROM booking_assignments WHERE booking_id=?").bind(crypto.randomUUID(),id,user.userId,reason,now,bookingId),db().prepare("UPDATE booking_assignments SET status='DRAFT',details=json_set(details,'$.shareWithPartner',json('false')),revision=revision+1,updated_at=? WHERE booking_id=?").bind(now,bookingId),voidQueuedEmails(bookingId,eventId));
 if(b.status==='CONFIRMED')statements.push(...replaceDocuments(after,nextVersion,issuer,now,eventId,id));
 statements.push(...await prepareTicketTransitions([{booking:after,version:nextVersion,targetStatus:b.status,eventId,issuer,actor:user.userId,reason}]));
 if(context?.event){const e=context.event;statements.push(
 db().prepare("INSERT INTO change_events(id,request_id,request_key,fingerprint,operation,from_status,to_status,revision,reason,data,actor,actor_kind,created_at) VALUES(?,?,?,?,'APPROVE','CONSENTED','APPLIED',?,?,?,?, 'OP',?)").bind(e.id,context.id,e.key,e.fingerprint,context.revision+1,e.reason,JSON.stringify({amendmentId:id}),e.actor,now),
 db().prepare("UPDATE change_requests SET status='APPLIED',revision=revision+1,review_reason=?,updated_at=? WHERE id=?").bind(e.reason,now,context.id)
 );}
 statements.push(db().prepare('DELETE FROM mutation_guards WHERE id=?').bind(assertion));
 try{await authorizedBatch(db(),statements,authorization)}catch(e){const r=await replay(user.userId,key,fp);if(r)return r;if(e instanceof AppError)throw e;if(String(e).includes('mutation_guard_valid'))throw new AppError('재고·예약·배정·판매 조건 또는 발송 상태가 바뀌었습니다. 새 견적을 확인해 주세요.',409);throw e;}
 return {bookingId,amendmentId:id,version:nextVersion,delta,replayed:false};
}
export async function applyAmendment(input:any,user:PortalUser,authorization:AuthorizationGuard,context?:AmendmentRequestContext){
 let result;try{result=await apply(input,user,authorization,context)}catch(e){if(typeof input.requestKey==='string'&&input.requestKey.length<=100)result=await replay(user.userId,input.requestKey.trim(),await requestFingerprint(input,context));if(!result)throw e;}
 if((await row(result.bookingId)).status==='CONFIRMED'){try{await ensureDocuments(result.bookingId);await ensureBookingTicketDocument(result.bookingId)}catch(e){if((await row(result.bookingId)).status==='CONFIRMED')throw e;}}
 await refreshOrderDocumentsForBooking(result.bookingId);await flushBookingFinancialNotes(result.bookingId);
 return result;
}
