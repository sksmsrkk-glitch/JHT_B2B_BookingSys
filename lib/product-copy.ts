import {env} from 'cloudflare:workers';
import {AppError,digest} from './booking-logic';
import {sourceLocaleOf} from './product-language';
import {commit} from './commerce';
import {readTemplateCopySource,templateState} from './product-template-store';
import {templateBinding} from './product-template-types';
import {readCopySource,copySourceCounts,copyTranslationGuard} from './product-copy-source';
import {productTranslationSource} from './translation-fields';
import {copyRequest,productCopyDraft} from './product-copy-core';
import {registrationStatement} from './product-registration';
import {taxonomyClassifier} from './catalog-organization-types';
import {copyPermissions} from './permissions';
export {copyPermissions} from './permissions';
import {authorizationFor,permits,type StaffAccess} from './staff-access';
import type {PortalUser} from './partners';
import type {AuthorizationGuard} from './authorization-transaction';
const db=()=>{if(!env.DB)throw new AppError('COPY_UNAVAILABLE',503);return env.DB},cas="COALESCE((SELECT revision FROM commerce_state WHERE id='global'),0)=?";
const sourceId=(v:string|null)=>{if(!v||!/^[A-Za-z0-9_-]{1,80}$/.test(v))throw new AppError('COPY_INPUT');return v};
const requestKey=(v:string|null)=>{if(!v||!/^[A-Za-z0-9_-]{16,100}$/.test(v))throw new AppError('COPY_INPUT');return v};
const scope=(user:PortalUser,access:StaffAccess)=>{for(const p of copyPermissions)if(!permits(access,p))throw new AppError('COPY_PERMISSION',403);return authorizationFor(access,user.userId,[...copyPermissions])};
function operation(row:any,user:PortalUser,key:string,commerceRevision?:number,state?:any){return {viewerSubject:user.userId,requestKey:key,...(commerceRevision===undefined?{}:{commerceRevision}),...(state===undefined?{}:{templateState:state}),operation:row?{state:'COMMITTED',request:JSON.parse(row.request),targetId:row.target_id,createdAt:row.created_at}:{state:'NOT_FOUND'}}}
async function lookup(key:string,user:PortalUser,guard:AuthorizationGuard,id=''){const statements=[db().prepare('SELECT 1 allowed WHERE '+guard.sql).bind(...guard.args),db().prepare('SELECT request,target_id,created_at,fingerprint FROM product_copy_operations WHERE actor=? AND request_key=?').bind(user.userId,key),db().prepare("SELECT COALESCE((SELECT revision FROM commerce_state WHERE id='global'),0) revision"),...(id?[db().prepare('SELECT id,revision,current_version,status FROM product_templates WHERE id=?').bind(id)]:[])],rows=await db().batch<any>(statements);if(!rows[0].results.length)throw new AppError('COPY_PERMISSION',403);return {row:rows[1].results[0]??null,commerceRevision:rows[2].results[0].revision,...(id?{templateState:templateState(rows[3].results[0])}:{})}}
export async function readProductCopy(params:URLSearchParams,user:PortalUser,access:StaffAccess){
 const mode=params.get('mode');if([...params.keys()].some(k=>params.getAll(k).length!==1))throw new AppError('COPY_INPUT');
 if(mode==='operation'&&[2,3].includes(params.size)&&[...params.keys()].every(k=>['mode','requestKey','templateId'].includes(k))){const key=requestKey(params.get('requestKey')),id=params.has('templateId')?sourceId(params.get('templateId')):'',guard=authorizationFor(access,user.userId,['catalog.read']),read=await lookup(key,user,guard,id);if(read.row&&id&&JSON.parse(read.row.request).template?.id!==id)throw new AppError('COPY_INPUT');return operation(read.row,user,key,read.commerceRevision,read.templateState)}
 if(mode!=='preview'||![2,5].includes(params.size)||[...params.keys()].some(k=>!['mode','sourceId','templateId','templateRevision','templateVersion'].includes(k)))throw new AppError('COPY_INPUT');
 const id=sourceId(params.get('sourceId')),guard=scope(user,access);let template;
 if(params.size===5){const rev=params.get('templateRevision'),version=params.get('templateVersion');if(!rev||!version||!/^[1-9]\d*$/.test(rev)||!/^[1-9]\d*$/.test(version))throw new AppError('COPY_INPUT');template=await readTemplateCopySource(templateBinding({id:params.get('templateId'),revision:Number(rev),version:Number(version)}),id,guard)}
 const s=template??await readCopySource(id,guard);return {viewerSubject:user.userId,sourceId:s.product.id,sourceRevision:s.product.revision,sourceHash:s.sourceHash,revision:s.revision,title:s.product.title,counts:await copySourceCounts(s),...(template?{template:template.templateInfo}:{})};
}
export async function createProductCopy(value:any,user:PortalUser,access:StaffAccess){
 const request=copyRequest(value),guard=scope(user,access),fingerprint=await digest(request),existing=(await lookup(request.requestKey,user,guard,request.template?.id)).row;
 if(existing){if(existing.fingerprint!==fingerprint)throw new AppError('COPY_KEY_CONFLICT',409);return {...operation(existing,user,request.requestKey),replayed:true}}
 // EARLY_PREFLIGHT_REPLAY: a same-key winner may commit during source reads.
 try{
 const template=request.template?await readTemplateCopySource(request.template,request.sourceId,guard):null,s=template??await readCopySource(request.sourceId,guard);
 if(template?.unavailableTags&&!request.template?.acceptUnavailableTags)throw new AppError('COPY_TEMPLATE_TAGS');
 if(s.revision!==request.revision||s.product.revision!==request.sourceRevision||s.sourceHash!==request.sourceHash)throw new AppError('COPY_CHANGED',409);
 if(s.media.length&&!env.BUCKET)throw new AppError('COPY_UNAVAILABLE',503);
 const keys=[...new Set(s.media.map(m=>m.object_key))];for(let at=0;at<keys.length;at+=6){const heads=await Promise.all(keys.slice(at,at+6).map(key=>env.BUCKET!.head(key)));if(heads.some(h=>!h))throw new AppError('COPY_MEDIA_MISSING',409)}
 const draft=productCopyDraft(s.product,s.media,request.title),p=draft.product,now=Date.now();
 if(p.content&&((p.content.richHtml?.length??0)>100000||JSON.stringify(p.content).length>(p.content.richSections?500000:130000)))throw new AppError('COPY_LIMIT',409);
 const links=s.links.map(link=>{const packageId=link.package_id?draft.packages.get(link.package_id):'';if(link.package_id&&!packageId)throw new AppError('COPY_PACKAGE_REFERENCE',409);return {packageId:packageId!,tagId:link.tag_id}}).sort((a,b)=>a.packageId<b.packageId?-1:a.packageId>b.packageId?1:a.tagId<b.tagId?-1:a.tagId>b.tagId?1:0);
 p.classification=taxonomyClassifier(s.taxonomy)(links);
 const sourceTextHash=await digest(productTranslationSource(s.product)),targetTextHash=await digest(productTranslationSource(p));
 const {media,sellingModel,classification,...document}=p,statements:D1PreparedStatement[]=[];
 // Translation edits use their own revision, so repeat their complete revision
 // set inside this transaction in addition to the global commerce CAS.
 const sourceGuard=template?.guard??copyTranslationGuard(s),marker=crypto.randomUUID();
 statements.push(db().prepare('INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN '+sourceGuard.sql+' THEN 1 ELSE 0 END').bind(marker,...sourceGuard.args));
 statements.push(db().prepare('INSERT INTO products(id,document,revision,updated_at) SELECT ?,?,1,? WHERE '+cas).bind(p.id,JSON.stringify(document),now,request.revision));
 if(sellingModel)statements.push(db().prepare('INSERT INTO selling_models(product_id,document,revision,updated_at) SELECT ?,?,1,? WHERE '+cas).bind(p.id,JSON.stringify(sellingModel),now,request.revision));
 if(draft.media.length)statements.push(db().prepare("INSERT INTO product_media(id,product_id,object_key,placement,kind,mime,name,alt,sort,deleted,created_at) SELECT json_extract(value,'$.id'),?,json_extract(value,'$.object_key'),json_extract(value,'$.placement'),json_extract(value,'$.kind'),json_extract(value,'$.mime'),json_extract(value,'$.name'),json_extract(value,'$.alt'),json_extract(value,'$.sort'),0,? FROM json_each(?) WHERE "+cas).bind(p.id,now,JSON.stringify(draft.media),request.revision));
 if(links.length)statements.push(db().prepare("INSERT INTO catalog_tag_links(product_id,package_id,tag_id,created_at) SELECT ?,json_extract(value,'$.packageId'),json_extract(value,'$.tagId'),? FROM json_each(?) WHERE "+cas).bind(p.id,now,JSON.stringify(links),request.revision));
 for(const t of s.translations){if(t.source_hash!==sourceTextHash||t.locale===sourceLocaleOf(s.product))continue;const fields=draft.translationFields(JSON.parse(t.fields));if(JSON.stringify(fields).length>(p.content?.richSections||p.sellingModel?.packages.some(k=>k.options.some(o=>o.fareCategories))?600000:120000))throw new AppError('COPY_LIMIT',409);statements.push(db().prepare("INSERT INTO product_translations(product_id,locale,source_hash,fields,status,revision,created_at,updated_at,updated_by,model) SELECT ?,?,?,?,'DRAFT',1,?,?,?,'COPY_REVIEW_REQUIRED' WHERE "+cas).bind(p.id,t.locale,targetTextHash,JSON.stringify(fields),now,now,user.email,request.revision))}
 statements.push(registrationStatement(p.id,user,now,cas,[request.revision]));
 statements.push(db().prepare('INSERT INTO product_copy_operations(actor,request_key,fingerprint,source_id,target_id,request,created_at) SELECT ?,?,?,?,?,?,? WHERE '+cas).bind(user.userId,request.requestKey,fingerprint,s.product.id,p.id,JSON.stringify(request),now,request.revision));
 statements.push(db().prepare('DELETE FROM mutation_guards WHERE id=?').bind(marker));
 try{await commit(request.revision,user.email,'copy-product',request.sourceId+' → '+p.id,statements,'',[],guard)}catch(error){const saved=(await lookup(request.requestKey,user,guard)).row;if(saved){if(saved.fingerprint!==fingerprint)throw new AppError('COPY_KEY_CONFLICT',409);return {...operation(saved,user,request.requestKey),replayed:true}}throw error}
 return {...operation({request:JSON.stringify(request),target_id:p.id,created_at:now},user,request.requestKey),replayed:false};
 }catch(error){let saved:any;try{saved=(await lookup(request.requestKey,user,guard,request.template?.id)).row}catch{}if(saved){if(saved.fingerprint!==fingerprint)throw new AppError('COPY_KEY_CONFLICT',409);return {...operation(saved,user,request.requestKey),replayed:true}}throw error}
}
