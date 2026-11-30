import {env} from 'cloudflare:workers';
import {AppError,digest} from './booking-logic';
import {sourceLocaleOf,productSourceLocales} from './product-language';
import {commit,findProduct,revision} from './commerce';
import {richImages} from './rich-text';
import {productTranslationSource} from './translation-fields';
import {copyRequest,productCopyDraft,type CopyMedia} from './product-copy-core';
import {registrationStatement} from './product-registration';
import {taxonomySource} from './catalog-organization-source';
import {taxonomyClassifier} from './catalog-organization-types';
import {copyPermissions} from './permissions';
export {copyPermissions} from './permissions';
import {assertOperatorAccess} from './product-operators';
import {authorizationFor,permits,type StaffAccess} from './staff-access';
import type {PortalUser} from './partners';
import type {AuthorizationGuard} from './authorization-transaction';
const db=()=>{if(!env.DB)throw new AppError('COPY_UNAVAILABLE',503);return env.DB},cas="COALESCE((SELECT revision FROM commerce_state WHERE id='global'),0)=?";
const sourceId=(v:string|null)=>{if(!v||!/^[A-Za-z0-9_-]{1,80}$/.test(v))throw new AppError('COPY_INPUT');return v};
const requestKey=(v:string|null)=>{if(!v||!/^[A-Za-z0-9_-]{16,100}$/.test(v))throw new AppError('COPY_INPUT');return v};
const scope=(user:PortalUser,access:StaffAccess)=>{for(const p of copyPermissions)if(!permits(access,p))throw new AppError('COPY_PERMISSION',403);return authorizationFor(access,user.userId,[...copyPermissions])};
async function readSource(id:string,guard:AuthorizationGuard){
 await assertOperatorAccess(guard);const rev=await revision(),product=await findProduct(id,true);
 const own=await db().prepare('SELECT id,object_key,placement,kind,mime,name,alt,sort,created_at FROM product_media WHERE product_id=? AND deleted=0 ORDER BY placement,sort,created_at,id LIMIT 121').bind(id).all<CopyMedia>();
 if(own.results.length>120||own.results.filter(m=>m.placement==='GALLERY').length>20||own.results.filter(m=>m.placement==='RICH_TEXT').length>100)throw new AppError('COPY_MEDIA_LIMIT',409);
 const needed=richImages(product.content?.richHtml??'').filter(u=>u.startsWith('/api/media/')).map(u=>u.slice('/api/media/'.length));
 // Cross-product private file references cannot be laundered into a new public
 // product. Operators must explicitly adopt those images into the source first.
 if(needed.some(id=>!own.results.some(m=>m.id===id&&m.kind==='image')))throw new AppError('COPY_MEDIA_REFERENCE',409);
 const [translations,links]=await Promise.all([db().prepare('SELECT locale,source_hash,fields,status,revision FROM product_translations WHERE product_id=? ORDER BY locale LIMIT 14').bind(id).all<any>(),db().prepare('SELECT package_id,tag_id FROM catalog_tag_links WHERE product_id=? ORDER BY package_id,tag_id LIMIT 1001').bind(id).all<any>()]);
 if(translations.results.length>productSourceLocales.length||translations.results.some(t=>!(productSourceLocales as readonly string[]).includes(t.locale))||links.results.length>1000)throw new AppError('COPY_LIMIT',409);
 const taxonomy=await taxonomySource(),sourceHash=await digest({product,media:own.results,translations:translations.results,links:links.results,taxonomy});
 await assertOperatorAccess(guard);if(rev!==await revision())throw new AppError('COPY_CHANGED',409);
 return {product,media:own.results,translations:translations.results,links:links.results,taxonomy:taxonomy.document,sourceHash,revision:rev};
}
function operation(row:any,user:PortalUser,key:string,commerceRevision?:number){return {viewerSubject:user.userId,requestKey:key,...(commerceRevision===undefined?{}:{commerceRevision}),operation:row?{state:'COMMITTED',request:JSON.parse(row.request),targetId:row.target_id,createdAt:row.created_at}:{state:'NOT_FOUND'}}}
async function lookup(key:string,user:PortalUser,guard:AuthorizationGuard){const rows=await db().batch<any>([db().prepare('SELECT 1 allowed WHERE '+guard.sql).bind(...guard.args),db().prepare('SELECT request,target_id,created_at,fingerprint FROM product_copy_operations WHERE actor=? AND request_key=?').bind(user.userId,key),db().prepare("SELECT COALESCE((SELECT revision FROM commerce_state WHERE id='global'),0) revision")]);if(!rows[0].results.length)throw new AppError('COPY_PERMISSION',403);return {row:rows[1].results[0]??null,commerceRevision:rows[2].results[0].revision}}
export async function readProductCopy(params:URLSearchParams,user:PortalUser,access:StaffAccess){
 const mode=params.get('mode');
 if(mode==='operation'&&params.size===2&&params.getAll('requestKey').length===1){const key=requestKey(params.get('requestKey')),guard=authorizationFor(access,user.userId,['catalog.read']),read=await lookup(key,user,guard);return operation(read.row,user,key,read.commerceRevision)}
 if(mode!=='preview'||params.size!==2||params.getAll('sourceId').length!==1)throw new AppError('COPY_INPUT');
 const s=await readSource(sourceId(params.get('sourceId')),scope(user,access)),hash=await digest(productTranslationSource(s.product));
 return {viewerSubject:user.userId,sourceId:s.product.id,sourceRevision:s.product.revision,sourceHash:s.sourceHash,revision:s.revision,title:s.product.title,counts:{gallery:s.media.filter(m=>m.placement==='GALLERY').length,body:s.media.filter(m=>m.placement==='RICH_TEXT').length,externalImages:richImages(s.product.content?.richHtml??'').filter(u=>!u.startsWith('/api/media/')).length,packages:s.product.sellingModel?.packages.length??0,options:s.product.sellingModel?.packages.reduce((n,p)=>n+p.options.length,0)??0,pools:s.product.sellingModel?.pools.length??0,slots:s.product.sellingModel?.pools.reduce((n,p)=>n+p.slots.length,0)??0,translations:s.translations.filter(t=>t.source_hash===hash&&t.locale!==sourceLocaleOf(s.product)).length,tags:s.links.length,detachedPois:s.product.content?.pois.filter(p=>p.library).length??0}};
}
export async function createProductCopy(value:any,user:PortalUser,access:StaffAccess){
 const request=copyRequest(value),guard=scope(user,access),fingerprint=await digest(request),existing=(await lookup(request.requestKey,user,guard)).row;
 if(existing){if(existing.fingerprint!==fingerprint)throw new AppError('COPY_KEY_CONFLICT',409);return {...operation(existing,user,request.requestKey),replayed:true}}
 const s=await readSource(request.sourceId,guard);
 if(s.revision!==request.revision||s.product.revision!==request.sourceRevision||s.sourceHash!==request.sourceHash)throw new AppError('COPY_CHANGED',409);
 if(s.media.length&&!env.BUCKET)throw new AppError('COPY_UNAVAILABLE',503);
 const keys=[...new Set(s.media.map(m=>m.object_key))];for(let at=0;at<keys.length;at+=6){const heads=await Promise.all(keys.slice(at,at+6).map(key=>env.BUCKET!.head(key)));if(heads.some(h=>!h))throw new AppError('COPY_MEDIA_MISSING',409)}
 const draft=productCopyDraft(s.product,s.media,request.title),p=draft.product,now=Date.now();
 if(p.content&&((p.content.richHtml?.length??0)>100000||JSON.stringify(p.content).length>130000))throw new AppError('COPY_LIMIT',409);
 const links=s.links.map(link=>{const packageId=link.package_id?draft.packages.get(link.package_id):'';if(link.package_id&&!packageId)throw new AppError('COPY_PACKAGE_REFERENCE',409);return {packageId:packageId!,tagId:link.tag_id}}).sort((a,b)=>a.packageId<b.packageId?-1:a.packageId>b.packageId?1:a.tagId<b.tagId?-1:a.tagId>b.tagId?1:0);
 p.classification=taxonomyClassifier(s.taxonomy)(links);
 const sourceTextHash=await digest(productTranslationSource(s.product)),targetTextHash=await digest(productTranslationSource(p));
 const {media,sellingModel,classification,...document}=p,statements:D1PreparedStatement[]=[];
 // Translation edits use their own revision, so repeat their complete revision
 // set inside this transaction in addition to the global commerce CAS.
 const translationsGuard='(SELECT COUNT(*) FROM product_translations WHERE product_id=?)=?'+s.translations.map(()=> ' AND EXISTS(SELECT 1 FROM product_translations WHERE product_id=? AND locale=? AND revision=?)').join('');
 const translationArgs=[s.product.id,s.translations.length,...s.translations.flatMap(t=>[s.product.id,t.locale,t.revision])],marker=crypto.randomUUID();
 statements.push(db().prepare('INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN '+translationsGuard+' THEN 1 ELSE 0 END').bind(marker,...translationArgs));
 statements.push(db().prepare('INSERT INTO products(id,document,revision,updated_at) SELECT ?,?,1,? WHERE '+cas).bind(p.id,JSON.stringify(document),now,request.revision));
 if(sellingModel)statements.push(db().prepare('INSERT INTO selling_models(product_id,document,revision,updated_at) SELECT ?,?,1,? WHERE '+cas).bind(p.id,JSON.stringify(sellingModel),now,request.revision));
 if(draft.media.length)statements.push(db().prepare("INSERT INTO product_media(id,product_id,object_key,placement,kind,mime,name,alt,sort,deleted,created_at) SELECT json_extract(value,'$.id'),?,json_extract(value,'$.object_key'),json_extract(value,'$.placement'),json_extract(value,'$.kind'),json_extract(value,'$.mime'),json_extract(value,'$.name'),json_extract(value,'$.alt'),json_extract(value,'$.sort'),0,? FROM json_each(?) WHERE "+cas).bind(p.id,now,JSON.stringify(draft.media),request.revision));
 if(links.length)statements.push(db().prepare("INSERT INTO catalog_tag_links(product_id,package_id,tag_id,created_at) SELECT ?,json_extract(value,'$.packageId'),json_extract(value,'$.tagId'),? FROM json_each(?) WHERE "+cas).bind(p.id,now,JSON.stringify(links),request.revision));
 for(const t of s.translations){if(t.source_hash!==sourceTextHash||t.locale===sourceLocaleOf(s.product))continue;const fields=draft.translationFields(JSON.parse(t.fields));if(JSON.stringify(fields).length>120000)throw new AppError('COPY_LIMIT',409);statements.push(db().prepare("INSERT INTO product_translations(product_id,locale,source_hash,fields,status,revision,created_at,updated_at,updated_by,model) SELECT ?,?,?,?,'DRAFT',1,?,?,?,'COPY_REVIEW_REQUIRED' WHERE "+cas).bind(p.id,t.locale,targetTextHash,JSON.stringify(fields),now,now,user.email,request.revision))}
 statements.push(registrationStatement(p.id,user,now,cas,[request.revision]));
 statements.push(db().prepare('INSERT INTO product_copy_operations(actor,request_key,fingerprint,source_id,target_id,request,created_at) SELECT ?,?,?,?,?,?,? WHERE '+cas).bind(user.userId,request.requestKey,fingerprint,s.product.id,p.id,JSON.stringify(request),now,request.revision));
 statements.push(db().prepare('DELETE FROM mutation_guards WHERE id=?').bind(marker));
 try{await commit(request.revision,user.email,'copy-product',request.sourceId+' → '+p.id,statements,'',[],guard)}catch(error){const saved=(await lookup(request.requestKey,user,guard)).row;if(saved){if(saved.fingerprint!==fingerprint)throw new AppError('COPY_KEY_CONFLICT',409);return {...operation(saved,user,request.requestKey),replayed:true}}throw error}
 return {...operation({request:JSON.stringify(request),target_id:p.id,created_at:now},user,request.requestKey),replayed:false};
}
