import {env} from 'cloudflare:workers';
import {AppError} from './booking-logic';
import {revision,today} from './commerce';
import {calculateCoupon,couponCode,couponDate,normalizeCoupon} from './coupon-core';
import type {CouponLine} from './coupon-types';
import type {CouponQuote} from './coupon-consumption';
const db=()=>{if(!env.DB)throw new AppError('Database connection required.',503);return env.DB;};
export async function quoteCoupon(items:{key:string;snapshot:any}[],input:unknown,locale:string,expectedRevision:number):Promise<CouponQuote|null>{
 if(input===undefined||input==='')return null;let code:string;try{code=couponCode(input)}catch(e){throw new AppError((e as Error).message);}
 const rows=await db().batch<any>([db().prepare('SELECT c.*,(SELECT COUNT(*) FROM coupon_redemptions r WHERE r.coupon_id=c.id) AS used FROM coupons c WHERE c.code=?').bind(code),db().prepare("SELECT enabled FROM coupon_settings WHERE id='global'"),db().prepare("SELECT COALESCE((SELECT revision FROM commerce_state WHERE id='global'),0) AS revision")]),row=rows[0].results[0];
 if(!row||rows[2].results[0].revision!==expectedRevision)throw new AppError('This coupon is unavailable or pricing changed. Recalculate the order.',409);
 let coupon;try{coupon=normalizeCoupon(JSON.parse(row.document))}catch{throw new AppError('Coupon settings need an operator review.',409);}
 const date=today();let fxMicros=1000000;
 if(coupon.currency!=='KRW'){
  const source=await db().prepare('SELECT document FROM exchange_rates WHERE currency=?').bind(coupon.currency).first<any>();let rate:any;
  try{rate=source?JSON.parse(source.document):null;if(!rate||rate.currency!==coupon.currency||!Number.isFinite(rate.rate)||rate.rate<=0||couponDate(rate.from)>date||couponDate(rate.to)<date)throw Error();fxMicros=Math.round(rate.rate*1000000);}catch{throw new AppError('A valid configured exchange rate is required for this coupon.',409);}
 }
 const lines:CouponLine[]=items.map(i=>({key:i.key,productId:i.snapshot.product.id,packageId:i.snapshot.selection?.packageId??'',serviceDate:i.snapshot.serviceDate,totalKrw:i.snapshot.total}));
 let result;try{result=calculateCoupon(coupon,lines,{bookingDate:date,used:row.used,portalEnabled:!!rows[1].results[0]?.enabled,fxMicros,locale})}catch(e){throw new AppError((e as Error).message,409);}
 if(expectedRevision!==await revision())throw new AppError('Pricing changed. Recalculate the coupon.',409);
 // Requote at a Korea booking-date boundary so a date-limited coupon or FX
 // cannot be accepted from yesterday's quote after midnight.
 const validUntil=Date.parse(date+'T00:00:00+09:00')+86400000;
 return {...result,revision:row.revision,validUntil};
}
export function attachCoupon(items:{key:string;snapshot:any}[],coupon:CouponQuote|null){
 if(!coupon)return items;
 return items.map(i=>{const allocation=coupon.allocations.find(a=>a.key===i.key);if(!allocation)throw new AppError('Coupon order allocation is incomplete.',500);return {...i,snapshot:{...i.snapshot,total:allocation.afterKrw,coupon:{couponId:coupon.couponId,revision:coupon.revision,code:coupon.code,name:coupon.name,names:coupon.names,currency:coupon.currency,fxMicros:coupon.fxMicros,ruleVersion:coupon.ruleVersion,lineKey:i.key,beforeKrw:allocation.beforeKrw,discountKrw:allocation.discountKrw,orderDiscountKrw:coupon.discountKrw,orderBeforeKrw:coupon.beforeKrw,totalKrw:allocation.afterKrw}}};});
}
