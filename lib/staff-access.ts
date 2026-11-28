import {env} from 'cloudflare:workers';
import {isPlatformAdmin} from './access';
import {permissionKeys,sectionPermissions,type Permission} from './permissions';
import type {PortalUser} from './partners';
import type {AuthorizationGuard} from './authorization-transaction';
export type StaffAccess={root:boolean;internal:boolean;permissions:Permission[];accountId:string;accountRevision:number;roleId:string;roleName:string;roleRevision:number};
export async function staffAccess(user:PortalUser|null):Promise<StaffAccess>{
 const empty:StaffAccess={root:false,internal:false,permissions:[],accountId:'',accountRevision:0,roleId:'',roleName:'',roleRevision:0};if(!user)return empty;
 if(isPlatformAdmin(user))return {...empty,root:true,internal:true,permissions:[...permissionKeys],roleName:'사이트 소유자'};
 if(!env.DB)return empty;
 const row=await env.DB.prepare("SELECT a.id,a.revision AS account_revision,r.id AS role_id,r.name AS role_name,r.revision AS role_revision,r.permissions FROM staff_accounts a JOIN staff_roles r ON r.id=a.role_id WHERE a.user_id=? AND a.status='ACTIVE' AND r.status='ACTIVE'").bind(user.userId).first<any>();
 if(!row)return empty;const permissions=JSON.parse(row.permissions).filter((v:string)=>permissionKeys.includes(v as Permission));
 return {root:false,internal:permissions.length>0,permissions,accountId:row.id,accountRevision:row.account_revision,roleId:row.role_id,roleName:row.role_name,roleRevision:row.role_revision};
}
export function permits(access:StaffAccess,permission:Permission){return access.root||access.permissions.includes(permission);}
export function canUseAdmin(access:StaffAccess){return access.root||Object.values(sectionPermissions).some(required=>required.every(p=>permits(access,p)));}
export function staffPermissionGuard(userId:string,permission:Permission,access?:StaffAccess){
 if(isPlatformAdmin({userId}))return {sql:'1=1',args:[] as any[]};
 return {sql:"EXISTS(SELECT 1 FROM staff_accounts sa JOIN staff_roles sr ON sr.id=sa.role_id WHERE sa.user_id=? AND sa.status='ACTIVE' AND sr.status='ACTIVE' AND EXISTS(SELECT 1 FROM json_each(sr.permissions) sp WHERE sp.value=?)"+(access?' AND sa.id=? AND sa.revision=? AND sr.id=? AND sr.revision=?':'')+')',args:[userId,permission,...(access?[access.accountId,access.accountRevision,access.roleId,access.roleRevision]:[])]};
}
export function authorizationFor(access:StaffAccess,userId:string,permissions:Permission[]):AuthorizationGuard{
 if(access.root||!permissions.length)return {sql:'1=1',args:[]};
 const guards=[...new Set(permissions)].map(permission=>staffPermissionGuard(userId,permission,access));
 return {sql:guards.map(g=>'('+g.sql+')').join(' AND '),args:guards.flatMap(g=>g.args)};
}
