import {getChatGPTUser} from '@/app/chatgpt-auth';
import {digest} from './booking-logic';
import {isPlatformAdmin} from './access';
import {staffAccess,permits,staffPermissionGuard,type StaffAccess} from './staff-access';
import {accessEmail,accessFields,accessId,accessRevision,accessText,normalizeSupportRequest,supportProfiles,type SupportProfile,ExternalAccessError} from './external-access-core';
import {accessSqlNow} from './external-access-sql';
import {externalDb as db,accessAnd,accessCondition,accessToken,accessReplay,commitAccess,accessRequestBody,accessHeaders,accessFailure,type AccessMutation} from './external-access-store';
import type {PortalUser} from './partners';

const subjectAvailable=(id:string)=>accessCondition("NOT EXISTS(SELECT 1 FROM staff_accounts WHERE user_id=?) AND NOT EXISTS(SELECT 1 FROM partner_accounts WHERE user_id=?) AND NOT EXISTS(SELECT 1 FROM vendor_accounts WHERE user_id=? AND status<>'REVOKED')",id,id,id);
function profilePermissions(row:any){
 let scopes:any;try{scopes=JSON.parse(row.scopes);}catch{throw new ExternalAccessError('INVALID_SOURCE',409);}
 if(!Array.isArray(scopes)||!scopes.length||scopes.length>3||new Set(scopes).size!==scopes.length||scopes.some(s=>!Object.hasOwn(supportProfiles,s)))throw new ExternalAccessError('INVALID_SOURCE',409);
 const permissions=[...new Set(scopes.flatMap((s:SupportProfile)=>supportProfiles[s]))].sort();if(JSON.stringify(permissions)!==row.permissions)throw new ExternalAccessError('INVALID_SOURCE',409);return permissions;
}
function within(access:StaffAccess,row:any){if(!access.root&&profilePermissions(row).some(p=>!permits(access,p)))throw new ExternalAccessError('GRANT_EXCEEDS_AUTHORITY',403);}
async function grant(id:string){const row=await db().prepare('SELECT * FROM support_grants WHERE id=?').bind(id).first<any>();if(!row)throw new ExternalAccessError('NOT_FOUND',404);return row;}
export async function supportGrantView(r:any){
 const now=Date.now(),view={id:r.id,email:r.email,name:r.name,scopes:JSON.parse(r.scopes),permissions:profilePermissions(r),startsAt:r.starts_at,expiresAt:r.expires_at,status:r.status,effectiveStatus:['PENDING','INVITED','ACTIVE'].includes(r.status)&&r.expires_at<=now?'EXPIRED':r.status==='ACTIVE'&&r.starts_at>now?'SCHEDULED':r.status,revision:r.revision,reason:r.reason,requestedBy:r.requested_by,approvedBy:r.approved_by,linked:!!r.user_id,createdAt:r.created_at,updatedAt:r.updated_at};
 return {...view,reviewHash:await digest(view)};
}
const scopeMetadata=Object.entries(supportProfiles).map(([id,permissions])=>({id,permissions,includesBookingPersonalData:id==='OPERATIONS'}));
async function supportOverview(params:URLSearchParams,access:StaffAccess,user:PortalUser){
 const guard=staffPermissionGuard(user.userId,'support.manage',access),status=params.get('status')||'',after=params.get('after')||'';
 if(status&&!['PENDING','INVITED','ACTIVE','REJECTED','REVOKED'].includes(status))throw new ExternalAccessError('INVALID_FILTER');
 let cursor:{at:number;id:string}|null=null;if(after)try{cursor=JSON.parse(after);if(!cursor||!Number.isSafeInteger(cursor.at)||cursor.at<0)throw Error();accessId(cursor.id);}catch{throw new ExternalAccessError('INVALID_FILTER');}
 const where=[guard.sql],args:any[]=[...guard.args];if(status){where.push('g.status=?');args.push(status);}if(cursor){where.push('(g.created_at<? OR (g.created_at=? AND g.id<?))');args.push(cursor.at,cursor.at,cursor.id);}
 const rows=(await db().prepare('SELECT g.* FROM support_grants g WHERE '+where.map(s=>'('+s+')').join(' AND ')+' ORDER BY g.created_at DESC,g.id DESC LIMIT 51').bind(...args).all<any>()).results,page=rows.slice(0,50),id=params.get('id');
 let detail:any=null;if(id){accessId(id);const found=await db().prepare('SELECT g.* FROM support_grants g WHERE g.id=? AND ('+guard.sql+')').bind(id,...guard.args).first<any>();if(!found)throw new ExternalAccessError('NOT_FOUND',404);const events=(await db().prepare("SELECT id,operation,actor,detail,created_at FROM external_access_events WHERE kind='SUPPORT' AND target_id=? AND ("+guard.sql+') ORDER BY created_at DESC,id DESC LIMIT 100').bind(id,...guard.args).all<any>()).results;detail={grant:await supportGrantView(found),events:events.map(e=>({...e,detail:JSON.parse(e.detail)}))};}
 return {grants:await Promise.all(page.map(supportGrantView)),profiles:scopeMetadata,ownerCanApprove:access.root,nextAfter:rows.length>50?JSON.stringify({at:page.at(-1)!.created_at,id:page.at(-1)!.id}):null,detail};
}
export async function mutateSupport(input:any,user:PortalUser,access:StaffAccess,origin:string){
 if(!permits(access,'support.manage'))throw new ExternalAccessError('FORBIDDEN',403);
 const op=input.op,key=accessId(input.requestKey),base=staffPermissionGuard(user.userId,'support.manage',access);
 if(!['request','approve','reject','revoke','renew-invite'].includes(op))throw new ExternalAccessError('INVALID_OPERATION');
 if(op==='request'){
  accessFields(input,['op','requestKey','email','name','reason','scopes','startsAt','durationMinutes']);
  const id='sg-'+await digest([user.userId,key]),m:AccessMutation={kind:'SUPPORT',operation:'REQUEST',target:id,actor:user.userId,key,payload:input},old=await accessReplay(m,base);if(old)return old;
  const {op:_,requestKey:__,...values}=input,v=normalizeSupportRequest(values);within(access,{scopes:JSON.stringify(v.scopes),permissions:JSON.stringify(v.permissions)});
  const scopeGuard=access.root?base:accessAnd(base,...v.permissions.map(p=>staffPermissionGuard(user.userId,p,access))),guard=accessAnd(scopeGuard,accessCondition("NOT EXISTS(SELECT 1 FROM support_grants WHERE email=? AND status IN ('PENDING','INVITED','ACTIVE') AND starts_at<? AND expires_at>?) AND (SELECT COUNT(*) FROM support_grants WHERE requested_by=? AND status='PENDING' AND expires_at>"+accessSqlNow+')<50',v.email,v.expiresAt,v.startsAt,user.userId));
  const now=Date.now(),result={id,revision:1};return commitAccess(m,guard,[db().prepare("INSERT INTO support_grants(id,email,name,permissions,scopes,starts_at,expires_at,status,user_id,invite_hash,revision,reason,requested_by,approved_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,'PENDING',NULL,'',1,?,?,'',?,?)").bind(id,v.email,v.name,JSON.stringify(v.permissions),JSON.stringify(v.scopes),v.startsAt,v.expiresAt,v.reason,user.userId,now,now)],{email:v.email,scopes:v.scopes,startsAt:v.startsAt,expiresAt:v.expiresAt},result,scopeGuard);
 }
 accessFields(input,['op','requestKey','id','revision','reviewed','reviewHash','reason']);const id=accessId(input.id),revision=accessRevision(input.revision),m:AccessMutation={kind:'SUPPORT',operation:op.toUpperCase().replace('-','_'),target:id,actor:user.userId,key,payload:input};
 if(['approve','renew-invite','reject'].includes(op)&&!access.root)throw new ExternalAccessError('OWNER_APPROVAL_REQUIRED',403);
 const replay=await accessReplay(m,base);if(replay)return replay;const row=await grant(id);within(access,row);
 if(row.revision!==revision)throw new ExternalAccessError('STALE_ACCESS',409);
 const current=await supportGrantView(row);if(input.reviewed!==true||input.reviewHash!==current.reviewHash)throw new ExternalAccessError('REVIEW_REQUIRED',409);
 const reason=accessText(input.reason??'',500,true),now=Date.now();let statement:D1PreparedStatement,result:any={id,revision:revision+1},raw='';
 if(op==='approve'||op==='renew-invite'){
  if(row.status!==(op==='approve'?'PENDING':'INVITED')||row.expires_at<=now)throw new ExternalAccessError('INVALID_STATE',409);
  raw=accessToken();const hash=await digest(raw);statement=db().prepare("UPDATE support_grants SET status='INVITED',invite_hash=?,approved_by=?,revision=revision+1,updated_at=? WHERE id=?").bind(hash,user.userId,now,id);
 }else{
  if(op==='reject'?row.status!=='PENDING':!['PENDING','INVITED','ACTIVE'].includes(row.status))throw new ExternalAccessError('INVALID_STATE',409);
  statement=db().prepare("UPDATE support_grants SET status=?,invite_hash='',revision=revision+1,updated_at=? WHERE id=?").bind(op==='reject'?'REJECTED':'REVOKED',now,id);
 }
 const guard=accessAnd(base,accessCondition('EXISTS(SELECT 1 FROM support_grants WHERE id=? AND revision=? AND status=?'+(['approve','renew-invite'].includes(op)?' AND expires_at>'+accessSqlNow:'')+')',id,revision,row.status));
 result=await commitAccess(m,guard,[statement],{reason,beforeStatus:row.status,afterStatus:op==='approve'||op==='renew-invite'?'INVITED':op==='reject'?'REJECTED':'REVOKED',scopes:current.scopes,startsAt:row.starts_at,expiresAt:row.expires_at},result,base);
 return raw&&!result.replayed?{...result,inviteUrl:origin+'/access-invite#invite='+encodeURIComponent('SUPPORT.'+id+'.'+raw)}:result;
}

export async function supportInvite(input:any,user:PortalUser){
 accessFields(input,['op','kind','id','token','reviewed','reviewHash','requestKey']);if(!['preview','accept'].includes(input.op)||input.kind!=='SUPPORT')throw new ExternalAccessError('INVALID_OPERATION');
 const id=accessId(input.id);if(typeof input.token!=='string'||!/^[a-f0-9]{64}$/.test(input.token))throw new ExternalAccessError('INVALID_INVITE',404);
 const hash=await digest(input.token),email=accessEmail(user.email),r=await grant(id),identity=subjectAvailable(user.userId);
 if(isPlatformAdmin(user))throw new ExternalAccessError('IDENTITY_CONFLICT',409);
 if(r.email!==email)throw new ExternalAccessError('INVITE_EMAIL_MISMATCH',403);
 const claimBase=accessAnd(identity,accessCondition('EXISTS(SELECT 1 FROM support_grants WHERE id=? AND email=? AND expires_at>'+accessSqlNow+" AND status='ACTIVE' AND user_id=?)",id,email,user.userId));
 const m:AccessMutation={kind:'SUPPORT',operation:'CLAIM',target:id,actor:user.userId,key:input.op==='accept'?accessId(input.requestKey):'preview',payload:{id,tokenHash:hash,reviewHash:input.reviewHash}};
 if(input.op==='accept'){const replay=await accessReplay(m,claimBase);if(replay)return replay;}
 if(r.invite_hash!==hash||r.status!=='INVITED'||r.expires_at<=Date.now())throw new ExternalAccessError('INVALID_INVITE',404);
 const available=await db().prepare('SELECT CASE WHEN '+identity.sql+' THEN 1 ELSE 0 END AS valid').bind(...identity.args).first<any>();if(!available?.valid)throw new ExternalAccessError('IDENTITY_CONFLICT',409);
 const permissions=profilePermissions(r),view={kind:'SUPPORT',id,email:r.email,name:r.name,scopes:JSON.parse(r.scopes),permissions,startsAt:r.starts_at,expiresAt:r.expires_at,revision:r.revision,includesBookingPersonalData:JSON.parse(r.scopes).includes('OPERATIONS')},proof=await digest(view);
 if(input.op==='preview')return {...view,reviewHash:proof};
 if(input.reviewed!==true||input.reviewHash!==proof)throw new ExternalAccessError('REVIEW_REQUIRED',409);
 const guard=accessAnd(identity,accessCondition("EXISTS(SELECT 1 FROM support_grants WHERE id=? AND revision=? AND email=? AND invite_hash=? AND status='INVITED' AND approved_by<>'' AND expires_at>"+accessSqlNow+')',id,r.revision,email,hash)),now=Date.now();
 return commitAccess(m,guard,[db().prepare("UPDATE support_grants SET user_id=?,status='ACTIVE',invite_hash='',revision=revision+1,updated_at=? WHERE id=?").bind(user.userId,now,id)],{revision:r.revision+1},{id,revision:r.revision+1,returnTo:'/admin',startsAt:r.starts_at,expiresAt:r.expires_at},claimBase);
}
export async function supportAccessApi(request:Request){
 try{
  const input=request.method==='POST'?await accessRequestBody(request):null,user=await getChatGPTUser();if(!user)throw new ExternalAccessError('SIGN_IN_REQUIRED',401);
  const access=await staffAccess(user);if(!permits(access,'support.manage'))throw new ExternalAccessError('FORBIDDEN',403);const url=new URL(request.url);
  let result:any;if(request.method==='GET')result=await supportOverview(url.searchParams,access,user);else if(request.method==='POST'){if(request.headers.get('origin')!==url.origin||!request.headers.get('content-type')?.includes('application/json'))throw new ExternalAccessError('SAME_ORIGIN_REQUIRED',403);if(request.headers.get('X-JHT-Subject')!==user.userId)throw new ExternalAccessError('SIGN_IN_REQUIRED',401);result=await mutateSupport(input,user,access,url.origin);}else throw new ExternalAccessError('METHOD_NOT_ALLOWED',405);
  return Response.json(result,{headers:accessHeaders});
 }catch(e){return accessFailure(e);}
}
