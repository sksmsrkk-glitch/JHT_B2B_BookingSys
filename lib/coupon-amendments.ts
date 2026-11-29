import {env} from 'cloudflare:workers';
import {AppError} from './booking-logic';
import {couponEligible,normalizeCoupon} from './coupon-core';
const db=()=>{if(!env.DB)throw new AppError('Database connection required.',503);return env.DB;};
// JHT amendment contract: keep the original allocated KRW reduction. Do not
// consume another use or redistribute a sibling's discount. Original source
// amendment pricing is unverified; current enable/expiry changes do not revoke
// an already consumed benefit. New travel/product selection must still qualify.
export async function amendWithCoupon(booking:any,base:any,inputCode?:unknown){
 const old=JSON.parse(booking.snapshot).coupon;
 if(!old){if(inputCode)throw new AppError('Coupons can only be applied when placing an order.');return base;}
 if(inputCode&&inputCode!==old.code)throw new AppError('An existing booking must keep its original coupon.',409);
 const rows=await db().prepare("SELECT r.* FROM coupon_redemptions r WHERE r.coupon_id=? AND r.owner_id=? AND EXISTS(SELECT 1 FROM json_each(r.document,'$.bookings') l WHERE json_extract(l.value,'$.bookingId')=?) LIMIT 2").bind(old.couponId,booking.owner_id,booking.id).all<any>();
 if(rows.results.length!==1)throw new AppError('The original coupon use needs an operator review.',409);
 const record=rows.results[0],doc=JSON.parse(record.document),mapping=doc.bookings.find((l:any)=>l.bookingId===booking.id),allocation=doc.quote.allocations.find((l:any)=>l.key===mapping?.key),rule=normalizeCoupon(doc.definition);
 if(!allocation||record.code!==old.code||record.coupon_revision!==old.revision)throw new AppError('The original coupon allocation needs an operator review.',409);
 if(allocation.eligible&&!couponEligible(rule,{key:mapping.key,productId:base.product.id,packageId:base.selection?.packageId??'',serviceDate:base.serviceDate,totalKrw:base.total}))throw new AppError('The new product, package or travel date is outside the original coupon scope.',409);
 const discount=allocation.discountKrw;if(base.total<discount)throw new AppError('The amended price is below the original allocated coupon discount.',409);
 return {...base,total:base.total-discount,coupon:{couponId:record.coupon_id,revision:record.coupon_revision,code:record.code,name:doc.quote.name,names:doc.quote.names,currency:doc.quote.currency,fxMicros:doc.quote.fxMicros,ruleVersion:doc.quote.ruleVersion,lineKey:mapping.key,beforeKrw:base.total,discountKrw:discount,orderDiscountKrw:doc.quote.discountKrw,orderBeforeKrw:doc.quote.beforeKrw,totalKrw:base.total-discount,redemptionId:record.id,amendmentPolicy:'KEEP_ALLOCATED_KRW_DISCOUNT'}};
}
export function couponAmendmentGuard(snapshot:any,bookingId:string){
 if(!snapshot.coupon)return {sql:'1=1',args:[] as any[]};
 const c=snapshot.coupon;
 return {sql:`EXISTS(SELECT 1 FROM coupon_redemptions r WHERE r.id=? AND r.coupon_id=? AND r.code=? AND r.coupon_revision=? AND EXISTS(SELECT 1 FROM json_each(r.document,'$.bookings') l WHERE json_extract(l.value,'$.bookingId')=?) AND COALESCE((SELECT SUM(b.total) FROM json_each(r.document,'$.bookings') l JOIN bookings b ON b.id=json_extract(l.value,'$.bookingId') WHERE b.id<>?),0)+?>0) AND ?>=0 AND ?=?`,args:[c.redemptionId??'',c.couponId,c.code,c.revision,bookingId,bookingId,snapshot.total,snapshot.total,c.totalKrw,snapshot.total]};
}
