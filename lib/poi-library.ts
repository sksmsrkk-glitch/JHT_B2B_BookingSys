import {env} from 'cloudflare:workers';
import {AppError,digest} from './booking-logic';
import {authorizedBatch,type AuthorizationGuard} from './authorization-transaction';
import type {PortalUser} from './partners';
import {normalizePoiDocument,poiText,poiId,poiRevision,poiView,poiReference,type PoiDocument,type PoiReference,type PoiGalleryReference,type PoiAsset} from './poi-library-types';
import type {ProductContent} from './product-content';
const db=()=>{if(!env.DB)throw new AppError('POI_UNAVAILABLE',503);return env.DB};
export async function assertPoiAccess(g:AuthorizationGuard){if(!await db().prepare('SELECT 1 allowed WHERE '+g.sql).bind(...g.args).first())throw new AppError('POI_ACCESS_CHANGED',403);}
export async function productMediaObjectInUse(objectKey:string){return !!await db().prepare("SELECT id FROM product_media WHERE object_key=? AND deleted=0 UNION ALL SELECT poi_id AS id FROM poi_library_versions v,json_each(json_extract(v.document,'$.gallery')) a WHERE json_extract(a.value,'$.objectKey')=? UNION ALL SELECT template_id AS id FROM product_template_media_refs WHERE object_key=? LIMIT 1").bind(objectKey,objectKey,objectKey).first();}
async function version(id:string,revision:number){const row=await db().prepare('SELECT document FROM poi_library_versions WHERE poi_id=? AND revision=?').bind(id,revision).first<{document:string}>();if(!row)throw new AppError('POI_NOT_FOUND',404);return JSON.parse(row.document) as PoiDocument;}
const like=(s:string)=>'%'+s.replace(/[\\%_]/g,c=>'\\'+c)+'%';
export async function readPoiLibrary(params:URLSearchParams,user:PortalUser,g:AuthorizationGuard){
 await assertPoiAccess(g);const mode=params.get('mode')??'list',allowed=mode==='detail'?['mode','id','revision','requestKey']:mode==='media'?['mode','productId']:['mode','q','country','city','status','after'];
 if([...params.keys()].some(k=>!allowed.includes(k)||params.getAll(k).length!==1)||!['list','detail','media'].includes(mode))throw new AppError('POI_INVALID');
 let result:any;
 if(mode==='detail'){
  const id=poiId(params.get('id')),key=params.has('requestKey')?poiText(params.get('requestKey'),160,true):'';
  // Read the current head and this actor's intent in one SQLite snapshot.
  const row=await db().prepare('SELECT revision,document,(SELECT result_json FROM poi_library_events e WHERE e.actor=? AND e.request_key=? AND e.poi_id=poi_library.id) AS operation_result FROM poi_library WHERE id=?').bind(user.userId,key,id).first<any>();
  if(!row){if(!key||params.has('revision'))throw new AppError('POI_NOT_FOUND',404);result={poiId:id,record:null,currentRevision:0,currentStatus:null,operation:{state:'NOT_FOUND'}};}
  else{const rev=params.has('revision')?poiRevision(Number(params.get('revision'))):row.revision;if(!rev||params.has('revision')&&!/^[1-9]\d*$/.test(params.get('revision')!))throw new AppError('POI_INVALID');
   const doc=rev===row.revision?JSON.parse(row.document):await version(id,rev);
   result={poiId:id,record:poiView(id,rev,doc),currentRevision:row.revision,currentStatus:JSON.parse(row.document).status,...(key?{operation:row.operation_result?{state:'COMMITTED',committed:JSON.parse(row.operation_result)}:{state:'NOT_FOUND'}}:{})};
  }
 }else if(mode==='media'){
  const id=poiId(params.get('productId'));const rows=await db().prepare("SELECT id,kind,name,alt FROM product_media WHERE product_id=? AND deleted=0 AND placement='GALLERY' ORDER BY sort,created_at LIMIT 20").bind(id).all<any>();
  result={productId:id,media:rows.results.map(m=>({...m,url:'/api/media/'+m.id}))};
 }else{
  const q=poiText(params.get('q')??'',200),country=poiText(params.get('country')??'',100),city=poiText(params.get('city')??'',100),status=params.get('status')??'ACTIVE',after=params.has('after')?poiId(params.get('after')):'';
  if(!['ACTIVE','ARCHIVED','ALL'].includes(status))throw new AppError('POI_INVALID');
  const clauses=['id>?'],args:any[]=[after];if(status!=='ALL'){clauses.push("json_extract(document,'$.status')=?");args.push(status)}
  for(const [key,value]of [['country',country],['city',city]])if(value){clauses.push("json_extract(document,'$."+key+"')=?");args.push(value)}
  if(q){clauses.push("(id LIKE ? ESCAPE '\\' OR json_extract(document,'$.name') LIKE ? ESCAPE '\\' OR json_extract(document,'$.address') LIKE ? ESCAPE '\\' OR EXISTS(SELECT 1 FROM json_each(json_extract(document,'$.aliases')) a WHERE a.value LIKE ? ESCAPE '\\') OR EXISTS(SELECT 1 FROM json_each(json_extract(document,'$.translations')) t WHERE json_extract(t.value,'$.name') LIKE ? ESCAPE '\\'))");args.push(...Array(5).fill(like(q)))}
  const rows=(await db().prepare('SELECT id,revision,document FROM poi_library WHERE '+clauses.join(' AND ')+' ORDER BY id LIMIT 26').bind(...args).all<any>()).results;
  result={rows:rows.slice(0,25).map(r=>poiView(r.id,r.revision,JSON.parse(r.document))),next:rows.length>25?rows[24].id:null};
 }
 await assertPoiAccess(g);return {viewerSubject:user.userId,...result};
}
export async function savePoiLibrary(input:any,user:PortalUser,g:AuthorizationGuard){
 if(input.op!=='save'||Object.keys(input).some(k=>!['op','id','revision','document','gallery','requestKey','reason'].includes(k)))throw new AppError('POI_INVALID');
 const id=poiId(input.id),expected=poiRevision(input.revision),key=poiText(input.requestKey,160,true),reason=poiText(input.reason,500,true),body=normalizePoiDocument(input.document);
 if(/\s/.test(key)||!Array.isArray(input.gallery)||input.gallery.length>20)throw new AppError('POI_INVALID');
 const gallery=input.gallery.map((v:any)=>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!['type','id','alt'].includes(k))||!['LIBRARY','PRODUCT'].includes(v.type))throw new AppError('POI_INVALID');return {type:v.type,id:poiId(v.id),alt:poiText(v.alt,200)}});
 if(new Set(gallery.map((v:any)=>v.type+':'+v.id)).size!==gallery.length)throw new AppError('POI_INVALID');
 await assertPoiAccess(g);const fingerprint=await digest({id,expected,reason,body,gallery}),replay=async()=>{const old=await db().prepare('SELECT fingerprint,result_json FROM poi_library_events WHERE actor=? AND request_key=?').bind(user.userId,key).first<any>();if(!old)return null;if(old.fingerprint!==fingerprint)throw new AppError('POI_KEY_CONFLICT',409);await assertPoiAccess(g);return {viewerSubject:user.userId,replayed:true,committed:JSON.parse(old.result_json)};};
 const prior=await replay();if(prior)return prior;
 const current=await db().prepare('SELECT revision,document FROM poi_library WHERE id=?').bind(id).first<any>();if((current?.revision??0)!==expected){const done=await replay();if(done)return done;throw new AppError('POI_CHANGED',409);}
 const old=current?JSON.parse(current.document) as PoiDocument:null,assets:PoiAsset[]=[],guards:string[]=[],args:any[]=[];
 for(const v of gallery){if(v.type==='LIBRARY'){const a=old?.gallery.find(a=>a.id===v.id);if(!a)throw new AppError('POI_ASSET_CHANGED',409);assets.push({...a,alt:v.alt});}else{
  const a=await db().prepare("SELECT * FROM product_media WHERE id=? AND deleted=0 AND placement='GALLERY'").bind(v.id).first<any>();if(!a)throw new AppError('POI_ASSET_CHANGED',409);
  assets.push({id:crypto.randomUUID(),objectKey:a.object_key,kind:a.kind,mime:a.mime,name:a.name,alt:v.alt});guards.push("EXISTS(SELECT 1 FROM product_media WHERE id=? AND object_key=? AND deleted=0 AND placement='GALLERY')");args.push(a.id,a.object_key);
 }}
 const doc:PoiDocument={...body,gallery:assets},now=Date.now(),result={id,revision:expected+1},marker=crypto.randomUUID();
 try{await authorizedBatch(db(),[
  db().prepare('INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN COALESCE((SELECT revision FROM poi_library WHERE id=?),0)=?'+(guards.length?' AND '+guards.join(' AND '):'')+' THEN 1 ELSE 0 END').bind(marker,id,expected,...args),
  db().prepare('INSERT INTO poi_library(id,revision,document,updated_at,updated_by) VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,document=excluded.document,updated_at=excluded.updated_at,updated_by=excluded.updated_by').bind(id,expected+1,JSON.stringify(doc),now,user.userId),
  db().prepare('INSERT INTO poi_library_versions(poi_id,revision,document,created_at,created_by) VALUES(?,?,?,?,?)').bind(id,expected+1,JSON.stringify(doc),now,user.userId),
  db().prepare('INSERT INTO poi_library_events(id,poi_id,revision,actor,request_key,fingerprint,reason,result_json,created_at) VALUES(?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),id,expected+1,user.userId,key,fingerprint,reason,JSON.stringify(result),now),
  db().prepare('DELETE FROM mutation_guards WHERE id=?').bind(marker)
 ],g);}catch(e){const done=await replay();if(done)return done;if(String(e).includes('mutation_guard_valid'))throw new AppError('POI_CHANGED',409);throw e;}
 await assertPoiAccess(g);return {viewerSubject:user.userId,replayed:false,committed:result};
}
// Product saves pin immutable POI versions. Library edits never rewrite products or bookings.
export async function productPoiBindings(content:ProductContent,previous:ProductContent|undefined,productId:string,mediaInput:unknown,expected:number){
 const refs=content.pois.filter(p=>p.library),gallery: PoiGalleryReference[]=[],conditions:string[]=[],guardArgs:any[]=[],statements:D1PreparedStatement[]=[];
 if(mediaInput!==undefined&&!Array.isArray(mediaInput)||Array.isArray(mediaInput)&&mediaInput.length>20)throw new AppError('POI_INVALID');
 if(!refs.length&&(!Array.isArray(mediaInput)||!mediaInput.length))return statements;
 const docs=new Map<string,PoiDocument>();
 for(const p of refs){const r=poiReference(p.library),cacheKey=r.id+':'+r.revision;let doc=docs.get(cacheKey);if(!doc){doc=await version(r.id,r.revision);docs.set(cacheKey,doc);}
  const retained=previous?.pois.some(x=>x.library?.id===r.id&&x.library?.revision===r.revision);
  if(!retained){conditions.push("EXISTS(SELECT 1 FROM poi_library WHERE id=? AND revision=? AND json_extract(document,'$.status')='ACTIVE')");guardArgs.push(r.id,r.revision);}
  if(p.name!==doc.name||p.address!==doc.address||p.latitude!==doc.latitude||p.longitude!==doc.longitude)throw new AppError('POI_SNAPSHOT_CHANGED',409);
  p.localized=structuredClone(doc.translations);
 }
 for(const value of (mediaInput??[]) as any[]){if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['id','revision','assetId'].includes(k)))throw new AppError('POI_INVALID');const r=poiReference({id:value.id,revision:value.revision}),assetId=poiId(value.assetId);if(!refs.some(p=>p.library?.id===r.id&&p.library?.revision===r.revision)||gallery.some(a=>a.id===r.id&&a.revision===r.revision&&a.assetId===assetId))throw new AppError('POI_INVALID');gallery.push({...r,assetId});}
 const existing=(await db().prepare("SELECT id,deleted FROM product_media WHERE product_id=? AND placement='GALLERY'").bind(productId).all<any>()).results;let count=existing.filter(a=>!a.deleted).length;
 for(const r of gallery){const doc=docs.get(r.id+':'+r.revision)!,asset=doc.gallery.find(a=>a.id===r.assetId);if(!asset)throw new AppError('POI_ASSET_CHANGED',409);
  const id='plm-'+(await digest({productId,...r})).slice(0,60),old=existing.find(a=>a.id===id);if(old){if(old.deleted)throw new AppError('POI_ASSET_HIDDEN',409);continue;}
  if(++count>20)throw new AppError('POI_MEDIA_LIMIT',409);
  statements.push(db().prepare("INSERT INTO product_media(id,product_id,object_key,placement,kind,mime,name,alt,sort,deleted,created_at) VALUES(?,?,?,'GALLERY',?,?,?,?,?,0,?)").bind(id,productId,asset.objectKey,asset.kind,asset.mime,asset.name,asset.alt,count-1,Date.now()));
 }
 if(conditions.length||statements.length){conditions.push("COALESCE((SELECT revision FROM commerce_state WHERE id='global'),0)=?");guardArgs.push(expected);const marker=crypto.randomUUID();statements.unshift(db().prepare('INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN '+conditions.join(' AND ')+' THEN 1 ELSE 0 END').bind(marker,...guardArgs));statements.push(db().prepare('DELETE FROM mutation_guards WHERE id=?').bind(marker));}
 return statements;
}
export async function poiLibraryAsset(params:URLSearchParams,g:AuthorizationGuard){await assertPoiAccess(g);if([...params.keys()].some(k=>!['id','revision','assetId'].includes(k)||params.getAll(k).length!==1)||!/^\d+$/.test(params.get('revision')??''))throw new AppError('POI_INVALID');const id=poiId(params.get('id')),revision=poiRevision(Number(params.get('revision'))),assetId=poiId(params.get('assetId')),doc=await version(id,revision),asset=doc.gallery.find(a=>a.id===assetId);if(!asset)throw new AppError('POI_NOT_FOUND',404);await assertPoiAccess(g);return asset;}
