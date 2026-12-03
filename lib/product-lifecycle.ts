import {env} from 'cloudflare:workers';
import {AppError,digest} from './booking-logic';
import {catalog} from './catalog';
import {authorizedBatch,type AuthorizationGuard} from './authorization-transaction';

const db=()=>{if(!env.DB)throw new AppError('PL_UNAVAILABLE',503);return env.DB};
const cas="COALESCE((SELECT revision FROM commerce_state WHERE id='global'),0)=?";
function id(value:unknown){if(typeof value!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(value))throw new AppError('PL_INPUT');return value}
function safeInt(value:unknown){if(typeof value!=='number'||!Number.isSafeInteger(value)||value<0)throw new AppError('PL_INPUT');return value}
function guard(g:AuthorizationGuard){if(!g?.sql)throw new AppError('PL_PERMISSION',403);return g}
function fields(value:any,allowed:string[]){if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!allowed.includes(k)))throw new AppError('PL_INPUT')}
function operation(value:unknown){if(value!=='DELETE'&&value!=='RESTORE')throw new AppError('PL_INPUT');return value}
async function assertRead(auth:AuthorizationGuard){if(!await db().prepare('SELECT 1 WHERE '+guard(auth).sql).bind(...auth.args).first())throw new AppError('PL_PERMISSION',403)}
function sourceFence(s:Awaited<ReturnType<typeof source>>,productId:string){return {sql:cas+' AND '+(s.stored?'EXISTS(SELECT 1 FROM products WHERE id=? AND revision=? AND document=?)':'NOT EXISTS(SELECT 1 FROM products WHERE id=?)')+" AND (SELECT COUNT(*) FROM bookings WHERE product_id=?)=? AND (SELECT COUNT(*) FROM bookings WHERE product_id=? AND status IN('REQUESTED','CONFIRMED'))=?",args:[s.commerceRevision,productId,...(s.stored?[s.productRevision,s.document]:[]),productId,s.bookings.total,productId,s.bookings.active]}}

/** Documents and all linked business rows stay in place. Only this product's
 * sale state and the global quote revision change, in the same transaction. */
async function source(productId:string,auth:AuthorizationGuard){
 const a=guard(auth),rows=await db().batch<any>([
  db().prepare('SELECT 1 allowed WHERE '+a.sql).bind(...a.args),
  db().prepare('SELECT document,revision FROM products WHERE id=?').bind(productId),
  db().prepare("SELECT COALESCE((SELECT revision FROM commerce_state WHERE id='global'),0) revision"),
  db().prepare("SELECT COUNT(*) total,COALESCE(SUM(status IN('REQUESTED','CONFIRMED')),0) active FROM bookings WHERE product_id=?").bind(productId)
 ]);
 if(!rows[0].results.length)throw new AppError('PL_PERMISSION',403);
 const stored=rows[1].results[0],base=catalog.find(p=>p.id===productId),document=stored?.document??(base?JSON.stringify({...base,currency:'KRW',status:'PUBLISHED',demo:true}):null);
 if(!document)throw new AppError('PL_NOT_FOUND',404);
 const product=JSON.parse(document),revision=stored?.revision??product.revision;
 if(!['DRAFT','PUBLISHED','ARCHIVED','DELETED'].includes(product.status))throw new AppError('PL_STATE',409);
 return {product,document,stored:!!stored,productRevision:revision,commerceRevision:rows[2].results[0].revision,bookings:rows[3].results[0]};
}
async function preview(productId:string,op:'DELETE'|'RESTORE',auth:AuthorizationGuard){
 const s=await source(productId,auth);
 if((op==='DELETE')===(s.product.status==='DELETED'))throw new AppError('PL_STATE',409);
 const afterStatus=op==='DELETE'?'DELETED':'DRAFT',sourceHash=await digest(s.document),summary={productId,title:s.product.title,op,beforeStatus:s.product.status,afterStatus,productRevision:s.productRevision,commerceRevision:s.commerceRevision,sourceHash,bookings:s.bookings.total,activeBookings:s.bookings.active};
 const previewHash=await digest(summary);await assertRead(auth);
 const fence=sourceFence(s,productId),unchanged=await db().prepare('SELECT 1 WHERE '+fence.sql+' AND ('+auth.sql+')').bind(...fence.args,...auth.args).first();
 if(!unchanged)throw new AppError('PL_CHANGED',409);
 return {source:s,preview:{...summary,previewHash}};
}
export async function readProductLifecycle(params:URLSearchParams,actor:string,auth:AuthorizationGuard){
 if([...new Set(params.keys())].some(k=>params.getAll(k).length!==1))throw new AppError('PL_INPUT');
 const mode=params.get('mode');
 if(mode==='PREVIEW'){
  if(params.size!==3||[...params.keys()].some(k=>!['mode','productId','op'].includes(k)))throw new AppError('PL_INPUT');
  const p=await preview(id(params.get('productId')),operation(params.get('op')),auth);return {viewerSubject:actor,preview:p.preview};
 }
 if(mode==='OPERATION'){
  if(params.size!==2)throw new AppError('PL_INPUT');const key=id(params.get('requestKey'));
  const rows=await db().batch<any>([db().prepare('SELECT 1 WHERE '+guard(auth).sql).bind(...auth.args),db().prepare('SELECT result_json FROM product_lifecycle_events WHERE actor=? AND request_key=?').bind(actor,key)]);
  if(!rows[0].results.length)throw new AppError('PL_PERMISSION',403);
  return {viewerSubject:actor,requestKey:key,operation:rows[1].results.length?{state:'COMMITTED',result:JSON.parse(rows[1].results[0].result_json)}:{state:'NOT_FOUND'}};
 }
 if(mode!=='HISTORY'||[...params.keys()].some(k=>!['mode','productId','cursor'].includes(k)))throw new AppError('PL_INPUT');
 const productId=id(params.get('productId')),cursor=params.get('cursor')??'';if(cursor&&(!/^[1-9]\d*$/.test(cursor)||!Number.isSafeInteger(Number(cursor))))throw new AppError('PL_INPUT');
 const rows=await db().batch<any>([db().prepare('SELECT 1 WHERE '+guard(auth).sql).bind(...auth.args),db().prepare("SELECT id,product_id,product_revision,commerce_revision,operation,from_status,to_status,reason,actor,created_at FROM product_lifecycle_events WHERE product_id=? AND (?='' OR product_revision<?) ORDER BY product_revision DESC LIMIT 21").bind(productId,cursor,Number(cursor)||0)]);
 if(!rows[0].results.length)throw new AppError('PL_PERMISSION',403);
 return {viewerSubject:actor,productId,history:rows[1].results.slice(0,20),nextCursor:rows[1].results.length>20?String(rows[1].results[19].product_revision):null};
}
export async function editProductLifecycle(input:any,actor:string,auth:AuthorizationGuard){
 fields(input,['op','productId','productRevision','commerceRevision','previewHash','reviewed','reason','requestKey']);
 const productId=id(input.productId),op=operation(input.op),key=id(input.requestKey),productRevision=safeInt(input.productRevision),commerceRevision=safeInt(input.commerceRevision),reason=typeof input.reason==='string'?input.reason.trim():'';
 if(productRevision===Number.MAX_SAFE_INTEGER||commerceRevision===Number.MAX_SAFE_INTEGER)throw new AppError('PL_INPUT');
 if(key.length<16||input.reviewed!==true||reason.length<2||reason.length>500||/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(reason)||typeof input.previewHash!=='string'||!/^[a-f0-9]{64}$/.test(input.previewHash))throw new AppError('PL_REVIEW');
 const fingerprint=await digest({op,productId,productRevision,commerceRevision,previewHash:input.previewHash,reason,reviewed:true});
 const replay=async()=>{await assertRead(auth);const row=await db().prepare('SELECT fingerprint,result_json FROM product_lifecycle_events WHERE actor=? AND request_key=? AND ('+guard(auth).sql+')').bind(actor,key,...auth.args).first<any>();if(!row)return null;if(row.fingerprint!==fingerprint)throw new AppError('PL_KEY',409);return {...JSON.parse(row.result_json),viewerSubject:actor,replayed:true}};
 const existing=await replay();if(existing)return existing;
 try{
  const p=await preview(productId,op,auth),s=p.source;
  if(p.preview.previewHash!==input.previewHash||productRevision!==s.productRevision||commerceRevision!==s.commerceRevision)throw new AppError('PL_CHANGED',409);
  const revision=productRevision+1,nextCommerce=commerceRevision+1,after=JSON.stringify({...s.product,status:p.preview.afterStatus,revision}),now=Date.now(),event=crypto.randomUUID(),marker=crypto.randomUUID();
  // Keep even a maximum-size multilingual product in its one retained row.
  // Repeating two full documents in an event can exceed D1's per-row limit.
  const beforeMeta={id:productId,status:s.product.status,revision:productRevision,documentHash:p.preview.sourceHash},afterMeta={id:productId,status:p.preview.afterStatus,revision,documentHash:await digest(after)};
  const result={viewerSubject:actor,productId,operation:op,status:p.preview.afterStatus,productRevision:revision,commerceRevision:nextCommerce,eventId:event,requestKey:key};
  const fence=sourceFence(s,productId);
  await authorizedBatch(db(),[
   db().prepare('INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN '+fence.sql+' THEN 1 ELSE 0 END').bind(marker,...fence.args),
   db().prepare('INSERT INTO product_lifecycle_events(id,product_id,product_revision,commerce_revision,operation,from_status,to_status,reason,actor,request_key,fingerprint,before_json,after_json,result_json,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(event,productId,revision,nextCommerce,op,s.product.status,p.preview.afterStatus,reason,actor,key,fingerprint,JSON.stringify(beforeMeta),JSON.stringify(afterMeta),JSON.stringify(result),now),
   db().prepare('INSERT INTO products(id,document,revision,updated_at) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET document=excluded.document,revision=excluded.revision,updated_at=excluded.updated_at').bind(productId,after,revision,now),
   db().prepare("INSERT INTO commerce_state(id,revision) VALUES('global',?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision").bind(nextCommerce),
   db().prepare('INSERT INTO commerce_audit(id,actor,operation,summary,created_at) VALUES(?,?,?,?,?)').bind(event,actor,'product-lifecycle',productId+' · '+op+' · '+reason,now),
   db().prepare('DELETE FROM mutation_guards WHERE id=?').bind(marker)
  ],guard(auth));
  return result;
 }catch(e){const recovered=await replay();if(recovered)return recovered;if(!(e instanceof AppError)&&/mutation_guard_valid|UNIQUE constraint failed|product lifecycle/.test(String(e)))throw new AppError('PL_CHANGED',409);throw e}
}
