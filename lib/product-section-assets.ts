import {env} from 'cloudflare:workers';
import {PDFDocument} from 'pdf-lib';
import {embedDocumentPng} from './document-png';
import {parseDocument,DomUtils} from 'htmlparser2';
import {AppError} from './booking-logic';
import {inspectMedia,mediaSha} from './media-file';
import {richImages} from './rich-text';
import {voucherImageDimensions} from './voucher-templates';
import type {DocumentImageResources} from './voucher-template-render';

export type FrozenProductImage={id:string;url:string;objectKey:string;name:string;mime:'image/png'|'image/jpeg';bytes:number;sha256:string;width:number;height:number};
const mediaId=(url:string)=>/^\/api\/media\/([a-zA-Z0-9_-]{1,100})$/.exec(url)?.[1];
export function assertProductImageBudget(assets:FrozenProductImage[]){
 if(!Array.isArray(assets)||assets.length>2000)throw new AppError('PRODUCT_DOCUMENT_IMAGE_LIMIT',413);
 const physical=new Map<string,FrozenProductImage>(),ids=new Map<string,string>();
 for(const a of assets){
  if(!a||mediaId(a.url)!==a.id||typeof a.objectKey!=='string'||!a.objectKey||a.objectKey.length>600||typeof a.name!=='string'||!['image/png','image/jpeg'].includes(a.mime)||!Number.isSafeInteger(a.bytes)||a.bytes<12||a.bytes>4000000||!/^[a-f0-9]{64}$/.test(a.sha256)||!Number.isSafeInteger(a.width)||!Number.isSafeInteger(a.height)||a.width<1||a.height<1||a.width>4096||a.height>4096)throw new AppError('PRODUCT_DOCUMENT_IMAGE',409);
  const fingerprint=JSON.stringify([a.objectKey,a.mime,a.bytes,a.sha256,a.width,a.height]);
  if(ids.has(a.id)&&ids.get(a.id)!==fingerprint)throw new AppError('PRODUCT_DOCUMENT_IMAGE',409);ids.set(a.id,fingerprint);
  const prior=physical.get(a.sha256);if(prior&&(prior.mime!==a.mime||prior.bytes!==a.bytes||prior.width!==a.width||prior.height!==a.height))throw new AppError('PRODUCT_DOCUMENT_IMAGE',409);physical.set(a.sha256,a);
 }
 const unique=[...physical.values()];
 if(unique.length>100||unique.reduce((n,a)=>n+a.bytes,0)>4000000||unique.reduce((n,a)=>n+a.width*a.height,0)>100000000||unique.filter(a=>a.mime==='image/png').reduce((n,a)=>n+a.width*a.height,0)>4000000)throw new AppError('PRODUCT_DOCUMENT_IMAGE_LIMIT',413);
}
async function bytesAt(objectKey:string){
 if(!env.BUCKET)throw new AppError('PRODUCT_DOCUMENT_IMAGE_STORAGE',503);
 const object=await env.BUCKET.get(objectKey);if(!object)throw new AppError('PRODUCT_DOCUMENT_IMAGE_MISSING',503);
 if(object.size>4000000){await object.body?.cancel();throw new AppError('PRODUCT_DOCUMENT_IMAGE_LIMIT',413)}
 const bytes=new Uint8Array(await object.arrayBuffer());if(bytes.length!==object.size)throw new AppError('PRODUCT_DOCUMENT_IMAGE_INTEGRITY',503);
 return {bytes,sha256:await mediaSha(bytes),storedHash:object.customMetadata?.sha256};
}
export async function freezeProductImages(productId:string,htmls:string[],includeRetained=false){
 const urls=[...new Set(htmls.flatMap(richImages))];if(!urls.length)return [];
 if(urls.some(url=>!mediaId(url)))throw new AppError('PRODUCT_DOCUMENT_IMAGE_LOCAL',409);
 if(urls.length>700)throw new AppError('PRODUCT_DOCUMENT_IMAGE_LIMIT',413);
 if(!env.DB)throw new AppError('PRODUCT_DOCUMENT_IMAGE_STORAGE',503);
 const rows:any[]=[];for(let at=0;at<urls.length;at+=80){const chunk=urls.slice(at,at+80);rows.push(...(await env.DB.prepare(`SELECT id,product_id,object_key,kind,mime,name,deleted FROM product_media WHERE id IN (${chunk.map(()=>'?').join(',')})`).bind(...chunk.map(mediaId)).all<any>()).results)}
 const assets:FrozenProductImage[]=[],read=new Map<string,Awaited<ReturnType<typeof bytesAt>>>(),physical=new Map<string,Uint8Array<ArrayBuffer>>(),validated=new Set<string>(),validation=includeRetained?undefined:await PDFDocument.create();
 for(const url of urls){
  const row=rows.find(r=>r.id===mediaId(url));if(!row||row.product_id!==productId||row.deleted&&!includeRetained||row.kind!=='image'||!['image/png','image/jpeg'].includes(row.mime))throw new AppError('PRODUCT_DOCUMENT_IMAGE',409);
  let file=read.get(row.object_key);if(!file){file=await bytesAt(row.object_key);const shared=physical.get(file.sha256);if(shared)file={...file,bytes:shared};else physical.set(file.sha256,file.bytes);read.set(row.object_key,file)}
  if(file.storedHash&&file.storedHash!==file.sha256)throw new AppError('PRODUCT_DOCUMENT_IMAGE_INTEGRITY',503);
  try{inspectMedia(file.bytes,row.mime,'image')}catch{throw new AppError('PRODUCT_DOCUMENT_IMAGE',409)}
  let dimensions;try{dimensions=voucherImageDimensions(file.bytes,row.mime)}catch{throw new AppError('PRODUCT_DOCUMENT_IMAGE',409)}
  assets.push({id:row.id,url,objectKey:row.object_key,name:row.name,mime:row.mime,bytes:file.bytes.length,sha256:file.sha256,...dimensions});assertProductImageBudget(assets);
  if(validation&&!validated.has(file.sha256)){try{if(row.mime==='image/png')await embedDocumentPng(validation,file.bytes);else await validation.embedJpg(file.bytes)}catch{throw new AppError('PRODUCT_DOCUMENT_IMAGE',409)}validated.add(file.sha256)}
 }
 return assets;
}
export async function productImageResources(assets:FrozenProductImage[]=[]):Promise<DocumentImageResources>{
 assertProductImageBudget(assets);const result:DocumentImageResources=new Map(),read=new Map<string,Awaited<ReturnType<typeof bytesAt>>>(),physical=new Map<string,Uint8Array<ArrayBuffer>>();
 for(const a of assets){let file=read.get(a.objectKey);if(!file){file=await bytesAt(a.objectKey);const shared=physical.get(file.sha256);if(shared)file={...file,bytes:shared};else physical.set(file.sha256,file.bytes);read.set(a.objectKey,file)}if(file.bytes.length!==a.bytes||file.sha256!==a.sha256)throw new AppError('PRODUCT_DOCUMENT_IMAGE_INTEGRITY',503);result.set('product:'+a.sha256,{asset:{mime:a.mime,sha256:a.sha256},bytes:file.bytes})}
 return result;
}
export function productDocumentHtml(html:string,assets:FrozenProductImage[]=[],url:(asset:FrozenProductImage)=>string=a=>'jht-asset:product:'+a.sha256){
 const document=parseDocument(html);const walk=(node:any)=>{if(node.type==='tag'&&node.name==='img'){const asset=assets.find(a=>a.url===node.attribs.src);if(!asset)throw new AppError('PRODUCT_DOCUMENT_IMAGE',409);node.attribs.src=url(asset)}for(const child of node.children??[])walk(child)};walk(document);return DomUtils.getInnerHTML(document);
}
export function productSectionLeadHeight(html:string,assets:FrozenProductImage[],width:number,wrap:(text:string,width:number,size:number)=>string[]){
 let prefix='',image:FrozenProductImage|undefined;const walk=(node:any)=>{if(image)return;if(node.type==='text')prefix+=node.data;if(node.type==='tag'&&node.name==='img'){image=assets.find(a=>a.url===node.attribs.src);return}for(const child of node.children??[])walk(child);if(['p','div','h1','h2','h3','h4','li','tr','br'].includes(node.name))prefix+='\n'};walk(parseDocument(html));
 const lines=wrap(prefix.trim().slice(0,2001),width,15).length;
 if(!image||prefix.length>2000||lines>8)return 40;
 const file=image as FrozenProductImage,scale=Math.min(1,width/file.width,220/file.height),height=file.height*scale+12+lines*25+(prefix.match(/\n/g)?.length??0)*7;
 return height<=560?height:40;
}
export async function inlineProductImageUrls(assets:FrozenProductImage[]=[]){
 const resources=await productImageResources(assets),urls=new Map<string,string>(),physical=new Map<string,string>();for(const a of assets){let uri=physical.get(a.sha256);if(!uri){const bytes=resources.get('product:'+a.sha256)!.bytes;let binary='';for(let at=0;at<bytes.length;at+=16384)binary+=String.fromCharCode(...bytes.subarray(at,at+16384));uri='data:'+a.mime+';base64,'+btoa(binary);physical.set(a.sha256,uri)}urls.set(a.id,uri)}return urls;
}
