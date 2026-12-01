import {env} from 'cloudflare:workers';
import {AppError} from './booking-logic';
import {mediaSha} from './media-file';

export const orderDocumentSnapshotFormat='JHT_ORDER_DOCUMENT_PARTS_V1';
type Part={bookingId:string;objectKey:string;sha256:string;bytes:number};
type SnapshotSource={order:{id:string};fingerprint:string;rows:{id:string;snapshot:string}[];snapshot:{id:string;items:{id:string;[key:string]:unknown}[];[key:string]:unknown}};
const text=new TextEncoder(),id=(value:unknown):value is string=>typeof value==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(value);
const fail=(code='INTEGRITY'):never=>{throw new AppError('ORDER_DOCUMENT_SNAPSHOT_'+code,503)};
const storage=()=>{if(!env.BUCKET)fail('STORAGE');return env.BUCKET!};
function snapshotObject(raw:string){let value;try{value=JSON.parse(raw)}catch{fail()}if(!value||typeof value!=='object'||Array.isArray(value))fail();return value}

// Small editions keep the historical inline JSON. Large editions retain each
// immutable booked snapshot in private R2, leaving a small D1 record/archival row.
export async function captureOrderDocumentSnapshot(source:SnapshotSource){
 const orderId=source.order.id,items=source.snapshot.items;
 if(!id(orderId)||source.snapshot.id!==orderId||!/^[a-f0-9]{64}$/.test(source.fingerprint)||!Array.isArray(items)||items.length<1||items.length>20||items.length!==source.rows.length||items.some(item=>!item||typeof item!=='object'||Object.hasOwn(item,'snapshot'))||new Set(items.map(i=>i.id)).size!==items.length)fail();
 const metadata=JSON.stringify(source.snapshot);if(text.encode(metadata).length>500000)fail('LIMIT');
 const raw=source.rows.map((row,index)=>{if(!id(row.id)||row.id!==items[index].id||typeof row.snapshot!=='string')fail();const bytes=text.encode(row.snapshot);if(!bytes.length||bytes.length>2000000)fail('LIMIT');return{row,bytes}});
 if(text.encode(metadata).length+raw.reduce((n,p)=>n+p.bytes.length+20,0)<=500000){return JSON.stringify({...source.snapshot,items:items.map((item,index)=>({...item,snapshot:snapshotObject(raw[index].row.snapshot)}))})}
 const parts:Part[]=[],checked=new Set<string>();
 for(const {row,bytes}of raw){
  snapshotObject(row.snapshot);const sha256=await mediaSha(bytes),objectKey='order-document-snapshots/'+orderId+'/'+sha256+'.json';
  if(!checked.has(objectKey)){
   const prior=await storage().get(objectKey);
   if(prior){if(prior.size!==bytes.length){await prior.body?.cancel();fail()}const saved=new Uint8Array(await prior.arrayBuffer());if(saved.length!==bytes.length||await mediaSha(saved)!==sha256)fail()}
   else await storage().put(objectKey,bytes,{httpMetadata:{contentType:'application/json'},customMetadata:{sha256}});
   checked.add(objectKey);
  }
  parts.push({bookingId:row.id,objectKey,sha256,bytes:bytes.length});
 }
 return JSON.stringify({format:orderDocumentSnapshotFormat,orderId,fingerprint:source.fingerprint,order:source.snapshot,parts});
}

export async function readOrderDocumentSnapshot(raw:string,orderId:string,fingerprint:string){
 if(typeof raw!=='string'||raw.length>2000000||text.encode(raw).length>2000000)fail('LIMIT');
 const marker=snapshotObject(raw);if(marker.format===undefined)return marker;
 if(marker.format!==orderDocumentSnapshotFormat||!id(orderId)||marker.orderId!==orderId||!/^[a-f0-9]{64}$/.test(fingerprint)||marker.fingerprint!==fingerprint||!marker.order||marker.order.id!==orderId||!Array.isArray(marker.order.items)||!Array.isArray(marker.parts)||marker.parts.length<1||marker.parts.length>20||marker.parts.length!==marker.order.items.length||Object.keys(marker).some(k=>!['format','orderId','fingerprint','order','parts'].includes(k))||text.encode(raw).length>500000)fail();
 const ids=new Set<string>(),sizes=new Map<string,number>();for(const [index,part]of marker.parts.entries()){
  if(!part||!id(part.bookingId)||part.bookingId!==marker.order.items[index]?.id||Object.hasOwn(marker.order.items[index],'snapshot')||ids.has(part.bookingId)||!/^[a-f0-9]{64}$/.test(part.sha256)||!Number.isSafeInteger(part.bytes)||part.bytes<1||part.bytes>2000000||part.objectKey!=='order-document-snapshots/'+orderId+'/'+part.sha256+'.json'||sizes.has(part.sha256)&&sizes.get(part.sha256)!==part.bytes||Object.keys(part).some(k=>!['bookingId','objectKey','sha256','bytes'].includes(k)))fail();ids.add(part.bookingId);sizes.set(part.sha256,part.bytes);
 }
 const items=[],parsed=new Map<string,unknown>();for(const [index,part]of (marker.parts as Part[]).entries()){
  if(parsed.has(part.sha256)){items.push({...marker.order.items[index],snapshot:parsed.get(part.sha256)});continue}
  const object=await storage().get(part.objectKey);if(!object)return fail('MISSING');
  if(object.size!==part.bytes){await object.body?.cancel();fail()}
  const bytes=new Uint8Array(await object.arrayBuffer());if(bytes.length!==part.bytes||await mediaSha(bytes)!==part.sha256)fail();
  let value;try{value=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{fail()}
  const snapshot=snapshotObject(value!);parsed.set(part.sha256,snapshot);items.push({...marker.order.items[index],snapshot});
 }
 return {...marker.order,items};
}
