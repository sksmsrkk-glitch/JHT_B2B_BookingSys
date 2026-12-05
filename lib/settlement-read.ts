import {env} from 'cloudflare:workers';
import {AppError} from './booking-logic';
import {partnerContext,activePartnerGuard,type PortalUser} from './partners';
import {staffAccess,permits,authorizationFor,type StaffAccess} from './staff-access';
import type {AuthorizationGuard} from './authorization-transaction';

export type SettlementRead={scope:AuthorizationGuard;guard:AuthorizationGuard;viewerSubject:string};
const database=()=>{if(!env.DB)throw new AppError('데이터베이스 연결이 필요합니다.',503);return env.DB;};
/** Capture the scope and its authority together; never refresh a broad lease after reading data. */
export async function settlementRead(user:PortalUser,admin:boolean,captured?:StaffAccess):Promise<SettlementRead>{
 const access=captured??await staffAccess(user);
 if(admin){if(!permits(access,'finance.read'))throw new AppError('문서·정산 조회 권한이 필요합니다.',403);return {scope:{sql:'1=1',args:[]},guard:authorizationFor(access,user.userId,['finance.read']),viewerSubject:user.userId};}
 const c=await partnerContext(user);
 if(c.kind!=='MEMBER'||!c.canBook)throw new AppError('파트너 가입과 업체 승인이 필요합니다.',403);
 const master=c.account.role==='MASTER',scope=master?{sql:'(b.agency_id=? OR (b.agency_id IS NULL AND b.owner_id=?))',args:[c.agency.id,user.userId]}:{sql:'(b.owner_id=? AND (b.agency_id=? OR b.agency_id IS NULL))',args:[user.userId,c.agency.id]},partner=activePartnerGuard(c,user.userId);
 // Dual-role staff may receive internal controls. Bind those controls to the same staff revision.
 const staff=access.internal?authorizationFor(access,user.userId,[...new Set([access.permissions[0],...(permits(access,'finance.write')?['finance.write' as const]:[]),...(permits(access,'documents.read')?['documents.read' as const]:[])])]):{sql:'1=1',args:[]};
 return {scope,guard:{sql:'('+partner.sql+') AND ('+staff.sql+')',args:[...partner.args,...staff.args]},viewerSubject:user.userId};
}
export async function assertSettlementRead(lease:SettlementRead,ids:string[]=[]){
 const g=lease.guard,s=lease.scope;
 const row=await database().prepare('SELECT 1 AS allowed WHERE ('+g.sql+') AND NOT EXISTS(SELECT 1 FROM json_each(?) selected LEFT JOIN bookings b ON b.id=selected.value WHERE b.id IS NULL OR NOT COALESCE(('+s.sql+'),0))').bind(...g.args,JSON.stringify(ids),...s.args).first();
 if(!row)throw new AppError('문서·정산 조회 권한이 필요합니다.',403);
}
export async function assertSettlementMutation(guard?:AuthorizationGuard){
 if(guard&&!await database().prepare('SELECT 1 AS allowed WHERE '+guard.sql).bind(...guard.args).first())throw new AppError('문서·정산 조회 권한이 필요합니다.',403);
}
