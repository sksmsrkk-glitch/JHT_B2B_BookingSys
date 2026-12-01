import {env} from 'cloudflare:workers';
import {AppError,clean,digest} from './booking-logic';
import {authorizedRun,type AuthorizationGuard} from './authorization-transaction';
import {requirePartner,bookingScope,activePartnerGuard,type PortalUser} from './partners';
import {unfulfilledSql} from './fulfillment-sql';
import {cancellationPolicyEstimate,cancellationPolicySourceSql,type CancellationPolicyEstimate} from './cancellation-policy';
const db=()=>{if(!env.DB)throw new AppError('CPE_DATABASE',503);return env.DB};
export const cancellationPolicyClockSql="(CAST(strftime('%s','now') AS INTEGER)*1000+CAST(substr(strftime('%f','now'),4,3) AS INTEGER))";
const activeSql="b.status IN ('REQUESTED','CONFIRMED') AND "+unfulfilledSql('b.id')+" AND NOT EXISTS(SELECT 1 FROM change_requests cr WHERE cr.booking_id=b.id AND cr.status IN ('PENDING','AWAITING_CONSENT','CONSENTED')) AND NOT EXISTS(SELECT 1 FROM cancellation_requests cr WHERE cr.booking_id=b.id AND cr.status IN ('PENDING','AWAITING_CONSENT','CONSENTED'))";
function text(value:unknown,max:number){if(typeof value!=='string'||!value||value.length>max||clean(value,max)!==value)throw new AppError('CPE_INPUT');return value;}
export function cancellationQuoteId(value:unknown){if(value===undefined)return '';const id=text(value,80);if(!/^[a-zA-Z0-9-]{8,80}$/.test(id))throw new AppError('CPE_INPUT');return id;}
function version(value:unknown){if(!Number.isSafeInteger(value)||Number(value)<0)throw new AppError('CPE_INPUT');return value as number;}
function bounded(source:string,document:string){if(new TextEncoder().encode(source).length>32768||new TextEncoder().encode(document).length>32768)throw new AppError('CPE_SIZE',413);}
async function source(bookingId:string,scope:AuthorizationGuard){const row=await db().prepare('SELECT '+cancellationPolicySourceSql()+' AS source FROM bookings b WHERE b.id=? AND '+scope.sql).bind(bookingId,...scope.args).first<any>();if(!row)throw new AppError('CPE_NOT_FOUND',404);return {text:row.source,basis:JSON.parse(row.source)};}
async function fence(bookingId:string,scope:AuthorizationGuard,guard:AuthorizationGuard,expected:string){const row=await db().prepare('SELECT b.id FROM bookings b WHERE b.id=? AND '+scope.sql+' AND '+guard.sql+' AND '+activeSql+' AND '+cancellationPolicySourceSql()+'=?').bind(bookingId,...scope.args,...guard.args,expected).first();if(!row)throw new AppError('CPE_SOURCE',409);}
const view=(row:any)=>({id:row.id,estimate:JSON.parse(row.document) as CancellationPolicyEstimate,expiresAt:row.expires_at,expired:row.expires_at<=Date.now()});

export async function previewCancellationPolicy(input:any,user:PortalUser,internalCreate=false){
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!['op','bookingId','expectedVersion','requestKey'].includes(k)))throw new AppError('CPE_INPUT');
 const bookingId=text(input.bookingId,80),expectedVersion=version(input.expectedVersion),requestKey=text(input.requestKey,100);if(requestKey.length<8)throw new AppError('CPE_INPUT');
 const context=await requirePartner(user,internalCreate),scope=await bookingScope(user),guard=activePartnerGuard(context,user.userId),fingerprint=await digest({bookingId,expectedVersion}),current=await source(bookingId,scope);
 if(current.basis.bookingVersion!==expectedVersion)throw new AppError('CPE_SOURCE',409);
 let row=await db().prepare('SELECT * FROM cancellation_policy_quotes WHERE actor=? AND request_key=?').bind(user.userId,requestKey).first<any>();
 if(row){if(row.fingerprint!==fingerprint)throw new AppError('CPE_KEY',409);await fence(bookingId,scope,guard,row.source_snapshot);return {quote:view(row),replayed:true};}
 const now=Date.now(),document=JSON.stringify(cancellationPolicyEstimate(current.basis,now)),estimate=JSON.parse(document),id=crypto.randomUUID();bounded(current.text,document);
 await authorizedRun(db(),db().prepare("INSERT INTO cancellation_policy_quotes(id,actor,request_key,fingerprint,booking_id,booking_version,source_snapshot,document,expires_at,created_at) SELECT ?,?,?,?,?,?,?,?,?,? FROM bookings b WHERE b.id=? AND b.status_version=? AND "+scope.sql+' AND '+activeSql+' AND '+cancellationPolicySourceSql()+'=? AND ?>'+cancellationPolicyClockSql+' ON CONFLICT(actor,request_key) DO NOTHING').bind(id,user.userId,requestKey,fingerprint,bookingId,expectedVersion,current.text,document,estimate.expiresAt,now,bookingId,expectedVersion,...scope.args,current.text,estimate.expiresAt),guard);
 row=await db().prepare('SELECT * FROM cancellation_policy_quotes WHERE actor=? AND request_key=?').bind(user.userId,requestKey).first<any>();if(!row)throw new AppError('CPE_SOURCE',409);if(row.fingerprint!==fingerprint)throw new AppError('CPE_KEY',409);await fence(bookingId,scope,guard,row.source_snapshot);return {quote:view(row),replayed:row.id!==id};
}

export async function prepareCancellationRequestEstimate(input:any,user:PortalUser,scope:AuthorizationGuard,now:number){
 const bookingId=text(input.bookingId,80),expectedVersion=version(input.expectedVersion),quoteId=cancellationQuoteId(input.quoteId),current=await source(bookingId,scope);if(current.basis.bookingVersion!==expectedVersion)throw new AppError('CPE_SOURCE',409);
 if(quoteId){if(input.policyReviewed!==true)throw new AppError('CPE_REVIEW',409);const quote=await db().prepare('SELECT * FROM cancellation_policy_quotes WHERE id=? AND actor=? AND booking_id=?').bind(quoteId,user.userId,bookingId).first<any>();if(!quote)throw new AppError('CPE_NOT_FOUND',404);if(quote.expires_at<=now)throw new AppError('CPE_EXPIRED',409);if(quote.source_snapshot!==current.text)throw new AppError('CPE_SOURCE',409);return {quoteId,source:current.text,document:quote.document,sql:'EXISTS(SELECT 1 FROM cancellation_policy_quotes q WHERE q.id=? AND q.actor=? AND q.booking_id=b.id AND q.booking_version=b.status_version AND q.source_snapshot='+cancellationPolicySourceSql()+' AND q.expires_at>MAX(?,'+cancellationPolicyClockSql+') AND NOT EXISTS(SELECT 1 FROM cancellation_request_estimates ce WHERE ce.quote_id=q.id))',args:[quoteId,user.userId,now]};}
 const estimate=cancellationPolicyEstimate(current.basis,now);if(estimate.mode==='TIERS')throw new AppError('CPE_REVIEW',409);const document=JSON.stringify(estimate);bounded(current.text,document);return {quoteId:'',source:current.text,document,sql:cancellationPolicySourceSql()+'=?',args:[current.text]};
}

export function cancellationRequestEstimateStatement(requestId:string,prepared:{quoteId:string;source:string;document:string},now:number){return db().prepare('INSERT INTO cancellation_request_estimates(request_id,quote_id,source_snapshot,document,created_at) SELECT id,?,?,?,? FROM cancellation_requests WHERE id=?').bind(prepared.quoteId,prepared.source,prepared.document,now,requestId);}

export async function prepareCancellationPolicyReview(requestId:string,fee:number,overrideReason:unknown){
 const row=await db().prepare('SELECT document FROM cancellation_request_estimates WHERE request_id=?').bind(requestId).first<any>();if(!row)return null;const estimate=JSON.parse(row.document) as CancellationPolicyEstimate,overridden=estimate.amount!==null&&estimate.amount!==fee;let reason='';if(overridden){if(typeof overrideReason!=='string'||overrideReason.length>1000||clean(overrideReason,1000).length<2)throw new AppError('CPE_OVERRIDE',409);reason=clean(overrideReason,1000);}return {version:1,estimatedAmount:estimate.amount,proposedFee:fee,overridden,overrideReason:reason};
}
export function cancellationPolicyReviewStatement(eventId:string,requestId:string,document:unknown,now:number){return db().prepare("INSERT INTO cancellation_policy_reviews(id,event_id,request_id,document,created_at) SELECT ?,id,?,?,? FROM cancellation_events WHERE id=? AND request_id=? AND operation='PROPOSE'").bind(crypto.randomUUID(),requestId,JSON.stringify(document),now,eventId,requestId);}

