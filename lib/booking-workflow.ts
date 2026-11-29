import {env} from 'cloudflare:workers';
import {AppError,digest} from './booking-logic';
import {authorizedBatch,type AuthorizationGuard} from './authorization-transaction';
import {dateValue} from './commerce';
import type {PortalUser} from './partners';
import {emptyWorkflow,pendingParties,workflowStates,workflowView,type WorkflowDocument} from './booking-workflow-types';
const db=()=>{if(!env.DB)throw new AppError('데이터베이스 연결이 필요합니다.',503);return env.DB};
const rootIds=()=>String(env.ADMIN_USER_IDS??'').split(',').map(v=>v.trim()).filter(Boolean);
const eligible="sa.status='ACTIVE' AND sr.status='ACTIVE' AND sa.user_id IS NOT NULL AND EXISTS(SELECT 1 FROM json_each(sr.permissions) p WHERE p.value='operations.write')";
const activeOperator="(EXISTS(SELECT 1 FROM configured_roots cr WHERE cr.user_id=w.operator_id) OR EXISTS(SELECT 1 FROM staff_accounts sa JOIN staff_roles sr ON sr.id=sa.role_id WHERE sa.user_id=w.operator_id AND "+eligible+'))';
const needsReview='(w.reviewed_booking_version IS NULL OR w.reviewed_booking_version<>b.status_version)';
const effective="(CASE WHEN COALESCE(w.state,'OPEN')='DONE' AND "+needsReview+" THEN 'OPEN' ELSE COALESCE(w.state,'OPEN') END)";
const text=(v:unknown,max:number,label:string)=>{if(typeof v!=='string'||v.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v))throw new AppError(label+' 형식·길이를 확인해 주세요.');return v.trim().normalize('NFC')};
const id=(v:unknown,label='ID')=>{const s=text(v,160,label);if(!s||/[\s\u0000-\u001f]/.test(s))throw new AppError(label+'를 확인해 주세요.');return s};
const version=(v:unknown)=>{if(!Number.isSafeInteger(v)||Number(v)<0)throw new AppError('업무·예약 버전을 확인해 주세요.');return Number(v)};
const asRecord=(row:any,bookingVersion:number,now=Date.now())=>({revision:row?.revision??0,updatedAt:row?.updated_at??null,updatedBy:row?.updated_by??null,...workflowView(row?.document?JSON.parse(row.document):emptyWorkflow(),bookingVersion,now)});
export async function workflowForBooking(bookingId:string,bookingVersion:number){const r=await db().prepare('SELECT * FROM booking_workflows WHERE booking_id=?').bind(bookingId).first<any>();return asRecord(r,bookingVersion)}
export async function workflowChoices(user:PortalUser){
 const rows=await db().prepare('SELECT sa.user_id AS userId,sa.name FROM staff_accounts sa JOIN staff_roles sr ON sr.id=sa.role_id WHERE '+eligible+' ORDER BY sa.name,sa.user_id LIMIT 2000').all<any>();
 const roots=rootIds().map((userId,i)=>({userId,name:userId===user.userId?(user.displayName||'사이트 소유자'):'사이트 소유자 '+(i+1)}));
 return {operators:[...roots,...rows.results.filter(r=>!roots.some(x=>x.userId===r.userId))]};
}
export async function workflowDetail(params:URLSearchParams){
 const bookingId=id(params.get('bookingId'),'예약 ID'),before=params.get('beforeRevision'),cursor=before===null?null:version(Number(before));
 const statements=[db().prepare('SELECT id,reference,status,status_version,service_date,product_title FROM bookings WHERE id=?').bind(bookingId),db().prepare('SELECT * FROM booking_workflows WHERE booking_id=?').bind(bookingId),db().prepare('SELECT * FROM booking_workflow_events WHERE booking_id=?'+(cursor===null?'':' AND revision<?')+' ORDER BY revision DESC LIMIT 51').bind(bookingId,...(cursor===null?[]:[cursor]))];
 const [b,w,events]=await db().batch<any>(statements),booking=b.results[0];if(!booking)throw new AppError('예약을 찾을 수 없습니다.',404);const rows=events.results.slice(0,50);
 return {booking:{id:booking.id,reference:booking.reference,status:booking.status,statusVersion:booking.status_version,serviceDate:booking.service_date,productTitle:booking.product_title},record:asRecord(w.results[0],booking.status_version),history:rows.map(e=>({id:e.id,revision:e.revision,bookingVersion:e.booking_version,actor:e.actor,actorName:e.actor_name,reason:e.reason,before:JSON.parse(e.before_json),after:JSON.parse(e.after_json),createdAt:e.created_at})),nextBeforeRevision:events.results.length>50?rows.at(-1).revision:null};
}
const literalLike=(v:string)=>'%'+v.replace(/[\\%_]/g,'\\$&')+'%';
export async function workflowBoard(params:URLSearchParams,user:PortalUser){
 const now=Date.now(),page=Number(params.get('page')||1),state=params.get('state')||'PENDING',pendingParty=params.get('pendingParty')||'ALL',assigneeMode=params.get('assigneeMode')||'ALL',due=params.get('due')||'ALL',dateBasis=params.get('dateBasis')||'SERVICE',status=params.get('bookingStatus')||'',review=params.get('needsReview')||'',q=text(params.get('q')??'',100,'업무 검색'),marker=text(params.get('marker')??'',40,'표식'),operatorId=params.get('operatorId')||'',from=params.get('from')||'',to=params.get('to')||'';
 if(!Number.isSafeInteger(page)||page<1||page>100000||!['ALL','PENDING',...Object.keys(workflowStates)].includes(state)||!['ALL','UNRECORDED',...Object.keys(pendingParties)].includes(pendingParty)||!['ALL','MINE','UNASSIGNED','ASSIGNEE','INACTIVE'].includes(assigneeMode)||!['ALL','OVERDUE','TODAY','UNDATED'].includes(due)||!['SERVICE','BOOKED'].includes(dateBasis)||status&&!['REQUESTED','CONFIRMED','CANCELLED','REJECTED'].includes(status)||review&&!['true','false'].includes(review)||!!from!==!!to)throw new AppError('업무 조회 조건을 확인해 주세요.');
 const clauses=['1=1'],args:any[]=[];if(from){dateValue(from);dateValue(to);if(to<from||(Date.parse(to)-Date.parse(from))/86400000>365)throw new AppError('조회 기간은 최대 366일입니다.');if(dateBasis==='SERVICE'){clauses.push('b.service_date>=? AND b.service_date<=?');args.push(from,to)}else{clauses.push('b.created_at>=? AND b.created_at<?');args.push(Date.parse(from+'T00:00:00+09:00'),Date.parse(to+'T00:00:00+09:00')+86400000)}}
 if(state==='PENDING')clauses.push(effective+"<>'DONE'");else if(state!=='ALL'){clauses.push(effective+'=?');args.push(state)}
 if(pendingParty!=='ALL'){clauses.push("COALESCE(json_extract(w.document,'$.pendingParty'),'UNRECORDED')=?");args.push(pendingParty)}
 if(status){clauses.push('b.status=?');args.push(status)}if(review)clauses.push(needsReview+(review==='true'?'':'=0'));
 if(assigneeMode==='UNASSIGNED')clauses.push("COALESCE(w.operator_id,'')=''");
 if(assigneeMode==='INACTIVE')clauses.push("COALESCE(w.operator_id,'')<>'' AND NOT "+activeOperator);
 if(['MINE','ASSIGNEE'].includes(assigneeMode)){clauses.push('w.operator_id=?');args.push(assigneeMode==='MINE'?user.userId:id(operatorId,'담당 OP'))}
 if(marker){clauses.push("EXISTS(SELECT 1 FROM json_each(w.document,'$.markers') m WHERE m.value=?)");args.push(marker)}
 if(q){clauses.push("(b.reference LIKE ? ESCAPE '\\' OR b.product_title LIKE ? ESCAPE '\\' OR b.partner_reference LIKE ? ESCAPE '\\' OR pa.name LIKE ? ESCAPE '\\' OR json_extract(w.document,'$.note') LIKE ? ESCAPE '\\' OR json_extract(w.document,'$.nextAction') LIKE ? ESCAPE '\\' OR json_extract(w.document,'$.holdReason') LIKE ? ESCAPE '\\')");args.push(...Array(7).fill(literalLike(q)))}
 const kDay=new Date(now+9*3600000).toISOString().slice(0,10),dayStart=Date.parse(kDay+'T00:00:00+09:00');
 if(due==='OVERDUE'){clauses.push(effective+"<>'DONE' AND w.due_at<?");args.push(now)}if(due==='TODAY'){clauses.push(effective+"<>'DONE' AND w.due_at>=? AND w.due_at<?");args.push(dayStart,dayStart+86400000)}if(due==='UNDATED')clauses.push('w.due_at IS NULL');
 const join=' FROM bookings b LEFT JOIN booking_workflows w ON w.booking_id=b.id LEFT JOIN partner_agencies pa ON pa.id=b.agency_id WHERE '+clauses.join(' AND '),prefix='WITH configured_roots AS(SELECT value AS user_id FROM json_each(?)) ',common=[JSON.stringify(rootIds()),...args];
 const [count,rows,stats]=await db().batch<any>([
  db().prepare(prefix+'SELECT COUNT(*) AS total'+join).bind(...common),
  db().prepare(prefix+'SELECT b.id,b.reference,b.status,b.status_version,b.service_date,b.product_title,b.travelers,b.created_at,pa.name AS agency_name,w.revision,w.document,w.updated_at,w.updated_by,'+activeOperator+' AS operator_active'+join+" ORDER BY CASE WHEN "+effective+"='DONE' THEN 1 ELSE 0 END,CASE WHEN w.due_at IS NULL THEN 1 ELSE 0 END,w.due_at,b.service_date,b.created_at,b.id LIMIT 50 OFFSET ?").bind(...common,(page-1)*50),
  db().prepare(prefix+"SELECT COUNT(*) AS total,COALESCE(SUM("+effective+"<>'DONE'),0) AS pending,COALESCE(SUM("+effective+"='ON_HOLD'),0) AS onHold,COALESCE(SUM("+effective+"<>'DONE' AND w.due_at<?),0) AS overdue,COALESCE(SUM(COALESCE(w.operator_id,'')=''),0) AS unassigned,COALESCE(SUM("+needsReview+'),0) AS needsReview'+join).bind(JSON.stringify(rootIds()),now,...args)
 ]);
 return{page,pageSize:50,total:count.results[0].total,asOf:now,timezone:'Asia/Seoul',summary:stats.results[0],rows:rows.results.map(r=>({id:r.id,reference:r.reference,status:r.status,bookingVersion:r.status_version,serviceDate:r.service_date,productTitle:r.product_title,travelers:r.travelers,createdAt:r.created_at,agencyName:r.agency_name??'',operatorActive:!!r.operator_active,record:asRecord(r,r.status_version,now)}))};
}
function normalize(input:any):Omit<WorkflowDocument,'operator'|'reviewedBookingVersion'>{
 if(!input||typeof input!=='object'||Array.isArray(input)||!Object.hasOwn(workflowStates,input.state))throw new AppError('업무 상태를 확인해 주세요.');
 if(!Object.hasOwn(pendingParties,input.pendingParty))throw new AppError('대기 대상을 선택해 주세요.');
 const note=text(input.note,5000,'내부 메모'),nextAction=text(input.nextAction,500,'다음 조치'),holdReason=text(input.holdReason,500,'보류 사유');
 if(!Array.isArray(input.markers)||input.markers.length>12)throw new AppError('표식은 최대 12개입니다.');const markers=input.markers.map((v:unknown)=>text(v,40,'표식'));if(markers.some((m:string)=>!m)||new Set(markers.map((m:string)=>m.normalize('NFKC').toLocaleLowerCase('en'))).size!==markers.length)throw new AppError('빈 표식이나 중복 표식은 사용할 수 없습니다.');
 if(input.dueAt!==null&&(!Number.isSafeInteger(input.dueAt)||input.dueAt<0||input.dueAt>253402268399999))throw new AppError('기한의 날짜·시각을 확인해 주세요.');
 if(input.state==='ON_HOLD'&&(holdReason.length<2||!nextAction))throw new AppError('보류 사유와 다음 조치를 입력해 주세요.');
 if(input.pendingParty!=='NONE'&&!nextAction)throw new AppError('대기 대상과 함께 다음 조치를 입력해 주세요.');
 if(input.state==='DONE'&&input.pendingParty!=='NONE')throw new AppError('대기 대상을 대기 없음으로 설정한 뒤 업무를 완료해 주세요.');
 return{pendingParty:input.pendingParty,state:input.state,note,markers,nextAction,holdReason,dueAt:input.dueAt};
}
async function replay(userId:string,key:string,fp:string){const e=await db().prepare('SELECT booking_id,revision,fingerprint FROM booking_workflow_events WHERE actor=? AND request_key=?').bind(userId,key).first<any>();if(!e)return null;if(e.fingerprint!==fp)throw new AppError('같은 요청 키의 업무 내용이 다릅니다.',409);return{bookingId:e.booking_id,savedRevision:e.revision,replayed:true}}
export async function editWorkflow(input:any,user:PortalUser,authorization:AuthorizationGuard){
 const bookingId=id(input.bookingId,'예약 ID'),revision=version(input.revision),bookingVersion=version(input.bookingVersion),key=id(input.requestKey,'요청 키'),reason=text(input.reason,500,'변경 사유'),operatorId=input.operatorId===''?'':id(input.operatorId,'담당 OP'),document=normalize(input.document);
 if(input.op!=='save'||key.length<8||reason.length<2||typeof input.reviewed!=='boolean')throw new AppError('업무 작업·변경 사유·예약 검토 설정을 확인해 주세요.');
 const fp=await digest({op:'save',bookingId,revision,bookingVersion,reason,operatorId,document,reviewed:input.reviewed}),again=await replay(user.userId,key,fp);if(again)return{...again,...await workflowDetail(new URLSearchParams({bookingId}))};
 try{
  const [br,wr]=await db().batch<any>([db().prepare('SELECT id,status_version FROM bookings WHERE id=?').bind(bookingId),db().prepare('SELECT * FROM booking_workflows WHERE booking_id=?').bind(bookingId)]),b=br.results[0],old=wr.results[0];if(!b)throw new AppError('예약을 찾을 수 없습니다.',404);if(b.status_version!==bookingVersion||(old?.revision??0)!==revision)throw new AppError('예약 또는 운영 업무가 변경되었습니다. 다시 조회해 주세요.',409);
  const prior:WorkflowDocument=old?JSON.parse(old.document):emptyWorkflow();let operator=operatorId===prior.operator?.userId?prior.operator:null,targetGuard='1=1',targetArgs:any[]=[];
  if(operatorId&&!operator){if(rootIds().includes(operatorId)){operator={userId:operatorId,name:operatorId===user.userId?(user.displayName||'사이트 소유자'):'사이트 소유자 '+(rootIds().indexOf(operatorId)+1)}}else{const s=await db().prepare('SELECT sa.id,sa.user_id,sa.name,sa.revision,sr.id AS role_id,sr.revision AS role_revision FROM staff_accounts sa JOIN staff_roles sr ON sr.id=sa.role_id WHERE sa.user_id=? AND '+eligible).bind(operatorId).first<any>();if(!s)throw new AppError('업무 편집 권한이 있는 활성 직원을 선택해 주세요.',409);operator={userId:s.user_id,name:s.name};targetGuard='EXISTS(SELECT 1 FROM staff_accounts sa JOIN staff_roles sr ON sr.id=sa.role_id WHERE sa.id=? AND sa.user_id=? AND sa.revision=? AND sr.id=? AND sr.revision=? AND '+eligible+')';targetArgs=[s.id,s.user_id,s.revision,s.role_id,s.role_revision]}}
  const after:WorkflowDocument={...document,operator,reviewedBookingVersion:input.reviewed?bookingVersion:prior.reviewedBookingVersion};if(after.state==='DONE'&&after.reviewedBookingVersion!==bookingVersion)throw new AppError('현재 예약 내용을 검토한 뒤 업무 완료를 기록해 주세요.',409);
  const now=Date.now(),assertion=crypto.randomUUID(),next=revision+1;
  await authorizedBatch(db(),[
   db().prepare('INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN EXISTS(SELECT 1 FROM bookings WHERE id=? AND status_version=?) AND COALESCE((SELECT revision FROM booking_workflows WHERE booking_id=?),0)=? AND '+targetGuard+' THEN 1 ELSE 0 END').bind(assertion,bookingId,bookingVersion,bookingId,revision,...targetArgs),
   db().prepare('INSERT INTO booking_workflows(booking_id,revision,operator_id,state,due_at,reviewed_booking_version,document,updated_at,updated_by) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(booking_id) DO UPDATE SET revision=excluded.revision,operator_id=excluded.operator_id,state=excluded.state,due_at=excluded.due_at,reviewed_booking_version=excluded.reviewed_booking_version,document=excluded.document,updated_at=excluded.updated_at,updated_by=excluded.updated_by').bind(bookingId,next,operatorId,after.state,after.dueAt,after.reviewedBookingVersion,JSON.stringify(after),now,user.userId),
   db().prepare('INSERT INTO booking_workflow_events(id,booking_id,revision,booking_version,actor,actor_name,request_key,fingerprint,reason,before_json,after_json,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),bookingId,next,bookingVersion,user.userId,user.displayName||user.email,key,fp,reason,JSON.stringify(prior),JSON.stringify(after),now),
   db().prepare('DELETE FROM mutation_guards WHERE id=?').bind(assertion)
  ],authorization);
  return{bookingId,savedRevision:next,replayed:false,...await workflowDetail(new URLSearchParams({bookingId}))};
 }catch(e){const done=await replay(user.userId,key,fp);if(done)return{...done,...await workflowDetail(new URLSearchParams({bookingId}))};if(e instanceof AppError)throw e;if(String(e).includes('mutation_guard_valid'))throw new AppError('예약·담당자 또는 운영 업무가 변경되었습니다. 다시 조회해 주세요.',409);throw e}
}
