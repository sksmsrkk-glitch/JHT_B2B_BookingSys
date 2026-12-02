import {env} from 'cloudflare:workers';
import {AppError,digest} from './booking-logic';
import {findProduct,revision} from './commerce';
import {productContentImages} from './product-sections';
import {productTranslationSource} from './translation-fields';
import {productSourceLocales,sourceLocaleOf} from './product-language';
import {taxonomySource} from './catalog-organization-source';
import {assertOperatorAccess} from './product-operators';
import type {CopyMedia} from './product-copy-core';
import type {AuthorizationGuard} from './authorization-transaction';
const db=()=>{if(!env.DB)throw new AppError('COPY_UNAVAILABLE',503);return env.DB};
export async function readCopySource(id:string,guard:AuthorizationGuard){
 await assertOperatorAccess(guard);const rev=await revision(),product=await findProduct(id,true);
 const own=await db().prepare('SELECT id,object_key,placement,kind,mime,name,alt,sort,created_at FROM product_media WHERE product_id=? AND deleted=0 ORDER BY placement,sort,created_at,id LIMIT 121').bind(id).all<CopyMedia>();
 if(own.results.length>120||own.results.filter(m=>m.placement==='GALLERY').length>20||own.results.filter(m=>m.placement==='RICH_TEXT').length>100)throw new AppError('COPY_MEDIA_LIMIT',409);
 const needed=productContentImages(product.content).filter(u=>u.startsWith('/api/media/')).map(u=>u.slice('/api/media/'.length));
 // Cross-product private file references cannot be laundered into a new public
 // product. Operators must explicitly adopt those images into the source first.
 if(needed.some(id=>!own.results.some(m=>m.id===id&&m.kind==='image')))throw new AppError('COPY_MEDIA_REFERENCE',409);
 const [translations,links]=await Promise.all([db().prepare('SELECT locale,source_hash,fields,status,revision FROM product_translations WHERE product_id=? ORDER BY locale LIMIT 14').bind(id).all<any>(),db().prepare('SELECT package_id,tag_id FROM catalog_tag_links WHERE product_id=? ORDER BY package_id,tag_id LIMIT 1001').bind(id).all<any>()]);
 if(translations.results.length>productSourceLocales.length||translations.results.some(t=>!(productSourceLocales as readonly string[]).includes(t.locale))||links.results.length>1000)throw new AppError('COPY_LIMIT',409);
 const taxonomy=await taxonomySource(),sourceHash=await digest({product,media:own.results,translations:translations.results,links:links.results,taxonomy});
 await assertOperatorAccess(guard);if(rev!==await revision())throw new AppError('COPY_CHANGED',409);
 return {product,media:own.results,translations:translations.results,links:links.results,taxonomy:taxonomy.document,sourceHash,revision:rev};
}

export type CopySource=Awaited<ReturnType<typeof readCopySource>>;
export function copyTranslationGuard(s:Pick<CopySource,'product'|'translations'>){return {sql:'(SELECT COUNT(*) FROM product_translations WHERE product_id=?)=?'+s.translations.map(()=> ' AND EXISTS(SELECT 1 FROM product_translations WHERE product_id=? AND locale=? AND revision=?)').join(''),args:[s.product.id,s.translations.length,...s.translations.flatMap(t=>[s.product.id,t.locale,t.revision])]}}
export async function copySourceCounts(s:CopySource&{unavailableTags?:number}){const hash=await digest(productTranslationSource(s.product)),fares=s.product.sellingModel?.packages.reduce((n,p)=>n+p.options.reduce((n,o)=>n+(o.fareCategories?.length??0),0),0)??0;return {...(fares?{fares}:{}),gallery:s.media.filter(m=>m.placement==='GALLERY').length,body:s.media.filter(m=>m.placement==='RICH_TEXT').length,externalImages:productContentImages(s.product.content).filter(u=>!u.startsWith('/api/media/')).length,packages:s.product.sellingModel?.packages.length??0,options:s.product.sellingModel?.packages.reduce((n,p)=>n+p.options.length,0)??0,pools:s.product.sellingModel?.pools.length??0,slots:s.product.sellingModel?.pools.reduce((n,p)=>n+p.slots.length,0)??0,translations:s.translations.filter(t=>t.source_hash===hash&&t.locale!==sourceLocaleOf(s.product)).length,tags:s.links.length,detachedPois:s.product.content?.pois.filter(p=>p.library).length??0,...(s.unavailableTags?{unavailableTags:s.unavailableTags}:{})}}
