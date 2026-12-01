import {getChatGPTUser} from '@/app/chatgpt-auth';
import {purchaseDb as db} from './procurement-source';
import {staffAccess,permits,authorizationFor} from './staff-access';
import {bookingScope,partnerContext,activePartnerGuard} from './partners';
import {dispatchForBooking} from './dispatch';
import {vtId} from './voucher-template-core';
import {voucherPrivateHeaders,voucherReadFence} from './voucher-templates';
import {AppError} from './booking-logic';
export async function voucherGuideInfo(request:Request){try{const user=await getChatGPTUser();if(!user)throw new AppError('VT_SIGN_IN',401);const id=vtId(new URL(request.url).searchParams.get('bookingId')),access=await staffAccess(user),admin=permits(access,'documents.read');if(access.internal&&!admin&&(await partnerContext(user)).kind!=='MEMBER')throw new AppError('VT_PERMISSION',403);
 const load=async()=>{const scope=await bookingScope(user,admin),b=await db().prepare('SELECT * FROM bookings b WHERE b.id=? AND '+scope.sql).bind(id,...scope.args).first<any>();if(!b)throw new AppError('VT_NOT_FOUND',404);if(b.status!=='CONFIRMED')throw new AppError('VT_CLOSED',410);return {b,dispatch:await dispatchForBooking(b,false)};};
 const first=await load(),freshAccess=await staffAccess(user);if(admin&&!permits(freshAccess,'documents.read'))throw new AppError('VT_PERMISSION',403);const final=await load();if(first.b.status_version!==final.b.status_version||JSON.stringify(first.dispatch)!==JSON.stringify(final.dispatch))throw new AppError('VT_CONFLICT',409);
 if(admin)await voucherReadFence(authorizationFor(freshAccess,user.userId,['documents.read']));else{const partner=await partnerContext(user);if(partner.kind!=='MEMBER'||!partner.canBook)throw new AppError('VT_PERMISSION',403);await voucherReadFence(activePartnerGuard(partner,user.userId));}
 return Response.json({reference:final.b.reference,title:final.b.product_title,serviceDate:final.b.service_date,...final.dispatch},{headers:voucherPrivateHeaders});
 }catch(e){return Response.json({error:e instanceof AppError?e.message:'VT_FAILED'},{status:e instanceof AppError?e.status:400,headers:voucherPrivateHeaders});}}
