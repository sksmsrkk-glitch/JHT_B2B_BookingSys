import {env} from 'cloudflare:workers';
import {AppError,digest} from './booking-logic';
import {revision} from './commerce';
import {sourceLocaleOf,normalizeSourceLocale} from './product-language';
import {taxonomySource} from './catalog-organization-source';
import {taxonomyClassifier} from './catalog-organization-types';
import {sanitizeProductHtml} from './rich-text';
import {parseDocument,DomUtils} from 'htmlparser2';
import {authorizationFor,permits,type StaffAccess} from './staff-access';
import {templateCapturePermissions,type Permission} from './permissions';
import {templateId,templateRevision,templateMetadata,type TemplateBinding,type TemplateCard,type TemplateMetadata} from './product-template-types';
import type {CopySource} from './product-copy-source';
import type {AuthorizationGuard} from './authorization-transaction';
import type {PortalUser} from './partners';

export const templateDb=()=>{if(!env.DB)throw new AppError('TEMPLATE_UNAVAILABLE',503);return env.DB};
export const templateBucket=()=>{if(!env.BUCKET)throw new AppError('TEMPLATE_STORAGE',503);return env.BUCKET};
export const templateHeaders={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
export function templateScope(user:PortalUser,access:StaffAccess,mode:'READ'|'MANAGE'|'CAPTURE'='READ'){
 const permissions:readonly Permission[]=mode==='CAPTURE'?templateCapturePermissions:mode==='MANAGE'?['catalog.read','catalog.templates.manage']:['catalog.read'];
 for(const p of permissions)if(!permits(access,p))throw new AppError('TEMPLATE_PERMISSION',403);
 return authorizationFor(access,user.userId,[...permissions]);
}
export async function assertTemplateAccess(g:AuthorizationGuard){if(!await templateDb().prepare('SELECT 1 allowed WHERE '+g.sql).bind(...g.args).first())throw new AppError('TEMPLATE_PERMISSION',403)}
export const templateMediaURL=(id:string,version:number,mediaId:string)=>'/api/admin/product-template-media?'+new URLSearchParams({id,version:String(version),mediaId});
export const templateState=(r:any)=>r?{id:r.id,revision:r.revision,version:r.current_version,status:r.status}:null;
export function templateCard(r:any):TemplateCard{
 try{return {id:r.id,revision:r.revision,version:r.current_version,status:r.status,metadata:templateMetadata(JSON.parse(r.metadata)),sourceId:r.source_id,sourceLocale:normalizeSourceLocale(r.source_locale),demo:!!r.demo,createdAt:r.created_at,updatedAt:r.updated_at,thumbnail:r.thumbnail_id?templateMediaURL(r.id,r.current_version,r.thumbnail_id):null};}catch{throw new AppError('TEMPLATE_UNAVAILABLE',503)}
}
export const templateThumbnail="(SELECT m.media_id FROM product_template_media_refs m WHERE m.template_id=t.id AND m.version=t.current_version AND m.placement='GALLERY' AND m.kind='image' ORDER BY m.sort,m.media_id LIMIT 1) thumbnail_id";
export async function templateRow(id:string,g:AuthorizationGuard){const result=await templateDb().batch<any>([templateDb().prepare('SELECT 1 allowed WHERE '+g.sql).bind(...g.args),templateDb().prepare('SELECT t.*,'+templateThumbnail+' FROM product_templates t WHERE t.id=?').bind(id)]);if(!result[0].results.length)throw new AppError('TEMPLATE_PERMISSION',403);return result[1].results[0]??null}
export async function templateVersion(id:string,version:number,g:AuthorizationGuard){const result=await templateDb().batch<any>([templateDb().prepare('SELECT 1 allowed WHERE '+g.sql).bind(...g.args),templateDb().prepare('SELECT * FROM product_template_versions WHERE template_id=? AND version=?').bind(id,version)]);if(!result[0].results.length)throw new AppError('TEMPLATE_PERMISSION',403);const row=result[1].results[0];if(!row)throw new AppError('TEMPLATE_NOT_FOUND',404);return row}
export type TemplateSnapshot={schema:1;source:CopySource};
export async function loadTemplateSnapshot(row:any,g:AuthorizationGuard):Promise<TemplateSnapshot>{
 await assertTemplateAccess(g);const bucket=templateBucket(),object=await bucket.get(row.snapshot_key);if(!object||object.size!==row.snapshot_bytes||object.size>8388608)throw new AppError('TEMPLATE_STORAGE',503);
 let parsed:any;try{parsed=JSON.parse(await object.text())}catch{throw new AppError('TEMPLATE_STORAGE',503)}
 if(parsed?.schema!==1||!parsed.source?.product||parsed.source.product.id!==row.source_id||parsed.source.product.revision!==row.source_revision||!Array.isArray(parsed.source.media)||!Array.isArray(parsed.source.translations)||!Array.isArray(parsed.source.links)||!parsed.source.taxonomy||await digest(parsed)!==row.snapshot_hash)throw new AppError('TEMPLATE_STORAGE',503);
 if(sourceLocaleOf(parsed.source.product)!==row.source_locale)throw new AppError('TEMPLATE_STORAGE',503);await assertTemplateAccess(g);return parsed;
}
export function templateVersionGuard(binding:TemplateBinding,snapshotHash:string):AuthorizationGuard{return {sql:"EXISTS(SELECT 1 FROM product_templates t JOIN product_template_versions v ON v.template_id=t.id AND v.version=t.current_version WHERE t.id=? AND t.revision=? AND t.current_version=? AND t.status='ACTIVE' AND v.snapshot_hash=?)",args:[binding.id,binding.revision,binding.version,snapshotHash]}}
export async function readTemplateCopySource(binding:TemplateBinding,sourceId:string,g:AuthorizationGuard){
 // Review choices are part of the operation request, not the immutable
 // identity used by both GET preview and POST source fingerprints.
 binding={id:binding.id,revision:binding.revision,version:binding.version};
 const before=await revision(),row=await templateRow(binding.id,g);if(!row||row.revision!==binding.revision||row.current_version!==binding.version||row.status!=='ACTIVE'||row.source_id!==sourceId)throw new AppError('COPY_CHANGED',409);
 const version=await templateVersion(binding.id,binding.version,g),snapshot=await loadTemplateSnapshot(version,g),taxonomy=await taxonomySource(),classify=taxonomyClassifier(taxonomy.document),active=new Set(taxonomy.document.tags.filter(t=>t.effectiveActive).map(t=>t.id)),links=snapshot.source.links.filter(l=>active.has(l.tag_id));
 const guard=templateVersionGuard(binding,version.snapshot_hash),hash=await digest({template:binding,snapshotHash:version.snapshot_hash,taxonomy,links});
 if(before!==await revision()||!await templateDb().prepare('SELECT 1 allowed WHERE '+guard.sql).bind(...guard.args).first())throw new AppError('COPY_CHANGED',409);await assertTemplateAccess(g);
 const source:CopySource={...snapshot.source,product:{...snapshot.source.product,productType:templateMetadata(JSON.parse(version.metadata)).productType},links,taxonomy:taxonomy.document,sourceHash:hash,revision:before};
 return {...source,guard,unavailableTags:snapshot.source.links.length-links.length,templateInfo:{binding,name:templateMetadata(JSON.parse(version.metadata)).name,capturedAt:version.created_at,classifications:classify(links.map(l=>({tagId:l.tag_id,packageId:l.package_id}))).map(c=>({group:c.groupName,path:c.path.map(p=>p.name),package:source.product.sellingModel?.packages.find(p=>p.id===c.packageId)?.name??''}))}};
}
export function snapshotForTemplate(source:CopySource,metadata:TemplateMetadata):TemplateSnapshot{
 const product=structuredClone(source.product);delete product.source;delete product.catalogKeys;delete product.hasDailyPrice;product.sourceLocale=sourceLocaleOf(source.product);product.productType=metadata.productType;
 return {schema:1,source:{...structuredClone(source),product}};
}
// Preview URLs belong only to this staff-only projection. Product HTML keeps
// its existing /api/media allowlist and cannot persist template-private URLs.
export function templatePreviewHtml(html:string,id:string,version:number,media:CopySource['media']){
 const document=parseDocument(sanitizeProductHtml(html)),map=new Map(media.filter(m=>m.kind==='image').map(m=>['/api/media/'+m.id,templateMediaURL(id,version,m.id)]));
 const walk=(node:any)=>{if(node.type==='tag'&&node.name==='img'&&node.attribs.src?.startsWith('/api/media/')){const target=map.get(node.attribs.src);if(!target)throw new AppError('TEMPLATE_STORAGE',503);node.attribs.src=target;}for(const child of node.children??[])walk(child)};walk(document);return DomUtils.getInnerHTML(document);
}
export async function templateFile(request:Request,user:PortalUser,access:StaffAccess){
 const g=templateScope(user,access),params=new URL(request.url).searchParams;if([...params.keys()].some(k=>!['id','version','mediaId'].includes(k)||params.getAll(k).length!==1)||params.size!==3)throw new AppError('TEMPLATE_INPUT');
 const id=templateId(params.get('id')),v=params.get('version');if(!v||!/^[1-9]\d*$/.test(v))throw new AppError('TEMPLATE_INPUT');const version=templateRevision(Number(v)),mediaId=templateId(params.get('mediaId'));
 const result=await templateDb().batch<any>([templateDb().prepare('SELECT 1 allowed WHERE '+g.sql).bind(...g.args),templateDb().prepare('SELECT m.* FROM product_template_media_refs m JOIN product_template_versions v ON v.template_id=m.template_id AND v.version=m.version WHERE m.template_id=? AND m.version=? AND m.media_id=?').bind(id,version,mediaId)]);
 if(!result[0].results.length)throw new AppError('TEMPLATE_PERMISSION',403);const media=result[1].results[0];if(!media||!['image/jpeg','image/png','image/webp','image/avif','video/mp4','video/webm'].includes(media.mime))throw new AppError('TEMPLATE_NOT_FOUND',404);
 const bucket=templateBucket(),head=await bucket.head(media.object_key);if(!head)throw new AppError('TEMPLATE_NOT_FOUND',404);let offset=0,length=head.size,status=200;
 const headers:Record<string,string>={...templateHeaders,'Content-Type':media.mime,'Content-Security-Policy':"default-src 'none'",'Accept-Ranges':'bytes'},range=request.headers.get('Range');
 if(range){const m=/^bytes=(\d+)-(\d*)$/.exec(range),first=m?Number(m[1]):-1,last=m?(m[2]?Number(m[2]):head.size-1):-1;if(!m||!Number.isSafeInteger(first)||!Number.isSafeInteger(last)||first<0||first>=head.size||last<first)return new Response(null,{status:416,headers:{...headers,'Content-Range':'bytes */'+head.size}});offset=first;length=Math.min(last,head.size-1)-first+1;status=206;headers['Content-Range']=`bytes ${offset}-${offset+length-1}/${head.size}`;}
 await assertTemplateAccess(g);headers['Content-Length']=String(length);if(request.method==='HEAD')return new Response(null,{status,headers});const object=await bucket.get(media.object_key,{range:{offset,length}});if(!object)throw new AppError('TEMPLATE_NOT_FOUND',404);await assertTemplateAccess(g);return new Response(object.body,{status,headers});
}
