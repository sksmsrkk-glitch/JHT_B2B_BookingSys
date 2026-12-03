import {authorizedBatch,authorizedRun,type AuthorizationGuard} from './authorization-transaction';
import {env} from 'cloudflare:workers';
import {AppError,clean,digest} from './booking-logic';
import {staffAccess,permits,staffPermissionGuard} from './staff-access';
import {isPlatformAdmin} from './access';
import {currentAgreementRequirements,prepareAgreementIntake,agreementConsentStatements,andAgreementGuards,assertAgreementGuard} from './agreement-source';
import {AgreementError,agreementId,normalizeAgreementBundle,normalizeAgreementAcceptance,agreementFingerprint} from './agreement-core';
export type PortalUser={userId:string;email:string;displayName?:string};
const db=()=>{if(!env.DB)throw new AppError('데이터베이스 연결이 필요합니다.',503);return env.DB};
const emailOf=(v:unknown)=>clean(v,160).toLowerCase();
const validEmail=(v:string)=>/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(v);
const accountView=(r:any)=>({id:r.id,name:r.name,email:r.email,role:r.role,code:r.code,status:r.status,slot:r.slot,linked:!!r.user_id,inviteExpiresAt:r.invite_expires_at,createdAt:r.created_at});
export async function partnerContext(user:PortalUser|null,admin=false):Promise<any>{
 if(!user)return {kind:'ANONYMOUS',canBook:false};
 if(admin&&isPlatformAdmin(user))return {kind:'ADMIN',canBook:true};
 const a=await db().prepare('SELECT * FROM partner_accounts WHERE user_id=?').bind(user.userId).first<any>();
 if(!a)return admin?{kind:'ADMIN',canBook:true}:{kind:'NONE',canBook:false};
 const g=await db().prepare('SELECT * FROM partner_agencies WHERE id=?').bind(a.agency_id).first<any>();
 return {kind:'MEMBER',canBook:g?.status==='APPROVED'&&a.status==='ACTIVE',account:{...accountView(a),code:g?.status==='APPROVED'?a.code:''},agency:{id:g.id,code:g.code,name:g.name,country:g.country,businessNumber:g.business_number,website:g.website,phone:g.phone,status:g.status,reason:g.reason,revision:g.revision,createdAt:g.created_at}};
}
export async function requirePartner(user:PortalUser,admin=false){const c=await partnerContext(user,admin);if(!c.canBook)throw new AppError('파트너 가입과 업체 승인이 필요합니다. 파트너 계정 화면을 확인해 주세요.',403);return c;}
export async function bookingScope(user:PortalUser,admin=false,alias='b'){
 if(admin)return {sql:'1=1',args:[] as any[]};
 const c=await partnerContext(user);if(c.kind!=='MEMBER'){const staff=await staffAccess(user);if(staff.internal&&(permits(staff,'bookings.read')||permits(staff,'bookings.create')))return {sql:`${alias}.owner_id=?`,args:[user.userId]};}
 if(!c.canBook)throw new AppError('파트너 가입과 업체 승인이 필요합니다.',403);const master=c.account.role==='MASTER';
 return {sql:master?`(${alias}.agency_id=? OR (${alias}.agency_id IS NULL AND ${alias}.owner_id=?))`:`(${alias}.owner_id=? AND (${alias}.agency_id=? OR ${alias}.agency_id IS NULL))`,args:master?[c.agency.id,user.userId]:[user.userId,c.agency.id]};
}
export function activePartnerGuard(c:any,userId:string){return c.kind==='ADMIN'?staffPermissionGuard(userId,'bookings.create'):{sql:"EXISTS(SELECT 1 FROM partner_accounts pa JOIN partner_agencies pg ON pg.id=pa.agency_id WHERE pa.id=? AND pa.user_id=? AND pa.agency_id=? AND pa.role=? AND pa.status='ACTIVE' AND pg.status='APPROVED')",args:[c.account.id,userId,c.agency.id,c.account.role]};}
export async function applyAgency(input:any,user:PortalUser){
 const name=clean(input.companyName,150),contactName=clean(input.contactName,80),country=clean(input.country,80),phone=clean(input.phone,80),website=clean(input.website,300),businessNumber=clean(input.businessNumber,80),email=emailOf(user.email);
 if(name.length<2||contactName.length<2||!country||!phone||!validEmail(email))throw new AppError('업체명·국가·담당자·전화번호를 확인해 주세요.');
 if(website){let u;try{u=new URL(website)}catch{throw new AppError('웹사이트는 HTTPS 주소를 입력해 주세요.')}if(u.protocol!=='https:'||u.username||u.password)throw new AppError('웹사이트는 HTTPS 주소를 입력해 주세요.');}
 const requestKey=input.applicationRequestKey===undefined?'':agreementId(input.applicationRequestKey,'applicationRequestKey'),form={name,contactName,country,phone,website,businessNumber,email};
 const account=async()=>{const rows=(await db().prepare('SELECT * FROM partner_accounts WHERE user_id=? OR email=?').bind(user.userId,email).all<any>()).results;if(rows.length>1)throw new AppError('이미 계정이 등록되어 있거나 초대된 이메일입니다.',409);return rows[0]??null;};
 const recover=async()=>{if(!requestKey)return null;const current=await account();if(!current||current.user_id!==user.userId||current.role!=='MASTER')return null;
  const old=await db().prepare("SELECT requirements,document FROM agreement_consents WHERE target_kind='APPLICATION' AND target_id=? AND subject=? AND json_extract(document,'$.contextId')=? ORDER BY target_revision DESC LIMIT 1").bind(current.agency_id,user.userId,requestKey).first<any>();if(!old)return null;
  const requirements=normalizeAgreementBundle(JSON.parse(old.requirements),'APPLICATION'),accepted=normalizeAgreementAcceptance(input.agreementAcceptance,requirements),fingerprint=await digest({...form,...agreementFingerprint(accepted)});
  if(JSON.parse(old.document).submissionFingerprint!==fingerprint)throw new AgreementError('AGREEMENT_REQUEST_CONFLICT',409);return {...await partnerContext(user),replayed:true};
 };
 const replayed=await recover();if(replayed)return replayed;
 const existing=await account();if(existing&&(existing.user_id!==user.userId||existing.role!=='MASTER'||existing.status!=='ACTIVE'))throw new AppError('이미 계정이 등록되어 있거나 초대된 이메일입니다.',409);
 const requirements=await currentAgreementRequirements('APPLICATION');if(requirements.documents.length&&!requestKey)throw new AgreementError('AGREEMENT_CONTEXT_REQUIRED');
 const agreement=await prepareAgreementIntake(requirements,input.agreementAcceptance,user.userId,requestKey||crypto.randomUUID()),fingerprint=await digest({...form,...agreement.fingerprint});
 if(existing){const g=await db().prepare('SELECT * FROM partner_agencies WHERE id=?').bind(existing.agency_id).first<any>();if(!g||g.status!=='REJECTED')throw new AppError('이미 가입 신청이 접수되어 있습니다.',409);
  const now=Date.now(),guard=andAgreementGuards(agreement.guard,{sql:"EXISTS(SELECT 1 FROM partner_agencies g JOIN partner_accounts a ON a.agency_id=g.id WHERE g.id=? AND g.applicant_id=? AND g.status='REJECTED' AND g.revision=? AND a.id=? AND a.user_id=? AND a.role='MASTER' AND a.status='ACTIVE')",args:[g.id,user.userId,g.revision,existing.id,user.userId]});
  try{await authorizedBatch(db(),[
   db().prepare("UPDATE partner_agencies SET name=?,country=?,business_number=?,website=?,phone=?,status='PENDING',reason='',revision=revision+1,updated_at=? WHERE id=?").bind(name,country,businessNumber,website,phone,now,g.id),
   db().prepare('UPDATE partner_accounts SET name=?,updated_at=? WHERE id=?').bind(contactName,now,existing.id),
   db().prepare("INSERT INTO partner_events VALUES(?,?,?,'APPLICATION_RESUBMITTED',?,'',?)").bind(crypto.randomUUID(),g.id,existing.id,user.userId,now),
   ...agreementConsentStatements(agreement,'APPLICATION',g.id,g.revision+1,fingerprint)
  ],guard);}catch(error){const again=await recover();if(again)return again;await assertAgreementGuard(agreement.guard);if(error instanceof AppError)throw error;throw new AppError('가입 신청 상태가 변경되었습니다.',409);}
  return partnerContext(user);
 }
 const id=crypto.randomUUID(),aid=crypto.randomUUID(),code='JHT-'+id.slice(0,8).toUpperCase(),now=Date.now();
 try{await authorizedBatch(db(),[
  db().prepare("INSERT INTO partner_agencies(id,code,name,country,business_number,website,phone,applicant_id,status,reason,revision,created_at,updated_at,reviewed_by) VALUES(?,?,?,?,?,?,?,?,'PENDING','',1,?,?,'')").bind(id,code,name,country,businessNumber,website,phone,user.userId,now,now),
  db().prepare("INSERT INTO partner_accounts(id,agency_id,user_id,email,name,role,code,slot,status,invite_hash,invite_expires_at,request_key,created_at,updated_at) VALUES(?,?,?,?,?,'MASTER',?,0,'ACTIVE','',0,'application',?,?)").bind(aid,id,user.userId,email,contactName,code+'-M',now,now),
  db().prepare("INSERT INTO partner_events VALUES(?,?,?,'APPLICATION',?,'',?)").bind(crypto.randomUUID(),id,aid,user.userId,now),
  ...agreementConsentStatements(agreement,'APPLICATION',id,1,fingerprint)
 ],andAgreementGuards(agreement.guard,{sql:'NOT EXISTS(SELECT 1 FROM partner_accounts WHERE user_id=? OR email=?)',args:[user.userId,email]}))}catch(error){const again=await recover();if(again)return again;await assertAgreementGuard(agreement.guard);if(error instanceof AgreementError)throw error;if(agreement.items.length&&!await account())throw new AgreementError('AGREEMENT_UNAVAILABLE',503);throw new AppError('이미 접수된 가입 신청 또는 이메일입니다. 계정 화면을 새로고침해 주세요.',409)}
 return partnerContext(user);
}
export async function listAgencies(){const agencies=(await db().prepare("SELECT g.*,a.name AS contact_name,a.email AS contact_email,a.code AS master_code,(SELECT COUNT(*) FROM partner_accounts s WHERE s.agency_id=g.id AND s.role='SUB') AS sub_count FROM partner_agencies g JOIN partner_accounts a ON a.agency_id=g.id AND a.role='MASTER' ORDER BY g.created_at DESC").all<any>()).results;return {agencies};}
export async function reviewAgency(input:any,actor:PortalUser,authorization?:AuthorizationGuard){
 const id=clean(input.agencyId,80),target=clean(input.status,30),reason=clean(input.reason,1000),revision=input.revision;
 if(!Number.isSafeInteger(revision)||!['APPROVED','REJECTED','SUSPENDED'].includes(target)||target!=='APPROVED'&&reason.length<2)throw new AppError('변경 상태·버전·처리 사유를 확인해 주세요.');
 const g=await db().prepare('SELECT * FROM partner_agencies WHERE id=?').bind(id).first<any>();if(!g)throw new AppError('업체를 찾을 수 없습니다.',404);
 const allowed:any={PENDING:['APPROVED','REJECTED'],APPROVED:['SUSPENDED'],SUSPENDED:['APPROVED'],REJECTED:[]};if(g.revision!==revision||!allowed[g.status]?.includes(target))throw new AppError('가입 신청 상태가 변경되었거나 허용되지 않는 전환입니다.',409);
 const e=crypto.randomUUID(),now=Date.now();
 await authorizedBatch(db(),[
  db().prepare("INSERT INTO partner_events(id,agency_id,account_id,operation,actor,reason,created_at) SELECT ?,id,'',?,?,?,? FROM partner_agencies WHERE id=? AND revision=? AND status=?").bind(e,target,actor.email,reason,now,id,revision,g.status),
  db().prepare('UPDATE partner_agencies SET status=?,reason=?,revision=revision+1,updated_at=?,reviewed_by=? WHERE id=? AND revision=? AND EXISTS(SELECT 1 FROM partner_events WHERE id=?)').bind(target,reason,now,actor.email,id,revision,e),
  db().prepare("UPDATE bookings SET agency_id=?,agent_account_id=(SELECT a.id FROM partner_accounts a WHERE a.user_id=bookings.owner_id AND a.agency_id=?) WHERE agency_id IS NULL AND owner_id IN (SELECT user_id FROM partner_accounts WHERE agency_id=? AND user_id IS NOT NULL) AND EXISTS(SELECT 1 FROM partner_events WHERE id=?) AND EXISTS(SELECT 1 FROM partner_agencies WHERE id=? AND status='APPROVED')").bind(id,id,id,e,id),
  db().prepare("UPDATE orders SET agency_id=?,agent_account_id=(SELECT a.id FROM partner_accounts a WHERE a.user_id=orders.owner_id AND a.agency_id=?) WHERE agency_id IS NULL AND owner_id IN (SELECT user_id FROM partner_accounts WHERE agency_id=? AND user_id IS NOT NULL) AND EXISTS(SELECT 1 FROM partner_events WHERE id=?) AND EXISTS(SELECT 1 FROM partner_agencies WHERE id=? AND status='APPROVED')").bind(id,id,id,e,id)
 ],authorization);
 if(!await db().prepare('SELECT id FROM partner_events WHERE id=?').bind(e).first())throw new AppError('다른 관리자가 먼저 처리했습니다.',409);
 return listAgencies();
}
async function masterContext(user:PortalUser){const c=await requirePartner(user);if(c.account.role!=='MASTER')throw new AppError('Master 계정 권한이 필요합니다.',403);return c;}
export async function partnerTeam(user:PortalUser){
 const c=await masterContext(user),guard=activePartnerGuard(c,user.userId),database=db();
 // Team rows and current Master authority use the same read transaction.
 const [rows,authority]=await database.batch<any>([
  database.prepare("SELECT * FROM partner_accounts WHERE agency_id=? AND role='SUB' AND "+guard.sql+' ORDER BY slot').bind(c.agency.id,...guard.args),
  database.prepare('SELECT 1 AS allowed WHERE '+guard.sql).bind(...guard.args)
 ]);
 if(!authority.results.length)throw new AppError('Master 계정 권한이 필요합니다.',403);
 const members=rows.results.map(accountView);return {agency:c.agency,master:c.account,members,limit:20,used:members.length};
}
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(32))).map(x=>x.toString(16).padStart(2,'0')).join('');
export async function managePartnerTeam(input:any,user:PortalUser,origin:string){
 const c=await masterContext(user),op=clean(input.op,40),now=Date.now();
 if(op==='invite'){
  const email=emailOf(input.email),name=clean(input.name,80),key=clean(input.requestKey,100);if(!validEmail(email)||name.length<2||key.length<8)throw new AppError('초대 이메일·이름·중복 방지 키를 확인해 주세요.');
  const previous=await db().prepare('SELECT * FROM partner_accounts WHERE agency_id=? AND request_key=?').bind(c.agency.id,key).first<any>();if(previous){if(previous.email!==email||previous.name!==name)throw new AppError('중복 요청 내용이 다릅니다.',409);return {...await partnerTeam(user),replayed:true};}
  if(await db().prepare('SELECT id FROM partner_accounts WHERE email=?').bind(email).first())throw new AppError('이미 등록되거나 초대된 이메일입니다.',409);
  const raw=token(),hash=await digest(raw),id=crypto.randomUUID(),guard=activePartnerGuard(c,user.userId);
  const result=await db().prepare(`INSERT INTO partner_accounts(id,agency_id,user_id,email,name,role,code,slot,status,invite_hash,invite_expires_at,request_key,created_at,updated_at) SELECT ?,?,NULL,?,?,'SUB',?||printf('%02d',COALESCE(MAX(slot),0)+1),COALESCE(MAX(slot),0)+1,'INVITED',?,?,?,?,? FROM partner_accounts WHERE agency_id=? HAVING SUM(CASE WHEN role='SUB' THEN 1 ELSE 0 END)<20 AND ${guard.sql}`).bind(id,c.agency.id,email,name,c.agency.code+'-S',hash,now+7*86400000,key,now,now,c.agency.id,...guard.args).run();
  if(!result.meta.changes)throw new AppError('Sub ID는 최대 20개입니다. 계정 상태를 새로고침해 주세요.',409);
  return {...await partnerTeam(user),inviteUrl:origin+'/partner#invite='+raw,expiresAt:now+7*86400000};
 }
 const accountId=clean(input.accountId,80),a=await db().prepare("SELECT * FROM partner_accounts WHERE id=? AND agency_id=? AND role='SUB'").bind(accountId,c.agency.id).first<any>();if(!a)throw new AppError('Sub 계정을 찾을 수 없습니다.',404);
 const guard=activePartnerGuard(c,user.userId);
 if(op==='renew-invite'){
  if(a.status!=='INVITED'||a.user_id)throw new AppError('수락 전 초대만 다시 만들 수 있습니다.',409);const raw=token();const r=await db().prepare(`UPDATE partner_accounts SET invite_hash=?,invite_expires_at=?,updated_at=? WHERE id=? AND status='INVITED' AND user_id IS NULL AND invite_hash=? AND ${guard.sql}`).bind(await digest(raw),now+7*86400000,now,a.id,a.invite_hash,...guard.args).run();if(!r.meta.changes)throw new AppError('계정 상태가 변경되었습니다.',409);return {...await partnerTeam(user),inviteUrl:origin+'/partner#invite='+raw,expiresAt:now+7*86400000};
 }
 const target=clean(input.status,20);if(op!=='status'||!a.user_id||!['ACTIVE','SUSPENDED'].includes(target)||a.status===target)throw new AppError('변경할 계정 상태를 확인해 주세요.');
 const e=crypto.randomUUID();await db().batch([
  db().prepare(`INSERT INTO partner_events SELECT ?,agency_id,id,?,?,?,? FROM partner_accounts WHERE id=? AND status=? AND ${guard.sql}`).bind(e,target,user.userId,'Master 계정 처리',now,a.id,a.status,...guard.args),
  db().prepare('UPDATE partner_accounts SET status=?,updated_at=? WHERE id=? AND EXISTS(SELECT 1 FROM partner_events WHERE id=?)').bind(target,now,a.id,e)
 ]);if(!await db().prepare('SELECT id FROM partner_events WHERE id=?').bind(e).first())throw new AppError('계정 상태가 변경되었습니다.',409);return partnerTeam(user);
}
export async function acceptPartnerInvite(input:any,user:PortalUser){
 const raw=clean(input.token,100);if(!/^[a-f0-9]{64}$/.test(raw))throw new AppError('초대 링크를 확인해 주세요.');
 const hash=await digest(raw),a=await db().prepare("SELECT a.* FROM partner_accounts a JOIN partner_agencies g ON g.id=a.agency_id WHERE a.invite_hash=? AND a.status='INVITED' AND a.user_id IS NULL AND a.invite_expires_at>? AND g.status='APPROVED'").bind(hash,Date.now()).first<any>();
 if(!a||a.email!==emailOf(user.email))throw new AppError('초대가 만료되었거나 로그인 이메일이 초대받은 이메일과 다릅니다.',403);
 if(await db().prepare('SELECT id FROM partner_accounts WHERE user_id=?').bind(user.userId).first())throw new AppError('이미 파트너 계정이 연결되어 있습니다.',409);
 const now=Date.now();try{await db().batch([
  db().prepare("UPDATE partner_accounts SET user_id=?,status='ACTIVE',invite_hash='',invite_expires_at=0,updated_at=? WHERE id=? AND user_id IS NULL AND status='INVITED' AND invite_hash=? AND invite_expires_at>? AND EXISTS(SELECT 1 FROM partner_agencies WHERE id=agency_id AND status='APPROVED')").bind(user.userId,now,a.id,hash,now),
  db().prepare("UPDATE bookings SET agency_id=?,agent_account_id=? WHERE owner_id=? AND agency_id IS NULL AND EXISTS(SELECT 1 FROM partner_accounts WHERE id=? AND user_id=? AND status='ACTIVE')").bind(a.agency_id,a.id,user.userId,a.id,user.userId),
  db().prepare("UPDATE orders SET agency_id=?,agent_account_id=? WHERE owner_id=? AND agency_id IS NULL AND EXISTS(SELECT 1 FROM partner_accounts WHERE id=? AND user_id=? AND status='ACTIVE')").bind(a.agency_id,a.id,user.userId,a.id,user.userId)
 ])}catch{throw new AppError('초대를 수락하지 못했습니다. 계정 연결 상태를 확인해 주세요.',409)}
 const c=await partnerContext(user);if(!c.canBook)throw new AppError('초대 상태가 변경되었습니다.',409);return c;
}
