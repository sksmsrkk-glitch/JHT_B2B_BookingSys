import {env} from 'cloudflare:workers';
import {isPlatformAdmin} from './access';
import {permissionKeys,sectionPermissions,type Permission} from './permissions';
import type {PortalUser} from './partners';
import type {AuthorizationGuard} from './authorization-transaction';
import {liveSupportSql,supportPermissionSql} from './external-access-sql';
import {supportProfiles,type SupportProfile} from './external-access-core';
export type StaffAccess={root:boolean;internal:boolean;permissions:Permission[];accountId:string;accountRevision:number;roleId:string;roleName:string;roleRevision:number;supportGrantId?:string;expiresAt?:number};
const supportPermissionKeys=[...new Set(Object.values(supportProfiles).flat())];
function validSupportPermissions(row:any):Permission[]|null{try{const scopes=JSON.parse(row.scopes);if(!Array.isArray(scopes)||!scopes.length||scopes.length>3||new Set(scopes).size!==scopes.length||scopes.some((s:any)=>!Object.hasOwn(supportProfiles,s)))return null;const permissions=[...new Set(scopes.flatMap((s:SupportProfile)=>supportProfiles[s]))].sort(),stored=JSON.parse(row.permissions);return JSON.stringify(permissions)===JSON.stringify(stored)?permissions:null;}catch{return null;}}
export async function staffAccess(user:PortalUser|null):Promise<StaffAccess>{
 const empty:StaffAccess={root:false,internal:false,permissions:[],accountId:'',accountRevision:0,roleId:'',roleName:'',roleRevision:0};if(!user)return empty;
 if(isPlatformAdmin(user))return {...empty,root:true,internal:true,permissions:[...permissionKeys],roleName:'사이트 소유자'};
 if(!env.DB)return empty;
 const row=await env.DB.prepare("SELECT a.id,a.revision AS account_revision,r.id AS role_id,r.name AS role_name,r.revision AS role_revision,r.permissions FROM staff_accounts a JOIN staff_roles r ON r.id=a.role_id WHERE a.user_id=? AND a.status='ACTIVE' AND r.status='ACTIVE'").bind(user.userId).first<any>();
 if(row){const permissions=JSON.parse(row.permissions).filter((v:string)=>permissionKeys.includes(v as Permission));return {root:false,internal:permissions.length>0,permissions,accountId:row.id,accountRevision:row.account_revision,roleId:row.role_id,roleName:row.role_name,roleRevision:row.role_revision};}
 // A support grant is a separate identity, never a fallback around a disabled
 // staff account or a union with a partner/supplier membership.
 const support=await env.DB.prepare('SELECT g.* FROM support_grants g WHERE g.user_id=? AND '+liveSupportSql('g')+' ORDER BY g.expires_at,g.id LIMIT 1').bind(user.userId).first<any>();
 if(!support)return empty;const permissions=validSupportPermissions(support);if(!permissions)return empty;
 const access:StaffAccess={root:false,internal:true,permissions,accountId:support.id,accountRevision:support.revision,roleId:support.id,roleName:'Temporary technical support',roleRevision:support.revision,supportGrantId:support.id,expiresAt:support.expires_at};
 const guard=staffPermissionGuard(user.userId,permissions[0],access),id=crypto.randomUUID();
 try{const audit=await env.DB.prepare("INSERT INTO external_access_events(id,kind,target_id,operation,actor,request_key,fingerprint,detail,result,created_at) SELECT ?,'SUPPORT',?,'ACCESS_CHECK',?,?,'',?, '{}',? WHERE "+guard.sql).bind(id,support.id,user.userId,id,JSON.stringify({revision:support.revision}),Date.now(),...guard.args).run();if(audit.meta.changes!==1)return empty;}catch{return empty;}
 return access;
}
export function permits(access:StaffAccess,permission:Permission){return access.root||access.permissions.includes(permission);}
export function canUseAdmin(access:StaffAccess){return access.root||Object.values(sectionPermissions).some(required=>required.every(p=>permits(access,p)));}
export function staffPermissionGuard(userId:string,permission:Permission,access?:StaffAccess){
 if(isPlatformAdmin({userId}))return {sql:'1=1',args:[] as any[]};
 if(access?.supportGrantId)return supportPermissionKeys.includes(permission)?{sql:'EXISTS(SELECT 1 FROM support_grants sg WHERE sg.id=? AND sg.revision=? AND sg.user_id=? AND '+liveSupportSql('sg')+' AND EXISTS(SELECT 1 FROM json_each(sg.permissions) gp WHERE gp.value=?))',args:[access.supportGrantId,access.accountRevision,userId,permission]}:{sql:'1=0',args:[]};
 const staff={sql:"EXISTS(SELECT 1 FROM staff_accounts sa JOIN staff_roles sr ON sr.id=sa.role_id WHERE sa.user_id=? AND sa.status='ACTIVE' AND sr.status='ACTIVE' AND EXISTS(SELECT 1 FROM json_each(sr.permissions) sp WHERE sp.value=?)"+(access?' AND sa.id=? AND sa.revision=? AND sr.id=? AND sr.revision=?':'')+')',args:[userId,permission,...(access?[access.accountId,access.accountRevision,access.roleId,access.roleRevision]:[])]};
 if(access||!supportPermissionKeys.includes(permission))return staff;
 return {sql:'('+staff.sql+' OR '+supportPermissionSql()+')',args:[...staff.args,userId,permission]};
}
export function authorizationFor(access:StaffAccess,userId:string,permissions:Permission[]):AuthorizationGuard{
 if(access.root||!permissions.length)return {sql:'1=1',args:[]};
 const guards=[...new Set(permissions)].map(permission=>staffPermissionGuard(userId,permission,access));
 return {sql:guards.map(g=>'('+g.sql+')').join(' AND '),args:guards.flatMap(g=>g.args)};
}
