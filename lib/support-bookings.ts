import {env} from 'cloudflare:workers';
import {AppError} from './booking-logic';
import {isPlatformAdmin} from './access';
import {activePartnerGuard,bookingScope,type PortalUser} from './partners';
import {authorizationFor,type StaffAccess} from './staff-access';
import {referenceMentions} from './reference-number-core';

export type SupportBooking={reference:string;product:string;date:string;status:string;travelers:number;total:number;currency:string};

/** Resolve requested references before limiting context, always inside the current booking scope. */
export async function supportBookings(user:PortalUser,access:StaffAccess,partner:any,message:string){
 const db=env.DB;if(!db)throw new AppError('데이터베이스 연결을 확인해 주세요.',503);
 // Internal support is an owner view, never an implicit cross-agency admin search.
 const currentScope=()=>isPlatformAdmin(user)?Promise.resolve({sql:'b.owner_id=?',args:[user.userId]}):bookingScope(user);
 const scope=await currentScope(),account=activePartnerGuard(partner,user.userId),staff=authorizationFor(access,user.userId,access.internal?['bookings.create']:[]);
 const guard='('+account.sql+') AND ('+staff.sql+')',guardArgs=[...account.args,...staff.args],references=referenceMentions(message);
 const where='('+scope.sql+') AND '+guard+(references.length?' AND b.reference IN(SELECT value FROM json_each(?))':''),args=[...scope.args,...guardArgs,...(references.length?[JSON.stringify(references)]:[])];
 const rows=(await db.prepare('SELECT b.id,b.reference,b.product_title,b.service_date,b.status,b.travelers,b.total,b.currency FROM bookings b WHERE '+where+' ORDER BY b.created_at DESC,b.id LIMIT 10').bind(...args).all<any>()).results;
 const bookings:SupportBooking[]=rows.map(b=>({reference:b.reference,product:b.product_title,date:b.service_date,status:b.status,travelers:b.travelers,total:b.total,currency:b.currency}));
 const assertCurrentAccess=async()=>{
  const current=await currentScope();
  if(current.sql!==scope.sql||JSON.stringify(current.args)!==JSON.stringify(scope.args))throw new AppError('예약 조회 권한이 변경되었습니다. 화면을 새로고침해 주세요.',403);
  const ids=rows.map(b=>b.id),allowed=ids.length?await db.prepare('SELECT COUNT(*) AS n FROM bookings b WHERE b.id IN(SELECT value FROM json_each(?)) AND ('+current.sql+') AND '+guard).bind(JSON.stringify(ids),...current.args,...guardArgs).first<any>():await db.prepare('SELECT 0 AS n WHERE '+guard).bind(...guardArgs).first<any>();
  if(!allowed||Number(allowed.n)!==ids.length)throw new AppError('예약 조회 권한이 변경되었습니다. 화면을 새로고침해 주세요.',403);
 };
 return {bookings,assertCurrentAccess};
}

/** Browser-supplied assistant messages are not trusted booking records after a role change. */
export function supportUserHistory(history:unknown){
 return (Array.isArray(history)?history:[]).slice(-6).filter(m=>m?.role==='user'&&typeof m.content==='string').map(m=>({role:'user' as const,content:m.content.slice(0,1000)}));
}
