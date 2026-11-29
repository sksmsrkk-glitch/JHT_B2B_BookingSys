import {currencyDigits,decimalInteger,convertCost} from './procurement-types';
import {couponLocales,type CouponDefinition,type CouponPeriod,type CouponLine,type CouponCalculation} from './coupon-types';

// The source's documented use policy is non-refundable: a successfully created
// order consumes one use even if it is later rejected, cancelled or refunded.
export const couponUsagePolicy='CONSUME_ON_ORDER_NO_RESTORE' as const;
const fail=(message='Check the coupon settings.'):never=>{throw Error(message)};
const record=(v:any)=>!!v&&typeof v==='object'&&!Array.isArray(v);
function text(v:any,max:number,required=false,multiline=false){if(typeof v!=='string'||v.length>max||(multiline?/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/:/[\u0000-\u001f\u007f]/).test(v))fail();const s=v.trim();if(required&&!s)fail();return s;}
export function couponId(v:any){const id=text(v,80,true);if(!/^[a-zA-Z0-9_-]+$/.test(id))fail();return id;}
export function couponCode(v:any){if(typeof v!=='string'||!/^[a-zA-Z0-9]{4,8}$/.test(v))fail('Coupon codes require 4–8 case-sensitive letters or numbers.');return v;}
function integer(v:any,min=0,max=1000000000000){if(!Number.isSafeInteger(v)||v<min||v>max)fail();return v as number;}
export function couponDate(v:any){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v)fail('Check the coupon date.');return v;}
function periods(v:any):CouponPeriod[]{
 if(!Array.isArray(v)||v.length>20)fail();
 const out:CouponPeriod[]=v.map((p:any)=>{if(!record(p)||Object.keys(p).some(k=>!['from','to'].includes(k)))fail();const from=p.from===''?'':couponDate(p.from),to=p.to===''?'':couponDate(p.to);if(!from&&!to||from&&to&&from>to)fail('Enter at least one valid boundary for each coupon period.');return {from,to};});
 out.sort((a,b)=>a.from.localeCompare(b.from)||a.to.localeCompare(b.to));
 if(new Set(out.map(p=>JSON.stringify(p))).size!==out.length)fail();return out;
}
export function couponMinor(v:any,currency:string){
 if(!Object.hasOwn(currencyDigits,currency))fail('Select a supported coupon currency.');
 if(typeof v==='number'){if(!Number.isFinite(v)||v<0||v>10000000000)fail();const n=v*10**currencyDigits[currency],rounded=Math.round(n);if(!Number.isSafeInteger(rounded)||Math.abs(n-rounded)>.00001)fail('Check the coupon currency decimal places.');return integer(rounded);}
 if(typeof v!=='string')fail();return decimalInteger(v,currencyDigits[currency]);
}
export function normalizeCoupon(v:any):CouponDefinition{
 const keys=['id','code','name','names','memo','status','currency','type','value','minimumMinor','maximumMinor','usageLimit','bookingPeriods','travelPeriods','weekdays','scope','targets'];
 if(!record(v)||Object.keys(v).some(k=>!keys.includes(k)))fail();
 const id=couponId(v.id),code=couponCode(v.code),name=text(v.name,120,true),memo=text(v.memo,200,false,true),currency=v.currency;
 if(!Object.hasOwn(currencyDigits,currency)||!['ACTIVE','DISABLED'].includes(v.status)||!['FIXED','PERCENT'].includes(v.type)||!['ALL','INCLUDE','EXCLUDE'].includes(v.scope))fail();
 const names:CouponDefinition['names']={};if(!record(v.names)||Object.keys(v.names).some(k=>!couponLocales.includes(k as any)))fail();for(const l of couponLocales){if(v.names[l]!==undefined){const n=text(v.names[l],120);if(n)names[l]=n;}}
 const value=integer(v.value,1,v.type==='PERCENT'?99:1000000000000),minimumMinor=integer(v.minimumMinor),maximumMinor=v.maximumMinor===null?null:integer(v.maximumMinor,1),usageLimit=v.usageLimit===null?null:integer(v.usageLimit,1,1000000000);
 if(v.type==='FIXED'&&maximumMinor!==null)fail('A fixed coupon cannot have a percentage-discount cap.');
 if(!Array.isArray(v.weekdays)||!v.weekdays.length||v.weekdays.some((d:any)=>!Number.isInteger(d)||d<0||d>6)||new Set(v.weekdays).size!==v.weekdays.length)fail();
 if(!Array.isArray(v.targets)||v.targets.length>1000||v.scope==='ALL'&&v.targets.length||v.scope!=='ALL'&&!v.targets.length)fail('Select the coupon product scope.');
 const targets=v.targets.map((t:any)=>{if(!record(t)||Object.keys(t).some(k=>!['productId','packageIds'].includes(k)))fail();const productId=couponId(t.productId);if(t.packageIds===null)return {productId,packageIds:null};if(!Array.isArray(t.packageIds)||!t.packageIds.length||t.packageIds.length>100)fail();const packageIds=t.packageIds.map(couponId).sort();if(new Set(packageIds).size!==packageIds.length)fail();return {productId,packageIds};}).sort((a:any,b:any)=>a.productId.localeCompare(b.productId));
 if(new Set(targets.map((t:any)=>t.productId)).size!==targets.length)fail();
 return {id,code,name,names,memo,status:v.status,currency,type:v.type,value,minimumMinor,maximumMinor,usageLimit,bookingPeriods:periods(v.bookingPeriods),travelPeriods:periods(v.travelPeriods),weekdays:[...v.weekdays].sort(),scope:v.scope,targets};
}
export const couponImmutableTerms=(c:CouponDefinition)=>({code:c.code,currency:c.currency,type:c.type,value:c.value,minimumMinor:c.minimumMinor,maximumMinor:c.maximumMinor,usageLimit:c.usageLimit});
export function assertCouponEdit(before:CouponDefinition,after:CouponDefinition){if(before.id!==after.id||JSON.stringify(couponImmutableTerms(before))!==JSON.stringify(couponImmutableTerms(after)))fail('Saved coupon codes and discount rules are immutable. Create another coupon.');}
export function couponInPeriod(date:string,periods:CouponPeriod[]){return !periods.length||periods.some(p=>(!p.from||date>=p.from)&&(!p.to||date<=p.to));}
export function couponEligible(c:CouponDefinition,line:CouponLine){
 if(!couponInPeriod(line.serviceDate,c.travelPeriods)||!c.weekdays.includes(new Date(line.serviceDate).getUTCDay()))return false;
 const target=c.targets.find(t=>t.productId===line.productId),matches=!!target&&(target.packageIds===null||target.packageIds.includes(line.packageId));
 return c.scope==='ALL'||(c.scope==='INCLUDE'?matches:!matches);
}
export function assertCouponAvailable(c:CouponDefinition,bookingDate:string,used:number,portalEnabled:boolean){
 couponDate(bookingDate);integer(used,0,Number.MAX_SAFE_INTEGER);
 if(!portalEnabled||c.status!=='ACTIVE'||!couponInPeriod(bookingDate,c.bookingPeriods)||c.usageLimit!==null&&used>=c.usageLimit)fail('This coupon is unavailable or has reached its usage limit.');
}
const rounded=(n:bigint,d:bigint)=>Number((n+d/BigInt(2))/d);
// One deterministic whole-order reduction, then largest-remainder allocation.
// JHT applies this after agency pricing, product promotion, add-ons and KRW FX.
// The source guide does not establish that interoperation/rounding order.
export function calculateCoupon(c:CouponDefinition,lines:CouponLine[],options:{bookingDate:string;used:number;portalEnabled:boolean;fxMicros:number;locale?:string}):CouponCalculation{
 assertCouponAvailable(c,options.bookingDate,options.used,options.portalEnabled);const fx=integer(options.fxMicros,1,1000000000000);if(c.currency==='KRW'&&fx!==1000000)fail('KRW coupons use the KRW base exchange rate.');
 if(!Array.isArray(lines)||!lines.length||lines.length>20)fail('Check the coupon order lines.');const keys=new Set<string>();
 const rows=lines.map(l=>{couponId(l.key);couponId(l.productId);if(l.packageId)couponId(l.packageId);couponDate(l.serviceDate);integer(l.totalKrw,0,10000000000);if(keys.has(l.key))fail('Coupon order keys must be unique.');keys.add(l.key);return {key:l.key,eligible:couponEligible(c,l),beforeKrw:l.totalKrw,discountKrw:0,afterKrw:l.totalKrw};});
 const beforeKrw=rows.reduce((n,r)=>n+r.beforeKrw,0),eligibleKrw=rows.filter(r=>r.eligible).reduce((n,r)=>n+r.beforeKrw,0);if(!eligibleKrw)fail('No order item is eligible for this coupon.');
 // Compare exact rational values. Do not round an amount up across a minimum.
 if(BigInt(eligibleKrw)*BigInt(10)**BigInt(currencyDigits[c.currency])*BigInt(1000000)<BigInt(c.minimumMinor)*BigInt(fx))fail('The eligible purchase amount is below the coupon minimum.');
 let discountKrw=c.type==='FIXED'?convertCost(c.value,c.currency,fx):rounded(BigInt(eligibleKrw)*BigInt(c.value),BigInt(100));
 if(c.maximumMinor!==null)discountKrw=Math.min(discountKrw,convertCost(c.maximumMinor,c.currency,fx));
 if(discountKrw<=0||discountKrw>=eligibleKrw)fail('The coupon must leave a positive eligible order amount.');
 const weighted=rows.filter(r=>r.eligible&&r.beforeKrw>0).map(r=>{const raw=BigInt(discountKrw)*BigInt(r.beforeKrw);return {row:r,amount:Number(raw/BigInt(eligibleKrw)),remainder:raw%BigInt(eligibleKrw)};});
 let remaining=discountKrw-weighted.reduce((n,r)=>n+r.amount,0);const ranked=[...weighted].sort((a,b)=>a.remainder===b.remainder?(a.row.key<b.row.key?-1:1):a.remainder>b.remainder?-1:1);for(const r of ranked){if(remaining<=0)break;r.amount++;remaining--;}
 for(const r of weighted){r.row.discountKrw=r.amount;r.row.afterKrw=r.row.beforeKrw-r.amount;}
 const name=c.names[options.locale as keyof typeof c.names]||c.name;
 return {couponId:c.id,code:c.code,name,names:{...c.names},currency:c.currency,fxMicros:fx,ruleVersion:1,eligibleKrw,discountKrw,beforeKrw,totalKrw:beforeKrw-discountKrw,allocations:rows};
}
