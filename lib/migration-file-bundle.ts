import {inspectMedia,mediaLimits,mediaSha} from './media-file';
export type BundleAsset={id:string;product_id:string;source_url:string;kind:string;placement:string;status:string;revision:number;linked_revision:number;lease_until:number;sha256:string;bytes:number;mime:string};
type BundleFile={assetId:string;sourceUrl:string;mime:string;sha256:string;base64:string};
type Decoded=BundleFile&{bytes:Uint8Array<ArrayBuffer>};
export const sourceBundleLimits={bytes:30*1024*1024,files:40};
function fail(code='SOURCE_BUNDLE_INVALID'):never{throw Error(code)}
const object=(x:any)=>!!x&&typeof x==='object'&&!Array.isArray(x);
export async function decodeSourceFileBundle(text:string,jobId:string,assets:BundleAsset[]):Promise<Decoded[]>{
 if(typeof text!=='string'||new TextEncoder().encode(text).length>sourceBundleLimits.bytes)fail('SOURCE_BUNDLE_LIMIT');
 let b:any;try{b=JSON.parse(text)}catch{fail()}
 if(!object(b)||Object.keys(b).some(k=>!['format','jobId','files'].includes(k))||b.format!=='JHT_SOURCE_FILES_V1'||b.jobId!==jobId)fail('SOURCE_BUNDLE_SCOPE');
 if(!Array.isArray(b.files)||!b.files.length||b.files.length>sourceBundleLimits.files)fail('SOURCE_BUNDLE_LIMIT');
 const seen=new Set(),result:Decoded[]=[];
 for(const f of b.files){
  if(!object(f)||Object.keys(f).sort().join(',')!==['assetId','sourceUrl','mime','sha256','base64'].sort().join(',')||typeof f.assetId!=='string'||seen.has(f.assetId))fail();seen.add(f.assetId);
  const a=assets.find(a=>a.id===f.assetId);if(!a||a.kind!=='image'||f.sourceUrl!==a.source_url)fail('SOURCE_BUNDLE_SCOPE');
  if(!['image/jpeg','image/png','image/webp','image/avif'].includes(f.mime)||typeof f.sha256!=='string'||!/^[a-f0-9]{64}$/.test(f.sha256)||typeof f.base64!=='string'||!f.base64.length||f.base64.length>Math.ceil(mediaLimits.image/3)*4||f.base64.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(f.base64))fail();
  let raw:string;try{raw=atob(f.base64);if(btoa(raw)!==f.base64)fail()}catch{fail()}
  const bytes=Uint8Array.from(raw!,c=>c.charCodeAt(0));try{inspectMedia(bytes,f.mime,'image')}catch{fail()}
  if(await mediaSha(bytes)!==f.sha256)fail('SOURCE_BUNDLE_HASH');result.push({...f,bytes});
 }
 return result;
}
type State={revision:number;job:{id:string;status:string};assets:BundleAsset[];availableMedia:{id:string;product_id:string;placement:string;kind:string;name:string}[]};
export type SourceBundleTransport={state:()=>Promise<State>;upload:(args:{productId:string;placement:string;name:string;mime:string;bytes:Uint8Array<ArrayBuffer>;revision:number})=>Promise<string>;read:(id:string)=>Promise<{mime:string;bytes:Uint8Array<ArrayBuffer>}>;link:(args:{assetId:string;assetRevision:number;mediaId:string})=>Promise<any>};
export async function registerSourceFileBundle(text:string,jobId:string,transport:SourceBundleTransport,stopped:()=>boolean=()=>false,progress?:(done:number,total:number)=>void){
 let state=await transport.state();if(state.job.id!==jobId||state.job.status!=='APPLIED')fail('SOURCE_BUNDLE_SCOPE');
 const files=await decodeSourceFileBundle(text,jobId,state.assets);let done=0,skipped=0;
 for(const [index,f]of files.entries()){
  if(stopped())return {done,skipped,total:files.length,stopped:true};if(index)state=await transport.state();
  const a=state.assets.find(a=>a.id===f.assetId);if(!a||state.job.id!==jobId||state.job.status!=='APPLIED'||a.source_url!==f.sourceUrl||a.kind!=='image')fail('SOURCE_BUNDLE_SCOPE');
  if(a.status==='READY'){if(a.sha256!==f.sha256||a.bytes!==f.bytes.length||a.mime!==f.mime)fail('SOURCE_BUNDLE_CONFLICT');skipped++;progress?.(done+skipped,files.length);continue;}
  if(a.linked_revision||a.status==='COPYING'&&a.lease_until>Date.now())fail('SOURCE_BUNDLE_BUSY');
  const ext=({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif'} as Record<string,string>)[f.mime],name='migration-'+a.id+'.'+ext,candidates=state.availableMedia.filter(m=>m.product_id===a.product_id&&m.placement===a.placement&&m.kind==='image'&&m.name===name);
  let mediaId='';for(const m of candidates){const saved=await transport.read(m.id);if(saved.mime===f.mime&&saved.bytes.length===f.bytes.length&&await mediaSha(saved.bytes)===f.sha256){mediaId=m.id;break;}}
  if(candidates.length&&!mediaId)fail('SOURCE_BUNDLE_CONFLICT');
  if(!mediaId)mediaId=await transport.upload({productId:a.product_id,placement:a.placement,name,mime:f.mime,bytes:f.bytes,revision:state.revision});
  const linked=await transport.link({assetId:a.id,assetRevision:a.revision,mediaId});
  if(linked.replayed){state=await transport.state();const current=state.assets.find(x=>x.id===a.id);if(current?.status!=='READY'||current.sha256!==f.sha256||current.bytes!==f.bytes.length)fail('SOURCE_BUNDLE_HASH');}
  else if(linked.sha256!==f.sha256||linked.size!==f.bytes.length)fail('SOURCE_BUNDLE_HASH');
  done++;progress?.(done+skipped,files.length);
 }
 return {done,skipped,total:files.length,stopped:false};
}
