import {env} from 'cloudflare:workers';
import {AppError} from './booking-logic';
import {authorizedBatch,type AuthorizationGuard} from './authorization-transaction';
import {decodeSourceFileBundle} from './migration-file-bundle';
import {mediaSha} from './media-file';
// One bounded group commits together. Stable object keys make uncertain R2/DB
// responses replayable; cleanup must never delete possibly referenced objects.
export async function storeSourceFileGroup(text:string,input:any,actor:string,authorization:AuthorizationGuard){
 if(!env.DB||!env.BUCKET)throw new AppError('SOURCE_BUNDLE_CONFLICT',503);const db=env.DB,bucket=env.BUCKET,ids=JSON.stringify(input.files.map((f:any)=>f?.assetId)),jobId=input.jobId;
 const read=await db.batch<any>([
  db.prepare('SELECT id,status FROM migration_jobs WHERE id=?').bind(jobId),
  db.prepare("SELECT a.*,p.revision AS product_revision,json_extract(p.document,'$.status') AS product_status,m.object_key,m.deleted FROM migration_assets a JOIN products p ON p.id=a.product_id LEFT JOIN product_media m ON m.id=a.media_id AND m.product_id=a.product_id WHERE a.batch_id=? AND a.id IN(SELECT value FROM json_each(?))").bind(jobId,ids),
  db.prepare("SELECT m.*,(SELECT COUNT(*) FROM migration_assets other WHERE other.media_id=m.id AND other.placement='GALLERY' AND other.status='READY') AS gallery_links FROM product_media m WHERE m.deleted=0 AND m.product_id IN(SELECT product_id FROM migration_assets WHERE batch_id=? AND id IN(SELECT value FROM json_each(?)))").bind(jobId,ids),
  db.prepare("SELECT COALESCE((SELECT revision FROM commerce_state WHERE id='global'),0) AS revision")
 ]);if(read[0].results[0]?.status!=='APPLIED')throw new AppError('SOURCE_BUNDLE_SCOPE',409);
 const assets=read[1].results,media=read[2].results,revision=read[3].results[0].revision,files=await decodeSourceFileBundle(text,jobId,assets),pending:any[]=[];let skipped=0;
 const verify=async(key:string,f:any)=>{const h=await bucket.head(key);if(!h||h.size!==f.bytes.length||h.httpMetadata?.contentType!==f.mime||h.customMetadata?.sha256!==f.sha256)throw new AppError('SOURCE_BUNDLE_HASH',409)};
 for(const f of files){const a=assets.find(a=>a.id===f.assetId);if(a.product_status!=='DRAFT')throw new AppError('SOURCE_BUNDLE_SCOPE',409);
  if(a.status==='READY'){if(a.sha256!==f.sha256||a.bytes!==f.bytes.length||a.mime!==f.mime||a.deleted||!a.object_key)throw new AppError('SOURCE_BUNDLE_CONFLICT',409);await verify(a.object_key,f);skipped++;continue;}
  if(a.linked_revision||a.status==='COPYING'&&a.lease_until>Date.now())throw new AppError('SOURCE_BUNDLE_BUSY',409);
  const ext=({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif'} as Record<string,string>)[f.mime],name='migration-'+a.id+'.'+ext,candidates=media.filter(m=>m.product_id===a.product_id&&m.placement===a.placement&&m.kind==='image'&&m.name===name);let existing:any=null;
  for(const m of candidates){const o=await bucket.get(m.object_key);if(o&&m.mime===f.mime){const bytes=new Uint8Array(await o.arrayBuffer());if(bytes.length===f.bytes.length&&await mediaSha(bytes)===f.sha256){existing=m;break;}}}if(candidates.length&&!existing)throw new AppError('SOURCE_BUNDLE_CONFLICT',409);if(existing&&a.placement==='GALLERY'&&existing.gallery_links)throw new AppError('SOURCE_BUNDLE_CONFLICT',409);
  pending.push({a,f,existing,id:existing?.id??crypto.randomUUID(),key:existing?.object_key??'products/'+a.product_id+'/migration-bundle/'+a.id+'/'+f.sha256});
 }
 if(!pending.length)return{done:0,skipped,total:files.length,stopped:false};
 for(const {a}of pending){const n=media.filter(m=>m.product_id===a.product_id&&m.placement===a.placement).length,added=pending.filter(p=>!p.existing&&p.a.product_id===a.product_id&&p.a.placement===a.placement).length;if(n+added>(a.placement==='GALLERY'?20:100))throw new AppError('SOURCE_BUNDLE_LIMIT',413);}
 // All scope, byte and quota checks precede writes. R2 puts do not change the
 // catalog. A failed group remains retryable and never deletes prior objects.
 for(const p of pending){if(!p.existing)await bucket.put(p.key,p.f.bytes,{httpMetadata:{contentType:p.f.mime},customMetadata:{sha256:p.f.sha256,migrationAsset:p.a.id}});await verify(p.key,p.f);}
 const marker=crypto.randomUUID(),now=Date.now(),expected=JSON.stringify(pending.map(p=>({id:p.a.id,assetRevision:p.a.revision,productId:p.a.product_id,productRevision:p.a.product_revision,placement:p.a.placement,existingId:p.existing?.id??'',objectKey:p.key}))),statements=[];
 const guard="(SELECT revision FROM commerce_state WHERE id='global')=? AND EXISTS(SELECT 1 FROM migration_jobs WHERE id=? AND status='APPLIED') AND NOT EXISTS(SELECT 1 FROM migration_assets WHERE batch_id=? AND status='COPYING' AND lease_until>?) AND NOT EXISTS(SELECT 1 FROM json_each(?) j LEFT JOIN migration_assets a ON a.id=json_extract(j.value,'$.id') LEFT JOIN products p ON p.id=json_extract(j.value,'$.productId') WHERE a.id IS NULL OR a.batch_id<>? OR a.product_id<>json_extract(j.value,'$.productId') OR a.placement<>json_extract(j.value,'$.placement') OR a.kind<>'image' OR a.revision<>json_extract(j.value,'$.assetRevision') OR a.linked_revision<>0 OR a.status='READY' OR p.id IS NULL OR p.revision<>json_extract(j.value,'$.productRevision') OR json_extract(p.document,'$.status')<>'DRAFT' OR EXISTS(SELECT 1 FROM bookings WHERE product_id=p.id) OR EXISTS(SELECT 1 FROM quotes WHERE product_id=p.id) OR (json_extract(j.value,'$.existingId')<>'' AND NOT EXISTS(SELECT 1 FROM product_media m WHERE m.id=json_extract(j.value,'$.existingId') AND m.product_id=p.id AND m.deleted=0 AND m.object_key=json_extract(j.value,'$.objectKey'))))";
 statements.push(db.prepare('INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN '+guard+' THEN 1 ELSE 0 END').bind(marker,revision,jobId,jobId,now,expected,jobId));
 for(const p of pending){const {a,f}=p;if(p.existing)statements.push(db.prepare('UPDATE product_media SET name=?,alt=?,sort=? WHERE id=?').bind(a.name,a.alt,a.sort,p.id));else statements.push(db.prepare("INSERT INTO product_media(id,product_id,object_key,placement,kind,mime,name,alt,sort,deleted,created_at) VALUES(?,?,?,?,'image',?,?,?,?,0,?)").bind(p.id,a.product_id,p.key,a.placement,f.mime,a.name,a.alt,a.sort,now));
  statements.push(db.prepare("UPDATE migration_assets SET status='READY',revision=revision+1,media_id=?,sha256=?,bytes=?,mime=?,method='MANUAL',lease_token='',lease_until=0,error='',verified_at=0 WHERE id=?").bind(p.id,f.sha256,f.bytes.length,f.mime,a.id),db.prepare("INSERT INTO commerce_audit(id,actor,operation,summary,created_at) VALUES(?,?,'migration-file',?,?)").bind(crypto.randomUUID(),actor,jobId+' · '+a.id+' · BROWSER_ORIGINAL · '+f.bytes.length+' bytes',now));
 }
 statements.push(db.prepare("UPDATE commerce_state SET revision=revision+1 WHERE id='global' AND revision=?").bind(revision),db.prepare('DELETE FROM mutation_guards WHERE id=?').bind(marker));
 try{await authorizedBatch(db,statements,authorization)}catch(error){throw new AppError('SOURCE_BUNDLE_CONFLICT',409)}
 return{done:pending.length,skipped,total:files.length,stopped:false};
}
