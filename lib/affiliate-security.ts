import {env} from 'cloudflare:workers';
import {AppError} from './booking-logic';
import type {AuthorizationGuard} from './authorization-transaction';
export const affiliateDb=()=>{if(!env.DB)throw new AppError('Database connection required.',503);return env.DB;};
export const affiliateAdmins=()=>String(env.ADMIN_USER_IDS??'').split(',').map(s=>s.trim()).filter(Boolean);
export function affiliateBuyerGuard(userId:string):AuthorizationGuard{
 if(affiliateAdmins().includes(userId))return {sql:'0=1',args:[]};
 return {sql:"NOT EXISTS(SELECT 1 FROM staff_accounts a JOIN staff_roles r ON r.id=a.role_id WHERE a.user_id=? AND a.status='ACTIVE' AND r.status='ACTIVE')",args:[userId]};
}
export function affiliateLiveGuard(id:string,revision:number,group=true):AuthorizationGuard{
 const admins=affiliateAdmins(),staff="(json_extract(p.value,'$.kind')='EXTERNAL' OR EXISTS(SELECT 1 FROM staff_accounts a JOIN staff_roles r ON r.id=a.role_id WHERE a.user_id=json_extract(p.value,'$.staffUserId') AND a.status='ACTIVE' AND r.status='ACTIVE')"+(admins.length?" OR json_extract(p.value,'$.staffUserId') IN("+admins.map(()=>'?').join(',')+')':'')+')';
 return {sql:"EXISTS(SELECT 1 FROM affiliate_state s CROSS JOIN json_each(s.document,'$.profiles') p WHERE s.id='global' AND s.revision=? AND json_extract(p.value,'$.id')=? AND json_extract(p.value,'$.status')='ACTIVE' AND "+staff+(group?" AND json_extract(s.document,'$.settings.enabled')=1 AND EXISTS(SELECT 1 FROM json_each(s.document,'$.groups') g WHERE json_extract(g.value,'$.id')=json_extract(p.value,'$.groupId') AND json_extract(g.value,'$.status')='ACTIVE')":'')+')',args:[revision,id,...admins]};
}
export function affiliateRequestKey(v:any){if(typeof v!=='string'||v.length<8||v.length>120||!v.trim()||/[\u0000-\u001f\u007f]/.test(v))throw new AppError('A valid affiliate request key is required.');return v;}
export function affiliateFields(v:any,keys:string[]){if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!keys.includes(k)))throw new AppError('Check the affiliate request.');}
export function affiliateVersion(v:any){if(!Number.isSafeInteger(v)||v<0||v>=1000000000000)throw new AppError('Check the affiliate revision.');return v as number;}
export const affiliateRandom=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
