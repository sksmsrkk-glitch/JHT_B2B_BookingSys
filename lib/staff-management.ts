import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '@/app/chatgpt-auth';
import {AppError,clean,digest} from './booking-logic';
import type {PortalUser} from './partners';
import {permissionLabels,rolePresets,validatePermissions,type Permission} from './permissions';
import {staffAccess,permits,staffPermissionGuard,type StaffAccess} from './staff-access';
const db=()=>{if(!env.DB)throw new AppError('데이터베이스 연결이 필요합니다.',503);return env.DB};
const headers={'Cache-Control':'private, no-store'};
const accountView=(r:any)=>({id:r.id,email:r.email,name:r.name,roleId:r.role_id,roleName:r.role_name,status:r.status,revision:r.revision,linked:!!r.user_id,inviteExpiresAt:r.invite_expires_at,createdAt:r.created_at});
const roleView=(r:any)=>({id:r.id,name:r.name,description:r.description,permissions:JSON.parse(r.permissions),status:r.status,revision:r.revision,members:r.members??0});
const validRevision=(v:any)=>{if(!Number.isSafeInteger(v)||v<0)throw new AppError('수정 버전을 확인해 주세요.');return v;};
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');
const link=(origin:string,id:string,raw:string)=>origin+'/staff-invite#invite='+encodeURIComponent(id+'.'+raw);
async function role(id:string){const r=await db().prepare('SELECT * FROM staff_roles WHERE id=?').bind(id).first<any>();if(!r)throw new AppError('직원 역할을 찾을 수 없습니다.',404);return r;}
function grantWithin(access:StaffAccess,permissions:Permission[]){if(!access.root&&permissions.some(p=>!permits(access,p)))throw new AppError('본인보다 넓은 권한의 역할·계정을 관리할 수 없습니다.',403);}
export async function staffOverview(){const [roles,accounts,events]=await Promise.all([db().prepare('SELECT r.*,(SELECT COUNT(*) FROM staff_accounts a WHERE a.role_id=r.id) AS members FROM staff_roles r ORDER BY r.created_at').all<any>(),db().prepare('SELECT a.*,r.name AS role_name FROM staff_accounts a JOIN staff_roles r ON r.id=a.role_id ORDER BY a.created_at').all<any>(),db().prepare('SELECT e.id,e.target_id,e.operation,e.actor,e.detail,e.created_at,a.name AS actor_name FROM staff_events e LEFT JOIN staff_accounts a ON a.user_id=e.actor ORDER BY e.created_at DESC,e.rowid DESC LIMIT 100').all<any>()]);return {roles:roles.results.map(roleView),accounts:accounts.results.map(accountView),events:events.results,permissionLabels,presets:rolePresets,staffLimit:200};}
async function saveRole(input:any,actor:PortalUser,access:StaffAccess){
 const id=clean(input.id,80)||crypto.randomUUID(),expected=validRevision(input.revision),name=clean(input.name,80),description=clean(input.description,500),status=input.status,now=Date.now();
 if(!name||!['ACTIVE','INACTIVE'].includes(status))throw new AppError('역할명과 상태를 확인해 주세요.');let permissions:Permission[];try{permissions=validatePermissions(input.permissions)}catch(e:any){throw new AppError(e.message)}grantWithin(access,permissions);
 const old=await db().prepare('SELECT * FROM staff_roles WHERE id=?').bind(id).first<any>();if(old)grantWithin(access,JSON.parse(old.permissions));if((old?.revision??0)!==expected)throw new AppError('역할이 변경되었습니다. 새로고침해 주세요.',409);
 const eventId=crypto.randomUUID(),detail=JSON.stringify({name,status,before:old?JSON.parse(old.permissions):[],after:permissions});
 const actorGuard=staffPermissionGuard(actor.userId,'staff.manage',access);
 const result=await db().batch([
  db().prepare("INSERT INTO staff_events(id,target_id,operation,actor,detail,created_at) SELECT ?,?,'ROLE_SAVE',?,?,? WHERE COALESCE((SELECT revision FROM staff_roles WHERE id=?),0)=? AND "+actorGuard.sql).bind(eventId,id,actor.userId,detail,now,id,expected,...actorGuard.args),
  db().prepare('INSERT INTO staff_roles(id,name,description,permissions,status,revision,created_at,updated_at) SELECT ?,?,?,?,?,1,?,? WHERE EXISTS(SELECT 1 FROM staff_events WHERE id=?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,description=excluded.description,permissions=excluded.permissions,status=excluded.status,revision=staff_roles.revision+1,updated_at=excluded.updated_at').bind(id,name,description,JSON.stringify(permissions),status,now,now,eventId)
 ]);if(result[1].meta.changes!==1)throw new AppError('역할 또는 실행자 권한이 변경되었습니다.',409);return {role:roleView(await role(id))};
}
async function inviteStaff(input:any,actor:PortalUser,access:StaffAccess,origin:string){
 const name=clean(input.name,80),email=clean(input.email,160).toLowerCase(),roleId=clean(input.roleId,80),requestKey=clean(input.requestKey,100);if(name.length<2||!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email)||!requestKey)throw new AppError('이름·초대 이메일을 확인해 주세요.');
 const r=await role(roleId);if(r.status!=='ACTIVE')throw new AppError('활성 역할을 선택해 주세요.');grantWithin(access,JSON.parse(r.permissions));const fp=await digest({name,email,roleId});
 const replay=await db().prepare('SELECT * FROM staff_accounts WHERE request_key=?').bind(requestKey).first<any>();if(replay){if(replay.request_fingerprint!==fp)throw new AppError('같은 요청 키의 초대 내용이 다릅니다.',409);return {account:accountView(replay),replayed:true,notice:'이미 만든 초대입니다. 링크가 없으면 초대 링크 재발급을 사용해 주세요.'};}
 const id=crypto.randomUUID(),raw=token(),hash=await digest(raw),now=Date.now(),expiry=now+7*86400000;
 const eventId=crypto.randomUUID(),actorGuard=staffPermissionGuard(actor.userId,'staff.manage',access);
 try{const result=await db().batch([
  db().prepare("INSERT INTO staff_events(id,target_id,operation,actor,detail,created_at) SELECT ?,?,'INVITE',?,?,? WHERE (SELECT COUNT(*) FROM staff_accounts)<200 AND EXISTS(SELECT 1 FROM staff_roles WHERE id=? AND revision=? AND status='ACTIVE') AND "+actorGuard.sql).bind(eventId,id,actor.userId,JSON.stringify({email,roleId}),now,roleId,r.revision,...actorGuard.args),
  db().prepare("INSERT INTO staff_accounts(id,user_id,email,name,role_id,status,invite_hash,invite_expires_at,revision,request_key,request_fingerprint,created_at,updated_at) SELECT ?,NULL,?,?,?,'INVITED',?,?,1,?,?,?,? WHERE EXISTS(SELECT 1 FROM staff_events WHERE id=?)").bind(id,email,name,roleId,hash,expiry,requestKey,fp,now,now,eventId)
 ]);if(result[1].meta.changes!==1)throw new AppError('직원 한도·역할·실행자 권한이 변경되었습니다.',409);}catch(e){if(e instanceof AppError)throw e;const replay=await db().prepare('SELECT * FROM staff_accounts WHERE request_key=?').bind(requestKey).first<any>();if(replay?.request_fingerprint===fp)return {account:accountView(replay),replayed:true};throw new AppError('이미 초대되었거나 연결된 직원 이메일입니다.',409);}
 return {account:accountView(await db().prepare('SELECT * FROM staff_accounts WHERE id=?').bind(id).first()),inviteUrl:link(origin,id,raw)};
}
async function editStaff(input:any,actor:PortalUser,access:StaffAccess,origin:string){
 const id=clean(input.accountId,80),expected=validRevision(input.revision),a=await db().prepare('SELECT * FROM staff_accounts WHERE id=?').bind(id).first<any>();if(!a)throw new AppError('직원 계정을 찾을 수 없습니다.',404);if(a.revision!==expected)throw new AppError('직원 계정이 변경되었습니다.',409);
 const previousRole=await role(a.role_id);grantWithin(access,JSON.parse(previousRole.permissions));const now=Date.now(),eventId=crypto.randomUUID();let status=a.status,name=a.name,roleId=a.role_id,hash=a.invite_hash,expiry=a.invite_expires_at,raw='',detail:any={};
 if(input.op==='renew-invite'){if(a.user_id)throw new AppError('이미 연결된 계정의 초대는 재발급하지 않습니다.',409);raw=token();hash=await digest(raw);expiry=now+7*86400000;status='INVITED';detail={expiresAt:expiry};}
 else if(input.op==='account-status'){if(!['ACTIVE','SUSPENDED'].includes(input.status)||input.status==='ACTIVE'&&!a.user_id)throw new AppError('연결된 계정만 활성화할 수 있습니다. 미연결 계정은 초대를 재발급해 주세요.');status=input.status;detail={from:a.status,to:status,reason:clean(input.reason,500)};if(detail.reason.length<2)throw new AppError('이용 상태 변경 사유를 입력해 주세요.');}
 else if(input.op==='account-role'){roleId=clean(input.roleId,80);name=clean(input.name,80)||a.name;detail={fromRoleId:a.role_id,toRoleId:roleId,name};}
 else throw new AppError('직원 작업을 확인해 주세요.');
 const r=await role(roleId);if(status!=='SUSPENDED'&&r.status!=='ACTIVE')throw new AppError('활성 역할을 선택해 주세요.');grantWithin(access,JSON.parse(r.permissions));
 const actorGuard=staffPermissionGuard(actor.userId,'staff.manage',access);
 const result=await db().batch([
  db().prepare('INSERT INTO staff_events(id,target_id,operation,actor,detail,created_at) SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM staff_accounts WHERE id=? AND revision=?) AND EXISTS(SELECT 1 FROM staff_roles WHERE id=? AND revision=?) AND EXISTS(SELECT 1 FROM staff_roles WHERE id=? AND revision=?) AND '+actorGuard.sql).bind(eventId,id,input.op,actor.userId,JSON.stringify(detail),now,id,expected,roleId,r.revision,previousRole.id,previousRole.revision,...actorGuard.args),
  db().prepare('UPDATE staff_accounts SET name=?,role_id=?,status=?,invite_hash=?,invite_expires_at=?,revision=revision+1,updated_at=? WHERE id=? AND revision=? AND EXISTS(SELECT 1 FROM staff_events WHERE id=?)').bind(name,roleId,status,hash,expiry,now,id,expected,eventId)
 ]);if(result[1].meta.changes!==1)throw new AppError('직원·역할·실행자 권한이 변경되었습니다.',409);return {account:accountView(await db().prepare('SELECT * FROM staff_accounts WHERE id=?').bind(id).first()),...(raw?{inviteUrl:link(origin,id,raw)}:{})};
}
async function acceptStaff(input:any,user:PortalUser){
 const value=clean(input.token,220),parts=value.split('.');if(parts.length!==2||!/^[a-f0-9-]{36}$/.test(parts[0])||!/^[a-f0-9]{64}$/.test(parts[1]))throw new AppError('직원 초대 링크를 확인해 주세요.');const [id,raw]=parts,a=await db().prepare('SELECT * FROM staff_accounts WHERE id=?').bind(id).first<any>();if(!a)throw new AppError('직원 초대를 찾을 수 없습니다.',404);
 if(a.user_id===user.userId&&a.status==='ACTIVE')return {access:await staffAccess(user),replayed:true};
 const hash=await digest(raw),now=Date.now();if(a.status!=='INVITED'||a.user_id||a.email!==user.email.toLowerCase()||a.invite_hash!==hash||a.invite_expires_at<=now)throw new AppError('초대 이메일·만료·이용 상태를 확인해 주세요.',403);
 const eventId=crypto.randomUUID();try{const results=await db().batch([
  db().prepare("INSERT INTO staff_events(id,target_id,operation,actor,detail,created_at) SELECT ?,?,'ACCEPT',?,'{}',? WHERE EXISTS(SELECT 1 FROM staff_accounts a JOIN staff_roles r ON r.id=a.role_id WHERE a.id=? AND a.status='INVITED' AND a.user_id IS NULL AND a.email=? AND a.invite_hash=? AND a.invite_expires_at>? AND r.status='ACTIVE')").bind(eventId,id,user.userId,now,id,user.email.toLowerCase(),hash,now),
  db().prepare("UPDATE staff_accounts SET user_id=?,status='ACTIVE',invite_hash='',invite_expires_at=0,revision=revision+1,updated_at=? WHERE id=? AND EXISTS(SELECT 1 FROM staff_events WHERE id=?)").bind(user.userId,now,id,eventId)
 ]);if(results[1].meta.changes!==1)throw new AppError('초대 또는 역할 상태가 변경되었습니다.',409);}catch(e){if(e instanceof AppError)throw e;throw new AppError('이 로그인은 이미 다른 직원 계정에 연결되어 있습니다.',409);}
 return {access:await staffAccess(user)};
}
export async function staffApi(request:Request,accept=false){
 try{
  const user=await getChatGPTUser();if(!user)throw new AppError('로그인이 필요합니다.',401);const access=await staffAccess(user);if(!accept&&!permits(access,'staff.manage'))throw new AppError('직원·권한 관리 권한이 필요합니다.',403);
  if(request.method==='GET'&&!accept)return Response.json(await staffOverview(),{headers});
  if(request.method!=='POST')throw new AppError('지원하지 않는 요청입니다.',405);if(request.headers.get('origin')!==new URL(request.url).origin||!request.headers.get('content-type')?.includes('application/json'))throw new AppError('같은 사이트의 JSON 요청이 필요합니다.',403);
  const raw=await request.text();if(raw.length>30000)throw new AppError('요청이 너무 큽니다.',413);let input:any;try{input=JSON.parse(raw)}catch{throw new AppError('JSON 입력을 확인해 주세요.');}if(!input||typeof input!=='object'||Array.isArray(input))throw new AppError('입력 형식을 확인해 주세요.');
  if(accept)return Response.json(await acceptStaff(input,user),{headers});
  const result=input.op==='save-role'?await saveRole(input,user,access):input.op==='invite'?await inviteStaff(input,user,access,new URL(request.url).origin):await editStaff(input,user,access,new URL(request.url).origin);return Response.json({...await staffOverview(),...result},{headers});
 }catch(e){const error=e instanceof AppError?e:new AppError('직원 계정 처리에 실패했습니다.',500);return Response.json({error:error.code},{status:error.status,headers});}
}
