import {unusedTicketsSql} from './ticket-sql';
import {env} from 'cloudflare:workers';
import {AppError,digest} from './booking-logic';
import {authorizedBatch,type AuthorizationGuard} from './authorization-transaction';
import {bookingScope,type PortalUser} from './partners';
import {localInstant,productTimezone} from './product-rules';
import {strictCountDate} from './statistics-period';
import {fulfillmentStates,fulfillmentClosed,type FulfillmentState} from './fulfillment-types';
const db=()=>{if(!env.DB)throw new AppError('데이터베이스 연결이 필요합니다.',503);return env.DB};
const text=(v:unknown,max:number,label:string,required=false)=>{if(typeof v!=='string'||v.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v))throw new AppError(label+' 형식·길이를 확인해 주세요.');const out=v.trim().normalize('NFC');if(required&&out.length<2)throw new AppError(label+'를2자 이상 입력해 주세요.');return out};
const id=(v:unknown)=>{if(typeof v!=='string'||!/^[-A-Za-z0-9_]{1,80}$/.test(v))throw new AppError('예약 ID를 확인해 주세요.');return v};
const version=(v:unknown)=>{if(!Number.isSafeInteger(v)||Number(v)<0)throw new AppError('예약·이용 결과 버전을 확인해 주세요.');return Number(v)};
type Document={state:FulfillmentState;occurredAt:number|null;timezone:string;publicNote:string;evidence:string;internalNote:string};
const empty=(timezone='Asia/Seoul'):Document=>({state:'UNRECORDED',occurredAt:null,timezone,publicNote:'',evidence:'',internalNote:''});
const publicDocument=(d:Document)=>({state:d.state,occurredAt:d.occurredAt,timezone:d.timezone,publicNote:d.publicNote});
function view(row:any,b:any,internal:boolean){const document:Document=row?JSON.parse(row.document):empty(JSON.parse(b.snapshot).timezone??'Asia/Seoul');return {...(internal?document:publicDocument(document)),revision:row?.revision??0,bookingVersion:row?.booking_version??null,needsReview:fulfillmentClosed(document.state)&&(row?.booking_version!==b.status_version||b.status!=='CONFIRMED'),updatedAt:row?.updated_at??null,...(internal?{updatedBy:row?.updated_by??null}:{})};}
export async function fulfillmentDetail(bookingValue:unknown,user:PortalUser,admin:boolean,internal:boolean,beforeValue:string|null=null){
 const bookingId=id(bookingValue),scope=await bookingScope(user,admin),before=beforeValue===null?null:version(Number(beforeValue));
 const [books,current,events]=await db().batch<any>([
  db().prepare('SELECT b.id,b.reference,b.status,b.status_version,b.service_date,b.snapshot FROM bookings b WHERE b.id=? AND '+scope.sql).bind(bookingId,...scope.args),
  db().prepare('SELECT * FROM booking_fulfillments WHERE booking_id=?').bind(bookingId),
  db().prepare('SELECT * FROM booking_fulfillment_events WHERE booking_id=?'+(before===null?'':' AND revision<?')+' ORDER BY revision DESC LIMIT 51').bind(bookingId,...(before===null?[]:[before]))
 ]);const b=books.results[0];if(!b)throw new AppError('예약을 찾을 수 없습니다.',404);const rows=events.results.slice(0,50);
 return {booking:{id:b.id,reference:b.reference,status:b.status,statusVersion:b.status_version,serviceDate:b.service_date,timezone:JSON.parse(b.snapshot).timezone??'Asia/Seoul'},record:view(current.results[0],b,internal),history:rows.map(e=>{const a:Document=JSON.parse(e.after_json),z:Document=JSON.parse(e.before_json);return{id:e.id,revision:e.revision,bookingVersion:e.booking_version,operation:e.operation,before:internal?z:publicDocument(z),after:internal?a:publicDocument(a),createdAt:e.created_at,...(internal?{actor:e.actor,actorName:e.actor_name,reason:e.reason}:{})}}),nextBeforeRevision:events.results.length>50?rows.at(-1).revision:null};
}
async function replay(actor:string,key:string,fp:string){const r=await db().prepare('SELECT booking_id,revision,fingerprint FROM booking_fulfillment_events WHERE actor=? AND request_key=?').bind(actor,key).first<any>();if(!r)return null;if(r.fingerprint!==fp)throw new AppError('같은 요청 키의 이용 결과 내용이 다릅니다.',409);return {bookingId:r.booking_id,savedRevision:r.revision,replayed:true}}
export async function editFulfillment(input:any,user:PortalUser,authorization:AuthorizationGuard){
 const bookingId=id(input.bookingId),bookingVersion=version(input.bookingVersion),revision=version(input.revision),op=input.op,state=input.state as FulfillmentState,key=text(input.requestKey,100,'요청 키'),reason=text(input.reason,500,'처리·정정 사유',true),publicNote=text(input.publicNote,1000,'파트너 안내',true),evidence=text(input.evidence,2000,'확인 근거',op!=='reset'),internalNote=text(input.internalNote,2000,'내부 메모');
 if(!['record','correct','reset'].includes(op)||!fulfillmentStates.includes(state)||key.length<8||/\s/.test(key)||input.reviewed!==true||op==='reset'&&state!=='UNRECORDED'||op!=='reset'&&state==='UNRECORDED')throw new AppError('이용 결과·작업·검토 동의를 확인해 주세요.');
 const occurrence={occurredOn:input.occurredOn??'',occurredTime:input.occurredTime??''};if(op==='reset'&&(occurrence.occurredOn||occurrence.occurredTime))throw new AppError('미기록으로 되돌릴 때 이용 시각을 비워 주세요.');
 const fp=await digest({bookingId,bookingVersion,revision,op,state,key,reason,publicNote,evidence,internalNote,...occurrence,reviewed:true}),again=await replay(user.userId,key,fp);if(again)return again;
 const [books,current]=await db().batch<any>([db().prepare('SELECT * FROM bookings WHERE id=?').bind(bookingId),db().prepare('SELECT * FROM booking_fulfillments WHERE booking_id=?').bind(bookingId)]),b=books.results[0],old=current.results[0];if(!b)throw new AppError('예약을 찾을 수 없습니다.',404);if(b.status_version!==bookingVersion||(old?.revision??0)!==revision)throw new AppError('예약 또는 이용 결과가 변경되었습니다. 다시 조회해 주세요.',409);
 const prior:Document=old?JSON.parse(old.document):empty(JSON.parse(b.snapshot).timezone??'Asia/Seoul');if(op==='record'&&fulfillmentClosed(prior.state)||op!=='record'&&!fulfillmentClosed(prior.state))throw new AppError('현재 이용 결과에 맞는 기록·정정 작업을 선택해 주세요.',409);
 const snapshot=JSON.parse(b.snapshot),timezone=productTimezone(snapshot.timezone??'Asia/Seoul'),now=Date.now();let occurredAt:number|null=null;
 if(op!=='reset'){
  if(b.status!=='CONFIRMED')throw new AppError('확정 예약만 서비스 완료·No Show를 기록할 수 있습니다.',409);
  try{strictCountDate(occurrence.occurredOn)}catch{throw new AppError('실제 이용 결과 날짜를 확인해 주세요.')}
  if(typeof occurrence.occurredTime!=='string'||!/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(occurrence.occurredTime))throw new AppError('실제 이용 결과 시·분·초를 확인해 주세요.');
  occurredAt=localInstant(occurrence.occurredOn,occurrence.occurredTime.slice(0,5),timezone)+Number(occurrence.occurredTime.slice(6)||0)*1000;
  const start=snapshot.selection?.start??'00:00',serviceStart=localInstant(b.service_date,start,timezone);
  if(occurredAt>now||occurredAt<serviceStart)throw new AppError('실제 이용 결과는 예약된 서비스 시작 이후, 현재 시각 이전이어야 합니다.',409);
 }
 const after:Document={state,occurredAt,timezone,publicNote,evidence,internalNote},next=revision+1,marker=crypto.randomUUID();
 // The reservation and fulfillment revisions, outstanding requests and current
 // staff role are asserted in the same transaction as outcome+immutable audit.
 const guard="EXISTS(SELECT 1 FROM bookings WHERE id=? AND status_version=?"+(op==='reset'?'':" AND status='CONFIRMED'")+") AND COALESCE((SELECT revision FROM booking_fulfillments WHERE booking_id=?),0)=? AND NOT EXISTS(SELECT 1 FROM cancellation_requests WHERE booking_id=? AND status IN ('PENDING','AWAITING_CONSENT','CONSENTED')) AND NOT EXISTS(SELECT 1 FROM change_requests WHERE booking_id=? AND status IN ('PENDING','AWAITING_CONSENT','CONSENTED'))"+(state==='NO_SHOW'?' AND '+unusedTicketsSql('?'):'');
 try{await authorizedBatch(db(),[
  db().prepare('INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN '+guard+' THEN 1 ELSE 0 END').bind(marker,bookingId,bookingVersion,bookingId,revision,bookingId,bookingId,...(state==='NO_SHOW'?[bookingId,bookingId]:[])),
  db().prepare('INSERT INTO booking_fulfillments(booking_id,revision,booking_version,state,occurred_at,document,updated_at,updated_by) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(booking_id) DO UPDATE SET revision=excluded.revision,booking_version=excluded.booking_version,state=excluded.state,occurred_at=excluded.occurred_at,document=excluded.document,updated_at=excluded.updated_at,updated_by=excluded.updated_by').bind(bookingId,next,bookingVersion,state,occurredAt,JSON.stringify(after),now,user.userId),
  db().prepare('INSERT INTO booking_fulfillment_events(id,booking_id,revision,booking_version,operation,actor,actor_name,request_key,fingerprint,reason,before_json,after_json,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),bookingId,next,bookingVersion,op,user.userId,user.displayName||user.email,key,fp,reason,JSON.stringify(prior),JSON.stringify(after),now),
  db().prepare('DELETE FROM mutation_guards WHERE id=?').bind(marker)
 ],authorization)}catch(e){const saved=await replay(user.userId,key,fp);if(saved)return saved;if(e instanceof AppError)throw e;if(/mutation_guard_valid|UNIQUE/.test(String(e)))throw new AppError('예약·이용 결과·요청 또는 직원 권한이 변경되었습니다. 다시 조회해 주세요.',409);throw e}
 return {bookingId,savedRevision:next,replayed:false};
}
