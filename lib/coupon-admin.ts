import {env} from 'cloudflare:workers';
import {AppError,clean,digest} from './booking-logic';
import {revision,listProducts} from './commerce';
import {authorizedBatch,type AuthorizationGuard} from './authorization-transaction';
import {assertCouponEdit,couponId,normalizeCoupon,couponUsagePolicy} from './coupon-core';
import type {CouponDefinition} from './coupon-types';
const db=()=>{if(!env.DB)throw new AppError('Database connection required.',503);return env.DB;};
const canonical=(v:any):any=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
function normalize(v:any){try{return normalizeCoupon(v)}catch(e){throw new AppError((e as Error).message);}}
export async function couponAdminOverview(){
 const r=await db().batch<any>([db().prepare('SELECT c.*,COUNT(r.id) AS used FROM coupons c LEFT JOIN coupon_redemptions r ON r.coupon_id=c.id GROUP BY c.id ORDER BY c.updated_at DESC,c.id LIMIT 1001'),db().prepare("SELECT * FROM coupon_settings WHERE id='global'"),db().prepare('SELECT id,coupon_id,actor,operation,reason,revision,before_json,after_json,created_at FROM coupon_events ORDER BY created_at DESC,id DESC LIMIT 80'),db().prepare("SELECT COALESCE((SELECT revision FROM commerce_state WHERE id='global'),0) AS revision")]);
 return {revision:r[3].results[0].revision,coupons:r[0].results.slice(0,1000).map(c=>{const document:CouponDefinition=JSON.parse(c.document);return {...document,revision:c.revision,updatedAt:c.updated_at,used:c.used,remaining:document.usageLimit===null?null:Math.max(0,document.usageLimit-c.used)};}),truncated:r[0].results.length>1000,settings:{enabled:!!r[1].results[0]?.enabled},usagePolicy:couponUsagePolicy,events:r[2].results.map(e=>({id:e.id,couponId:e.coupon_id,actor:e.actor,operation:e.operation,reason:e.reason,revision:e.revision,before:JSON.parse(e.before_json),after:JSON.parse(e.after_json),createdAt:e.created_at}))};
}
export async function couponChoices(){return {products:(await listProducts(true)).map(p=>({id:p.id,title:p.title,status:p.status,packages:p.sellingModel?.packages.map(k=>({id:k.id,name:k.name,enabled:k.enabled}))??[]}))};}
async function references(c:CouponDefinition){
 if(!c.targets.length)return;const products=await listProducts(true);
 for(const t of c.targets){const p=products.find(p=>p.id===t.productId);if(!p||t.packageIds!==null&&t.packageIds.some(id=>!p.sellingModel?.packages.some(k=>k.id===id)))throw new AppError('Check the coupon product and package targets.');}
}
export async function couponHistory(params:URLSearchParams){
 const page=Number(params.get('page')||1);if(!Number.isSafeInteger(page)||page<1||page>100000)throw new AppError('Check the coupon history page.');
 const coupon=params.get('couponId')||'',code=clean(params.get('code')||'',8),order=clean(params.get('order')||'',80),customer=clean(params.get('customer')||'',120),args:any[]=[],where=['1=1'];
 if(coupon){try{couponId(coupon)}catch{throw new AppError('Check the coupon ID.');}where.push('r.coupon_id=?');args.push(coupon);}
 if(code){where.push('r.code=?');args.push(code);}
 if(order){where.push("json_extract(r.document,'$.reference') LIKE ? ESCAPE '\\'");args.push('%'+order.replace(/[\\%_]/g,x=>'\\'+x)+'%');}
 if(customer){where.push("(r.owner_id=? OR r.agency_id=? OR COALESCE(a.name,'') LIKE ? ESCAPE '\\' OR COALESCE(pa.name,'') LIKE ? ESCAPE '\\' OR COALESCE(pa.code,'') LIKE ? ESCAPE '\\')");const needle='%'+customer.replace(/[\\%_]/g,x=>'\\'+x)+'%';args.push(customer,customer,needle,needle,needle);}
 const from=params.get('from'),to=params.get('to');for(const [key,v]of [['from',from],['to',to]] as const){if(v!==null){if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v)throw new AppError('Check the coupon history date.');where.push('r.created_at'+(key==='from'?'>=':'<')+'?');args.push(Date.parse(v+'T00:00:00+09:00')+(key==='to'?86400000:0));}}
 if(from&&to&&from>to)throw new AppError('Check the coupon history period.');
 const sql=' FROM coupon_redemptions r LEFT JOIN partner_agencies a ON a.id=r.agency_id LEFT JOIN partner_accounts pa ON pa.user_id=r.owner_id WHERE '+where.join(' AND '),r=await db().batch<any>([db().prepare('SELECT COUNT(*) AS total,SUM(r.discount_krw) AS discountKrw'+sql).bind(...args),db().prepare("SELECT r.*,a.name AS agency_name,pa.name AS customer_name,pa.code AS account_code,(SELECT order_id FROM order_items WHERE booking_id=json_extract(r.document,'$.bookings[0].bookingId')) AS linked_order_id"+sql+' ORDER BY r.created_at DESC,r.id DESC LIMIT 50 OFFSET ?').bind(...args,(page-1)*50)]);
 return {page,pageSize:50,total:r[0].results[0].total,discountKrw:r[0].results[0].discountKrw??0,usagePolicy:couponUsagePolicy,records:r[1].results.map(r=>({id:r.id,couponId:r.coupon_id,code:r.code,ownerId:r.owner_id,agencyId:r.agency_id,agencyName:r.agency_name??'',customerName:r.customer_name??'',accountCode:r.account_code??'',orderId:r.linked_order_id??'',couponRevision:r.coupon_revision,discountKrw:r.discount_krw,document:JSON.parse(r.document),createdAt:r.created_at}))};
}
export async function editCoupon(input:any,actor:string,authorization:AuthorizationGuard){
 const phase=input.phase,expected=input.revision,op=input.op,key=clean(input.requestKey,100),reason=clean(input.reason,1000);
 if(!['PREVIEW','APPLY'].includes(phase)||!['DEFINITION','SETTINGS'].includes(op)||!Number.isSafeInteger(expected)||expected<0)throw new AppError('Check the coupon operation.');
 const fingerprint=await digest(canonical({...input,phase:'APPLY'})),replay=async()=>{if(!key)return null;const old=await db().prepare('SELECT fingerprint,revision FROM coupon_events WHERE actor=? AND request_key=?').bind(actor,key).first<any>();if(!old)return null;if(old.fingerprint!==fingerprint)throw new AppError('The coupon request key was used for different content.',409);return {revision:await revision(),appliedRevision:old.revision,replayed:true};};
 if(phase==='APPLY'){if(key.length<8||reason.length<2||input.reviewed!==true)throw new AppError('Review the coupon change and enter a reason.');const r=await replay();if(r)return r;}
 if(expected!==await revision())throw new AppError('Pricing changed. Refresh and review again.',409);
 let before:any,after:any,id='';const next=expected+1,now=Date.now(),statements:D1PreparedStatement[]=[];
 if(op==='DEFINITION'){
  const c=normalize(input.coupon);id=c.id;await references(c);const old=await db().prepare('SELECT document FROM coupons WHERE id=?').bind(id).first<any>();before=old?JSON.parse(old.document):null;after=c;
  if(before){try{assertCouponEdit(before,c)}catch(e){throw new AppError((e as Error).message,409);}}
  if(await db().prepare('SELECT id FROM coupons WHERE code=? AND id<>?').bind(c.code,id).first())throw new AppError('This case-sensitive coupon code already exists.',409);
  statements.push(db().prepare('INSERT INTO coupons(id,code,document,revision,updated_at) VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET document=excluded.document,revision=excluded.revision,updated_at=excluded.updated_at').bind(id,c.code,JSON.stringify(c),next,now));
 }else{
  if(typeof input.enabled!=='boolean')throw new AppError('Check the coupon portal switch.');const row=await db().prepare("SELECT enabled FROM coupon_settings WHERE id='global'").first<any>();before={enabled:!!row?.enabled};after={enabled:input.enabled};
  statements.push(db().prepare("INSERT INTO coupon_settings(id,enabled,revision,updated_at) VALUES('global',?,?,?) ON CONFLICT(id) DO UPDATE SET enabled=excluded.enabled,revision=excluded.revision,updated_at=excluded.updated_at").bind(Number(input.enabled),next,now));
 }
 const changed=JSON.stringify(before)!==JSON.stringify(after),previewHash=await digest(canonical({op,id,revision:expected,before,after}));if(phase==='PREVIEW')return {preview:{op,couponId:id,revision:expected,before,after,changed,previewHash}};
 if(input.previewHash!==previewHash)throw new AppError('The coupon preview changed. Review again.',409);if(!changed)return {revision:expected,changed:false};
 const marker=crypto.randomUUID(),event=crypto.randomUUID();
 try{await authorizedBatch(db(),[db().prepare("INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN COALESCE((SELECT revision FROM commerce_state WHERE id='global'),0)=? THEN 1 ELSE 0 END").bind(marker,expected),...statements,db().prepare('INSERT INTO coupon_events(id,coupon_id,actor,request_key,fingerprint,operation,reason,revision,before_json,after_json,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(event,id,actor,key,fingerprint,op,reason,next,JSON.stringify(before),JSON.stringify(after),now),db().prepare('INSERT INTO commerce_audit(id,actor,operation,summary,created_at) VALUES(?,?,?,?,?)').bind(event,actor,'coupon:'+op,reason,now),db().prepare("INSERT INTO commerce_state(id,revision) VALUES('global',?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision").bind(next),db().prepare('DELETE FROM mutation_guards WHERE id=?').bind(marker)],authorization);}catch(e){const r=await replay();if(r)return r;if(String(e).includes('mutation_guard_valid')||String(e).includes('coupons.code'))throw new AppError('Coupon settings or permissions changed. Review again.',409);throw e;}
 return {revision:next,appliedRevision:next,changed:true};
}
