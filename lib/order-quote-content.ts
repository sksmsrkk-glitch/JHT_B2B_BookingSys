import {env} from 'cloudflare:workers';
import {AppError} from './booking-logic';
import {mediaSha} from './media-file';

export const orderQuoteContentFormat='JHT_ORDER_QUOTE_CONTENT_V1';
const encoder=new TextEncoder(),validId=(v:unknown):v is string=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(v);
type Reference={lineKey:string;productId:string;objectKey:string;sha256:string;bytes:number;productKeys:string[]};
const fail=(reason='INTEGRITY'):never=>{throw new AppError('ORDER_QUOTE_CONTENT_'+reason,reason==='LIMIT'?413:503)};
const bucket=()=>{if(!env.BUCKET)fail('STORAGE');return env.BUCKET!};
const parse=(raw:string)=>{let value;try{value=JSON.parse(raw)}catch{fail()}if(!value||typeof value!=='object'||Array.isArray(value))fail();return value};
function checkedItems(document:any){if(!document||!Array.isArray(document.items)||document.items.length<1||document.items.length>20||document.items.some((i:any)=>!validId(i?.key)||!validId(i?.snapshot?.product?.id))||new Set(document.items.map((i:any)=>i.key)).size!==document.items.length)fail();return document.items as any[]}

// Keep the operational snapshot and agreement requirements in D1 for existing
// SQL reviews. Only the large, immutable product content/provenance moves to R2.
export async function captureOrderQuoteDocument(quoteId:string,document:any){
 if(!validId(quoteId)||Object.hasOwn(document,'contentSnapshotFormat')||Object.hasOwn(document,'contentSnapshots')||Object.hasOwn(document,'contentSnapshotQuoteId'))fail();const sourceItems=checkedItems(document);
 let estimate=encoder.encode(JSON.stringify({...document,items:[]})).length;
 for(const item of sourceItems){estimate+=encoder.encode(JSON.stringify(item)).length+1;if(estimate>500000)break}
 if(estimate<=500000)return JSON.stringify(document);
 const references:Reference[]=[],written=new Set<string>(),prepared=new WeakMap<object,{bytes:Uint8Array<ArrayBuffer>;sha256:string}|null>(),items=[];
 for(const item of sourceItems){
  const original=item.snapshot.product;let part=prepared.get(original);
  if(part===undefined){const fields=Object.fromEntries(['content','source'].filter(key=>Object.hasOwn(original,key)&&original[key]!==undefined).map(key=>[key,original[key]]));if(!Object.keys(fields).length)part=null;else{const bytes=encoder.encode(JSON.stringify(fields));if(bytes.length>2000000)fail('LIMIT');part={bytes,sha256:await mediaSha(bytes)}}prepared.set(original,part)}
  if(!part){items.push(item);continue}
  const objectKey='order-quote-product-content/'+quoteId+'/'+part.sha256+'.json';
  if(!written.has(objectKey)){const prior=await bucket().get(objectKey);if(prior){if(prior.size!==part.bytes.length){await prior.body?.cancel();fail()}const saved=new Uint8Array(await prior.arrayBuffer());if(saved.length!==part.bytes.length||await mediaSha(saved)!==part.sha256)fail()}else await bucket().put(objectKey,part.bytes,{httpMetadata:{contentType:'application/json'},customMetadata:{sha256:part.sha256}});written.add(objectKey)}
  const {content,source,...product}=original;items.push({...item,snapshot:{...item.snapshot,product}});references.push({lineKey:item.key,productId:product.id,objectKey,sha256:part.sha256,bytes:part.bytes.length,productKeys:Object.keys(original).filter(key=>original[key]!==undefined)});
 }
 const stored=references.length?{...document,items,contentSnapshotFormat:orderQuoteContentFormat,contentSnapshotQuoteId:quoteId,contentSnapshots:references}:document,raw=JSON.stringify(stored);
 if(encoder.encode(raw).length>1900000)fail('LIMIT');return raw;
}

export async function readOrderQuoteDocument(quoteId:string,raw:string){
 if(typeof raw!=='string'||raw.length>2000000||encoder.encode(raw).length>2000000)fail('LIMIT');const document=parse(raw);if(document.contentSnapshotFormat===undefined){if(Object.hasOwn(document,'contentSnapshots')||Object.hasOwn(document,'contentSnapshotQuoteId'))fail();return document;}
 if(!validId(quoteId)||document.contentSnapshotFormat!==orderQuoteContentFormat||document.contentSnapshotQuoteId!==quoteId||!Array.isArray(document.contentSnapshots)||document.contentSnapshots.length<1||document.contentSnapshots.length>20)fail();const items=checkedItems(document),references=document.contentSnapshots as Reference[],keys=new Set<string>(),sizes=new Map<string,number>();
 for(const ref of references){const item=items.find(i=>i.key===ref?.lineKey);if(!ref||!item||keys.has(ref.lineKey)||!validId(ref.productId)||ref.productId!==item.snapshot.product.id||Object.hasOwn(item.snapshot.product,'content')||Object.hasOwn(item.snapshot.product,'source')||!/^[a-f0-9]{64}$/.test(ref.sha256)||!Number.isSafeInteger(ref.bytes)||ref.bytes<2||ref.bytes>2000000||ref.objectKey!=='order-quote-product-content/'+quoteId+'/'+ref.sha256+'.json'||sizes.has(ref.sha256)&&sizes.get(ref.sha256)!==ref.bytes||!Array.isArray(ref.productKeys)||ref.productKeys.length<1||ref.productKeys.length>100||ref.productKeys.some(key=>typeof key!=='string'||!key||key.length>100)||new Set(ref.productKeys).size!==ref.productKeys.length||Object.keys(ref).some(key=>!['lineKey','productId','objectKey','sha256','bytes','productKeys'].includes(key)))fail();keys.add(ref.lineKey);sizes.set(ref.sha256,ref.bytes)}
 const loaded=new Map<string,any>();for(const ref of references){if(loaded.has(ref.sha256))continue;const object=await bucket().get(ref.objectKey);if(!object)return fail('MISSING');if(object.size!==ref.bytes){await object.body?.cancel();fail()}const bytes=new Uint8Array(await object.arrayBuffer());if(bytes.length!==ref.bytes||await mediaSha(bytes)!==ref.sha256)fail();let decoded;try{decoded=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{fail()}const fields=parse(decoded!);if(!Object.keys(fields).length||Object.keys(fields).some(key=>!['content','source'].includes(key)))fail();loaded.set(ref.sha256,fields)}
 const {contentSnapshotFormat,contentSnapshotQuoteId,contentSnapshots,...safe}=document;return{...safe,items:items.map(item=>{const ref=references.find(r=>r.lineKey===item.key);if(!ref)return item;const merged={...item.snapshot.product,...loaded.get(ref.sha256)};if(ref.productKeys.length!==Object.keys(merged).length||ref.productKeys.some(key=>!Object.hasOwn(merged,key)))fail();return{...item,snapshot:{...item.snapshot,product:Object.fromEntries(ref.productKeys.map(key=>[key,merged[key]]))}}})};
}
