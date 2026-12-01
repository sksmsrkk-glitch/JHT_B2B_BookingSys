import {env} from 'cloudflare:workers';
import {AppError,clean,digest} from './booking-logic';
import {authorizedRun,type AuthorizationGuard} from './authorization-transaction';
import type {PortalUser} from './partners';
import {orderSource,orderVersionGuard,orderFulfillmentGuard} from './order-source';
import {unfulfilledSql} from './fulfillment-sql';
import {cancellationPolicyEstimate,cancellationPolicySourceSql,type CancellationPolicyBasis,type CancellationPolicyEstimate} from './cancellation-policy';
import {cancellationPolicyClockSql} from './cancellation-policy-quotes';

export type CancellationOperationKind='BOOKING'|'ORDER';
export type CancellationOperationDocument={version:1;scopeKind:CancellationOperationKind;scopeId:string;targetVersion:string;asOf:number;expiresAt:number;lines:CancellationPolicyEstimate[]};
type PolicyIntent={quoteId:string;reviewed:boolean;overrides:[string,string][];fingerprint:string};
export type PreparedCancellationOperation={kind:CancellationOperationKind;scopeId:string;actor:string;quoteId:string;source:string;document:string;fingerprint:string;guard:AuthorizationGuard};
const db=()=>{if(!env.DB)throw new AppError('CPO_DATABASE',503);return env.DB;};
const open="('PENDING','AWAITING_CONSENT','CONSENTED')";
const combine=(guards:AuthorizationGuard[]):AuthorizationGuard=>({sql:guards.map(g=>'('+g.sql+')').join(' AND '),args:guards.flatMap(g=>g.args)});
function identifier(v:unknown){if(typeof v!=='string'||!/^[a-zA-Z0-9-]{8,100}$/.test(v))throw new AppError('CPO_INPUT');return v;}
function targetVersion(kind:CancellationOperationKind,input:any){const v=kind==='BOOKING'?input.expectedVersion:input.versionToken;if(kind==='BOOKING'?!Number.isSafeInteger(v)||v<0:typeof v!=='string'||!/^[a-f0-9]{64}$/.test(v))throw new AppError('CPO_INPUT');return String(v);}
function bounded(...values:string[]){if(values.some(v=>new TextEncoder().encode(v).length>262144))throw new AppError('CPO_SIZE',413);}

// The ordered vector contains booked commercial rules only, never guest/contact data.
export function cancellationOperationSourceSql(kind:CancellationOperationKind){return kind==='BOOKING'
 ? '(SELECT json_array(json('+cancellationPolicySourceSql('cb')+')) FROM bookings cb WHERE cb.id=?)'
 : '(SELECT (SELECT json_group_array(json(ordered.basis)) FROM (SELECT '+cancellationPolicySourceSql('cb')+' AS basis FROM order_items ci JOIN bookings cb ON cb.id=ci.booking_id WHERE ci.order_id=co.id ORDER BY ci.position) ordered) FROM orders co WHERE co.id=?)';}

export function cancellationOperationEligibility(kind:CancellationOperationKind,id:string):AuthorizationGuard{
 const predicate="cb.status IN ('REQUESTED','CONFIRMED') AND "+unfulfilledSql('cb.id')+" AND NOT EXISTS(SELECT 1 FROM cancellation_requests cr WHERE cr.booking_id=cb.id AND cr.status IN "+open+") AND NOT EXISTS(SELECT 1 FROM change_requests cr WHERE cr.booking_id=cb.id AND cr.status IN "+open+") AND NOT EXISTS(SELECT 1 FROM booking_emails cm WHERE cm.booking_id=cb.id AND cm.status IN ('SENDING','UNKNOWN'))";
 if(kind==='BOOKING')return {sql:'EXISTS(SELECT 1 FROM bookings cb WHERE cb.id=? AND '+predicate+')',args:[id]};
 return {sql:"EXISTS(SELECT 1 FROM order_items ci JOIN bookings cb ON cb.id=ci.booking_id WHERE ci.order_id=? AND cb.status IN ('REQUESTED','CONFIRMED')) AND NOT EXISTS(SELECT 1 FROM order_items ci JOIN bookings cb ON cb.id=ci.booking_id WHERE ci.order_id=? AND cb.status IN ('REQUESTED','CONFIRMED') AND NOT ("+predicate+")) AND NOT EXISTS(SELECT 1 FROM order_items ci JOIN cancellation_requests cr ON cr.booking_id=ci.booking_id WHERE ci.order_id=? AND cr.status IN "+open+") AND NOT EXISTS(SELECT 1 FROM order_items ci JOIN change_requests cr ON cr.booking_id=ci.booking_id WHERE ci.order_id=? AND cr.status IN "+open+") AND NOT EXISTS(SELECT 1 FROM order_items ci JOIN booking_emails cm ON cm.booking_id=ci.booking_id WHERE ci.order_id=? AND cm.status IN ('SENDING','UNKNOWN'))",args:[id,id,id,id,id]};
}

async function currentSource(kind:CancellationOperationKind,id:string){const row=await db().prepare('SELECT '+cancellationOperationSourceSql(kind)+' AS source').bind(id).first<any>();if(!row?.source)throw new AppError('CPO_NOT_FOUND',404);const lines=JSON.parse(row.source) as CancellationPolicyBasis[];if(!Array.isArray(lines)||!lines.length||lines.length>20)throw new AppError('CPO_SOURCE',409);bounded(row.source);return {text:row.source,lines};}
function sourceGuard(kind:CancellationOperationKind,id:string,source:string){return combine([{sql:cancellationOperationSourceSql(kind)+'=?',args:[id,source]},cancellationOperationEligibility(kind,id)]);}
export function cancellationOperationDocument(kind:CancellationOperationKind,id:string,version:string,bases:CancellationPolicyBasis[],now:number):CancellationOperationDocument{
 const lines=bases.filter(b=>['REQUESTED','CONFIRMED'].includes(b.bookingStatus)).map(b=>cancellationPolicyEstimate(b,now));if(!lines.length)throw new AppError('CPO_SOURCE',409);
 return {version:1,scopeKind:kind,scopeId:id,targetVersion:version,asOf:now,expiresAt:Math.min(...lines.map(l=>l.expiresAt)),lines};
}
const view=(r:any)=>({id:r.id,document:JSON.parse(r.document) as CancellationOperationDocument,expiresAt:r.expires_at,expired:r.expires_at<=Date.now()});

export async function previewCancellationOperation(kind:CancellationOperationKind,input:any,user:PortalUser,authorization:AuthorizationGuard){
 const id=identifier(kind==='BOOKING'?input.bookingId:input.orderId),version=targetVersion(kind,input),key=identifier(input.requestKey),fingerprint=await digest({kind,id,version});
 const extras:AuthorizationGuard[]=[];
 if(kind==='ORDER'){const source=await orderSource(id,user,true);if(source.operationFingerprint!==version)throw new AppError('CPO_SOURCE',409);extras.push(orderVersionGuard(id,source.rows),orderFulfillmentGuard(id,source.rows));}
 const current=await currentSource(kind,id);if(kind==='BOOKING'&&String(current.lines[0].bookingVersion)!==version)throw new AppError('CPO_SOURCE',409);
 const guard=combine([authorization,sourceGuard(kind,id,current.text),...extras]);
 let row=await db().prepare('SELECT * FROM cancellation_operation_quotes WHERE actor=? AND request_key=?').bind(user.userId,key).first<any>();
 if(row){if(row.fingerprint!==fingerprint)throw new AppError('CPO_KEY',409);const allowed=await db().prepare('SELECT 1 AS valid WHERE '+guard.sql+' AND ?=?').bind(...guard.args,current.text,row.source_snapshot).first();if(!allowed)throw new AppError('CPO_SOURCE',409);return {quote:view(row),replayed:true};}
 const now=Date.now(),document=cancellationOperationDocument(kind,id,version,current.lines,now),text=JSON.stringify(document),quoteId=crypto.randomUUID();bounded(current.text,text);
 await authorizedRun(db(),db().prepare('INSERT INTO cancellation_operation_quotes(id,actor,request_key,fingerprint,scope_kind,scope_id,source_snapshot,document,expires_at,created_at) SELECT ?,?,?,?,?,?,?,?,?,? WHERE '+sourceGuard(kind,id,current.text).sql+' AND ?>'+cancellationPolicyClockSql+' ON CONFLICT(actor,request_key) DO NOTHING').bind(quoteId,user.userId,key,fingerprint,kind,id,current.text,text,document.expiresAt,now,...sourceGuard(kind,id,current.text).args,document.expiresAt),combine([authorization,...extras]));
 row=await db().prepare('SELECT * FROM cancellation_operation_quotes WHERE actor=? AND request_key=?').bind(user.userId,key).first<any>();if(!row)throw new AppError('CPO_SOURCE',409);if(row.fingerprint!==fingerprint)throw new AppError('CPO_KEY',409);
 if(!await db().prepare('SELECT 1 AS valid WHERE '+guard.sql).bind(...guard.args).first())throw new AppError('CPO_SOURCE',409);return {quote:view(row),replayed:row.id!==quoteId};
}

export async function cancellationOperationIntent(input:any):Promise<PolicyIntent>{
 const quoteId=input.policyQuoteId===undefined?'':identifier(input.policyQuoteId);if(input.policyReviewed!==undefined&&typeof input.policyReviewed!=='boolean')throw new AppError('CPO_INPUT');
 const raw=input.policyOverrides??{};if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length>20)throw new AppError('CPO_INPUT');
 const overrides=Object.keys(raw).sort().map(id=>{identifier(id);if(typeof raw[id]!=='string'||raw[id].length>1000)throw new AppError('CPO_INPUT');return [id,clean(raw[id],1000)] as [string,string];});
 const reviewed=input.policyReviewed===true;if(!quoteId&&(reviewed||overrides.length))throw new AppError('CPO_REVIEW',409);return {quoteId,reviewed,overrides,fingerprint:await digest({quoteId,reviewed,overrides})};
}
export async function cancellationOperationReplay(parentId:string,kind:CancellationOperationKind,input:any,actor:string){const intent=await cancellationOperationIntent(input),row=await db().prepare('SELECT actor,request_fingerprint FROM cancellation_operation_reviews WHERE '+(kind==='BOOKING'?'booking_event_id':'order_operation_id')+'=?').bind(parentId).first<any>();if(row?row.actor!==actor||row.request_fingerprint!==intent.fingerprint:!!intent.quoteId||intent.reviewed||intent.overrides.length>0)throw new AppError('CPO_KEY',409);}

export async function prepareCancellationOperation(kind:CancellationOperationKind,id:string,input:any,actor:string,financeAuthorization:AuthorizationGuard|null,now=Date.now()):Promise<PreparedCancellationOperation>{
 const intent=await cancellationOperationIntent(input),current=await currentSource(kind,id),version=targetVersion(kind,input);let document:CancellationOperationDocument;
 const guards=[sourceGuard(kind,id,current.text)];
 if(intent.quoteId){
  if(!intent.reviewed)throw new AppError('CPO_REVIEW',409);
  const quote=await db().prepare('SELECT * FROM cancellation_operation_quotes WHERE id=? AND actor=? AND scope_kind=? AND scope_id=?').bind(intent.quoteId,actor,kind,id).first<any>();if(!quote)throw new AppError('CPO_NOT_FOUND',404);if(quote.expires_at<=now)throw new AppError('CPO_EXPIRED',409);if(quote.source_snapshot!==current.text)throw new AppError('CPO_SOURCE',409);document=JSON.parse(quote.document);if(document.targetVersion!==version)throw new AppError('CPO_SOURCE',409);
  guards.push({sql:'EXISTS(SELECT 1 FROM cancellation_operation_quotes cq WHERE cq.id=? AND cq.actor=? AND cq.scope_kind=? AND cq.scope_id=? AND cq.source_snapshot='+cancellationOperationSourceSql(kind)+' AND cq.expires_at>MAX(?,'+cancellationPolicyClockSql+') AND NOT EXISTS(SELECT 1 FROM cancellation_operation_reviews used WHERE used.quote_id=cq.id))',args:[quote.id,actor,kind,id,id,now]});
 }else throw new AppError('CPO_REVIEW',409);
 const overrides=new Map(intent.overrides),known=new Set(document.lines.map(l=>l.bookingId));if([...overrides.keys()].some(id=>!known.has(id)))throw new AppError('CPO_INPUT');
 const needsFinance=document.lines.some(l=>l.amount!==null&&l.amount>0);if(needsFinance){if(!financeAuthorization)throw new AppError('CPO_FINANCE',403);guards.push(financeAuthorization);}
 const lines=document.lines.map(estimate=>{const reason=overrides.get(estimate.bookingId)??'';if(estimate.amount!==null&&estimate.amount>0&&reason.length<2)throw new AppError('CPO_OVERRIDE',409);return {bookingId:estimate.bookingId,estimate,appliedFee:0,overrideReason:reason};});
 const audit=JSON.stringify({version:1,scopeKind:kind,scopeId:id,mode:'REVIEWED',previewAsOf:document.asOf,lines});bounded(current.text,audit);
 return {kind,scopeId:id,actor,quoteId:intent.quoteId,source:current.text,document:audit,fingerprint:intent.fingerprint,guard:combine(guards)};
}

export function cancellationOperationReviewStatement(prepared:PreparedCancellationOperation,parentId:string,now:number){
 const booking=prepared.kind==='BOOKING',parent=booking?'booking_status_events':'order_operations',predicate=booking?"to_status='CANCELLED'":"operation='CANCELLED'";
 return db().prepare('INSERT INTO cancellation_operation_reviews(id,quote_id,scope_kind,scope_id,booking_event_id,order_operation_id,actor,request_fingerprint,source_snapshot,document,created_at) SELECT ?,?,?,?,?,?,?,?,?,?,? FROM '+parent+' WHERE id=? AND '+predicate).bind(crypto.randomUUID(),prepared.quoteId,prepared.kind,prepared.scopeId,booking?parentId:null,booking?null:parentId,prepared.actor,prepared.fingerprint,prepared.source,prepared.document,now,parentId);
}
export function projectCancellationOperationReview(document:string|null|undefined,internal:boolean,bookingId?:string){if(!document)return null;const value=JSON.parse(document);if(bookingId)value.lines=value.lines.filter((line:any)=>line.bookingId===bookingId);if(!internal)for(const line of value.lines)delete line.overrideReason;return value;}
export async function cancellationOperationReview(parentId:string,kind:CancellationOperationKind,internal:boolean){const row=await db().prepare('SELECT document FROM cancellation_operation_reviews WHERE '+(kind==='BOOKING'?'booking_event_id':'order_operation_id')+'=?').bind(parentId).first<any>();return projectCancellationOperationReview(row?.document,internal);}
