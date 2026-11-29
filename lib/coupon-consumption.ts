import {env} from 'cloudflare:workers';
import {AppError} from './booking-logic';
import type {CouponCalculation} from './coupon-types';
export type CouponQuote=CouponCalculation&{revision:number;validUntil:number};
const db=()=>{if(!env.DB)throw new AppError('Database connection required.',503);return env.DB;};
// Repeat availability in the same transaction as the whole booking/order. A
// quotation does not reserve a use. No cancellation/status path deletes a use.
export function couponConsumptionGuard(coupon:CouponQuote|null|undefined){
 if(!coupon)return {sql:'1=1',args:[] as any[]};
 return {sql:`EXISTS(SELECT 1 FROM coupons c JOIN coupon_settings s ON s.id='global' AND s.enabled=1 WHERE c.id=? AND c.code=? AND c.revision=? AND json_extract(c.document,'$.status')='ACTIVE' AND (json_extract(c.document,'$.usageLimit') IS NULL OR (SELECT COUNT(*) FROM coupon_redemptions r WHERE r.coupon_id=c.id)<json_extract(c.document,'$.usageLimit'))) AND CAST((julianday('now')-2440587.5)*86400000 AS INTEGER)<?`,args:[coupon.couponId,coupon.code,coupon.revision,coupon.validUntil]};
}
type ConsumptionDocument={reference:string;kind:'BOOKING'|'ORDER';orderId?:string;bookings:{key:string;bookingId:string}[]};
function consumeCouponStatement(coupon:CouponQuote,consumptionKey:string,ownerId:string,agencyId:string|null,document:ConsumptionDocument,now:number){
 return db().prepare(`INSERT INTO coupon_redemptions(id,coupon_id,consumption_key,owner_id,agency_id,code,coupon_revision,discount_krw,document,created_at) SELECT ?,c.id,?,?,?,c.code,c.revision,?,json_object('reference',?,'kind',?,'bookings',json(?),'quote',json(?),'definition',json(c.document)),? FROM coupons c WHERE c.id=? AND c.code=? AND c.revision=?`).bind(crypto.randomUUID(),consumptionKey,ownerId,agencyId,coupon.discountKrw,document.reference,document.kind,JSON.stringify(document.bookings),JSON.stringify(coupon),now,coupon.couponId,coupon.code,coupon.revision);
}
// A use is never recorded for an absent/replayed intake or a partially created
// order. The assertion, use and all booking/stock writes share the caller batch.
export function consumeCouponStatements(coupon:CouponQuote,consumptionKey:string,ownerId:string,agencyId:string|null,document:ConsumptionDocument,now=Date.now()){
 const links=document.bookings;if(!links.length||links.length>20||new Set(links.map(l=>l.key)).size!==links.length||new Set(links.map(l=>l.bookingId)).size!==links.length||document.kind==='BOOKING'&&(links.length!==1||consumptionKey!=='booking:'+links[0].bookingId)||document.kind==='ORDER'&&(!document.orderId||consumptionKey!=='order:'+document.orderId))throw new AppError('Coupon consumption links are incomplete.',500);
 const guard=couponConsumptionGuard(coupon),mapping=JSON.stringify(links),marker=crypto.randomUUID(),sql=`${guard.sql} AND (SELECT COUNT(*) FROM json_each(?) j JOIN bookings b ON b.id=json_extract(j.value,'$.bookingId') WHERE b.owner_id=? AND b.agency_id IS ? AND json_extract(b.snapshot,'$.coupon.couponId')=? AND json_extract(b.snapshot,'$.coupon.code')=? AND json_extract(b.snapshot,'$.coupon.revision')=? AND json_extract(b.snapshot,'$.coupon.lineKey')=json_extract(j.value,'$.key') AND b.total=json_extract(b.snapshot,'$.coupon.totalKrw'))=? AND (SELECT SUM(CAST(json_extract(b.snapshot,'$.coupon.discountKrw') AS INTEGER)) FROM json_each(?) j JOIN bookings b ON b.id=json_extract(j.value,'$.bookingId'))=?`,args=[...guard.args,mapping,ownerId,agencyId,coupon.couponId,coupon.code,coupon.revision,links.length,mapping,coupon.discountKrw];
 const parent=document.kind==='ORDER'?{sql:`EXISTS(SELECT 1 FROM orders WHERE id=? AND reference=? AND owner_id=? AND agency_id IS ?) AND (SELECT COUNT(*) FROM order_items WHERE order_id=?)=? AND NOT EXISTS(SELECT 1 FROM json_each(?) j WHERE NOT EXISTS(SELECT 1 FROM order_items i WHERE i.order_id=? AND i.booking_id=json_extract(j.value,'$.bookingId') AND i.line_key=json_extract(j.value,'$.key')))`,args:[document.orderId,document.reference,ownerId,agencyId,document.orderId,links.length,mapping,document.orderId]}:{sql:'EXISTS(SELECT 1 FROM bookings WHERE id=? AND reference=?)',args:[links[0].bookingId,document.reference]};
 return [db().prepare('INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN '+sql+' AND '+parent.sql+' THEN 1 ELSE 0 END').bind(marker,...args,...parent.args),consumeCouponStatement(coupon,consumptionKey,ownerId,agencyId,document,now),db().prepare('DELETE FROM mutation_guards WHERE id=?').bind(marker)];
}
