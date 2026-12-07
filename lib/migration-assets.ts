import {env} from 'cloudflare:workers';
import {productMediaObjectInUse} from './poi-library';
import {getChatGPTUser} from '@/app/chatgpt-auth';
import {AppError,clean} from './booking-logic';
import {staffAccess,permits,staffPermissionGuard} from './staff-access';
import {authorizedBatch,type AuthorizationGuard} from './authorization-transaction';
import {revision} from './commerce';
import {MediaFileError,downloadMigrationMedia,readMediaBytes,mediaSha} from './media-file';
import {sourceContentImages,linkSourceContentImages} from './source-content-archive';
import {replaceRichImages} from './rich-text';
import {productContentImages,mapProductContentHtml} from './product-sections';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const db=()=>{if(!env.DB)throw new AppError('데이터베이스 연결이 필요합니다.',503);return env.DB};
const bucket=()=>{if(!env.BUCKET)throw new AppError('미디어 저장소 연결이 필요합니다.',503);return env.BUCKET};
async function batchJob(id:string){const j=await db().prepare('SELECT * FROM migration_jobs WHERE id=?').bind(id).first<any>();if(!j)throw new AppError('이전 배치를 찾을 수 없습니다.',404);if(j.status!=='APPLIED')throw new AppError('초안 등록이 완료된 배치에서 파일을 연결해 주세요.',409);return j;}
async function draftProduct(id:string){const p=await db().prepare('SELECT * FROM products WHERE id=?').bind(id).first<any>();if(!p||JSON.parse(p.document).status!=='DRAFT')throw new AppError('이전 파일은 초안 상품에서만 연결할 수 있습니다.',409);return p;}
const mediaObjectKey=(asset:any,token:string)=>'products/'+asset.product_id+'/migration-'+asset.id+'/'+token;
async function assetRow(id:string,jobId:string){const a=await db().prepare('SELECT * FROM migration_assets WHERE id=? AND batch_id=?').bind(id,jobId).first<any>();if(!a)throw new AppError('이전 파일을 찾을 수 없습니다.',404);return a;}
async function claim(input:any,authorization:AuthorizationGuard){
 const j=await batchJob(clean(input.jobId,80)),a=await assetRow(clean(input.assetId,80),j.id);if(a.status==='READY'){if(input.op==='link'&&input.mediaId!==a.media_id)throw new AppError('이미 연결된 파일과 요청한 파일이 다릅니다.',409);return {j,a,replayed:true};}
 const p=await draftProduct(a.product_id),now=Date.now();if(!Number.isSafeInteger(input.assetRevision)||input.assetRevision!==a.revision||a.linked_revision||a.status==='COPYING'&&a.lease_until>now)throw new AppError('파일 작업 상태가 변경되었거나 다른 작업이 진행 중입니다.',409);
 const token=crypto.randomUUID();const result=await authorizedBatch(db(),[db().prepare("UPDATE migration_assets SET status='COPYING',revision=revision+1,lease_token=?,lease_until=?,error='' WHERE id=? AND revision=? AND (status IN ('PENDING','FAILED') OR (status='COPYING' AND lease_until<=?)) AND linked_revision=0 AND NOT EXISTS(SELECT 1 FROM migration_assets x WHERE x.batch_id=? AND x.id<>? AND x.status='COPYING' AND x.lease_until>?) AND EXISTS(SELECT 1 FROM products WHERE id=? AND revision=? AND json_extract(document,'$.status')='DRAFT') AND EXISTS(SELECT 1 FROM migration_jobs WHERE id=? AND status='APPLIED')").bind(token,now+120000,a.id,a.revision,now,j.id,a.id,now,p.id,p.revision,j.id)],authorization);
 if(!result[0].meta.changes)throw new AppError('파일 작업 상태가 변경되었거나 다른 작업이 진행 중입니다.',409);
 // An expired attempt may have uploaded an unreferenced object. Never remove a referenced file.
 if(a.status==='COPYING'&&a.lease_token){const oldKey=mediaObjectKey(a,a.lease_token);try{if(!await db().prepare('SELECT id FROM product_media WHERE object_key=?').bind(oldKey).first())await bucket().delete(oldKey)}catch{}}
 return {j,a:{...a,status:'COPYING',revision:a.revision+1,lease_token:token},p,replayed:false};
}
async function failed(a:any,message:string){await db().prepare("UPDATE migration_assets SET status='FAILED',revision=revision+1,lease_token='',lease_until=0,error=? WHERE id=? AND status='COPYING' AND lease_token=?").bind(message,a.id,a.lease_token).run();}
async function attach(input:any,actor:string,authorization:AuthorizationGuard){
 if(input.op==='link'&&input.reviewed!==true)throw new AppError('직접 등록한 파일이 원본과 일치하는지 확인해 주세요.');const c=await claim(input,authorization);if(c.replayed)return {jobId:c.j.id,assetId:c.a.id,replayed:true};
 const {a,p}=c;let objectKey='',mediaId='',mime='',sha256='',size=0,uploaded=false;const method=input.op==='copy'?'COPY':'MANUAL';
 try{
  if(method==='COPY'){
   const file=await downloadMigrationMedia(a.source_url,a.kind);mime=file.mime;sha256=file.sha256;size=file.bytes.length;mediaId=crypto.randomUUID();objectKey=mediaObjectKey(a,a.lease_token);
   await bucket().put(objectKey,file.bytes,{httpMetadata:{contentType:mime},customMetadata:{sha256,migrationAsset:a.id}});uploaded=true;
  }else{
   mediaId=clean(input.mediaId,100);const m=await db().prepare('SELECT * FROM product_media WHERE id=? AND product_id=? AND deleted=0').bind(mediaId,a.product_id).first<any>();if(!m||m.kind!==a.kind||a.placement==='GALLERY'&&m.placement!=='GALLERY')throw new AppError('같은 상품에 등록한 동일 종류의 파일을 선택해 주세요.');
   if(a.placement==='GALLERY'&&await db().prepare("SELECT id FROM migration_assets WHERE media_id=? AND id<>? AND placement='GALLERY' AND status='READY'").bind(mediaId,a.id).first())throw new AppError('갤러리 원본마다 별도 등록 파일을 연결해 주세요.');
   const object=await bucket().get(m.object_key);if(!object)throw new AppError('직접 등록한 파일을 저장소에서 찾을 수 없습니다.',409);mime=m.mime;const bytes=await readMediaBytes(object.body,mime,a.kind,String(object.size));sha256=await mediaSha(bytes);size=bytes.length;objectKey=m.object_key;
  }
  const expected=await revision(),marker=crypto.randomUUID(),now=Date.now();
  const condition="EXISTS(SELECT 1 FROM migration_assets a JOIN migration_jobs j ON j.id=a.batch_id JOIN products p ON p.id=a.product_id WHERE a.id=? AND a.status='COPYING' AND a.revision=? AND a.lease_token=? AND a.linked_revision=0 AND j.status='APPLIED' AND p.revision=? AND json_extract(p.document,'$.status')='DRAFT') AND (SELECT revision FROM commerce_state WHERE id='global')=? AND NOT EXISTS(SELECT 1 FROM bookings WHERE product_id=?) AND NOT EXISTS(SELECT 1 FROM quotes WHERE product_id=?)";
  const args:any[]=[a.id,a.revision,a.lease_token,p.revision,expected,p.id,p.id],extra=method==='COPY'?" AND (SELECT COUNT(*) FROM product_media WHERE product_id=? AND deleted=0 AND placement=?)<?":" AND EXISTS(SELECT 1 FROM product_media WHERE id=? AND product_id=? AND deleted=0 AND object_key=?)";
  const extraArgs=method==='COPY'?[p.id,a.placement,a.placement==='RICH_TEXT'?100:20]:[mediaId,p.id,objectKey];
  const statements=[db().prepare('INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN '+condition+extra+' THEN 1 ELSE 0 END').bind(marker,...args,...extraArgs)];
  if(method==='COPY')statements.push(db().prepare('INSERT INTO product_media(id,product_id,object_key,placement,kind,mime,name,alt,sort,deleted,created_at) VALUES(?,?,?,?,?,?,?,?,?,0,?)').bind(mediaId,p.id,objectKey,a.placement,a.kind,mime,a.name,a.alt,a.sort,now));
  if(method==='MANUAL'&&a.placement==='GALLERY')statements.push(db().prepare('UPDATE product_media SET name=?,alt=?,sort=? WHERE id=?').bind(a.name,a.alt,a.sort,mediaId));
  statements.push(db().prepare("UPDATE migration_assets SET status='READY',revision=revision+1,media_id=?,sha256=?,bytes=?,mime=?,method=?,lease_token='',lease_until=0,error='',verified_at=0 WHERE id=? AND lease_token=?").bind(mediaId,sha256,size,mime,method,a.id,a.lease_token),db().prepare("INSERT INTO commerce_audit(id,actor,operation,summary,created_at) VALUES(?,?,'migration-file',?,?)").bind(crypto.randomUUID(),actor,`${a.batch_id} · ${a.id} · ${method} · ${size} bytes`,now),db().prepare("UPDATE commerce_state SET revision=revision+1 WHERE id='global' AND revision=?").bind(expected),db().prepare('DELETE FROM mutation_guards WHERE id=?').bind(marker));
  await authorizedBatch(db(),statements,authorization);return {jobId:a.batch_id,assetId:a.id,mediaId,status:'READY',method,size,sha256};
 }catch(error){
  // A lost database response must not cause deletion of an already attached object.
  if(uploaded){try{const m=await db().prepare('SELECT id FROM product_media WHERE object_key=?').bind(objectKey).first<any>();if(m){const saved=await assetRow(a.id,a.batch_id);if(saved.status==='READY'&&saved.media_id===m.id)return {jobId:a.batch_id,assetId:a.id,replayed:true};}else await bucket().delete(objectKey)}catch{}}
  const message=error instanceof MediaFileError?error.message:error instanceof AppError?error.message:'파일 복사 중 연결을 확인하지 못했습니다. 상태를 새로고침한 뒤 재시도해 주세요.';await failed(a,message).catch(()=>{});throw new AppError(message,error instanceof MediaFileError?error.status:error instanceof AppError?error.status:502);
 }
}
async function finalize(input:any,actor:string,authorization:AuthorizationGuard){
 const j=await batchJob(clean(input.jobId,80)),productId=clean(input.productId,80),assets=(await db().prepare('SELECT a.*,m.object_key,m.deleted FROM migration_assets a LEFT JOIN product_media m ON m.id=a.media_id AND m.product_id=a.product_id WHERE a.batch_id=? AND a.product_id=? ORDER BY a.id').bind(j.id,productId).all<any>()).results;
 if(!assets.length)throw new AppError('연결할 이전 파일이 없습니다.');if(assets.every(a=>a.linked_revision>0))return {jobId:j.id,productId,finalized:true,replayed:true};const p=await draftProduct(productId);
 if(input.reviewed!==true)throw new AppError('원본 파일 목록과 연결된 파일을 검토해 주세요.');
 if(assets.some(a=>a.status!=='READY'||!a.media_id||!a.object_key||a.deleted||a.bytes<=0||!/^[a-f0-9]{64}$/.test(a.sha256)))throw new AppError('모든 원본 파일을 복사하거나 직접 등록해 연결한 뒤 검증해 주세요.',409);
 const now=Date.now(),cutoff=now-600000,unchecked=assets.filter(a=>a.verified_at<cutoff).slice(0,10);
 if(unchecked.length){
  // Bound each request to ten storage checks. Repeated calls finish large products without a huge request.
  for(const a of unchecked){const head=await bucket().head(a.object_key);if(!head||head.size!==a.bytes||head.httpMetadata?.contentType!==a.mime||head.customMetadata?.sha256&&head.customMetadata.sha256!==a.sha256)throw new AppError('저장된 파일의 크기·형식·해시를 확인하지 못했습니다. 미디어를 점검해 주세요.',409);}
  await authorizedBatch(db(),unchecked.map(a=>db().prepare("UPDATE migration_assets SET verified_at=? WHERE id=? AND status='READY' AND revision=? AND media_id=? AND sha256=? AND bytes=?").bind(now,a.id,a.revision,a.media_id,a.sha256,a.bytes)),authorization);
  return {jobId:j.id,productId,finalized:false,pendingVerification:Math.max(0,assets.filter(a=>a.verified_at<cutoff).length-unchecked.length)};
 }
 const document=JSON.parse(p.document),body=assets.filter(a=>a.placement==='RICH_TEXT'),originals=new Set([...productContentImages(document.content),...sourceContentImages(document.source)]);if(body.some(a=>!originals.has(a.source_url)))throw new AppError('본문의 원본 이미지 주소가 변경되었습니다. 원본과 현재 본문을 대조해 주세요.',409);
 if(body.length){const mapping=Object.fromEntries(body.map(a=>[a.source_url,'/api/media/'+a.media_id]));document.content=mapProductContentHtml(document.content,html=>replaceRichImages(html,mapping));if(document.source)document.source=linkSourceContentImages(document.source,mapping);}document.revision=p.revision+1;
 const expected=await revision(),marker=crypto.randomUUID();
 const guard="(SELECT revision FROM commerce_state WHERE id='global')=? AND EXISTS(SELECT 1 FROM products WHERE id=? AND revision=? AND json_extract(document,'$.status')='DRAFT') AND EXISTS(SELECT 1 FROM migration_jobs WHERE id=? AND status='APPLIED') AND NOT EXISTS(SELECT 1 FROM migration_assets a LEFT JOIN product_media m ON m.id=a.media_id AND m.product_id=a.product_id WHERE a.batch_id=? AND a.product_id=? AND (a.status<>'READY' OR a.linked_revision<>0 OR a.verified_at<? OR m.id IS NULL OR m.deleted<>0)) AND NOT EXISTS(SELECT 1 FROM bookings WHERE product_id=?) AND NOT EXISTS(SELECT 1 FROM quotes WHERE product_id=?) AND NOT EXISTS(SELECT 1 FROM json_each(?) v LEFT JOIN migration_assets a ON a.id=json_extract(v.value,'$.id') WHERE a.id IS NULL OR a.revision<>json_extract(v.value,'$.revision') OR a.media_id<>json_extract(v.value,'$.mediaId') OR a.sha256<>json_extract(v.value,'$.sha256'))";
 await authorizedBatch(db(),[
  db().prepare('INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN '+guard+' THEN 1 ELSE 0 END').bind(marker,expected,p.id,p.revision,j.id,j.id,p.id,cutoff,p.id,p.id,JSON.stringify(assets.map(a=>({id:a.id,revision:a.revision,mediaId:a.media_id,sha256:a.sha256})))),
  db().prepare('UPDATE products SET document=?,revision=?,updated_at=? WHERE id=?').bind(JSON.stringify(document),document.revision,now,p.id),
  db().prepare('UPDATE migration_assets SET linked_revision=? WHERE batch_id=? AND product_id=?').bind(document.revision,j.id,p.id),
  db().prepare("UPDATE migration_jobs SET assets_finalized_at=? WHERE id=? AND NOT EXISTS(SELECT 1 FROM migration_assets WHERE batch_id=? AND (status<>'READY' OR linked_revision=0))").bind(now,j.id,j.id),
  db().prepare("INSERT INTO commerce_audit(id,actor,operation,summary,created_at) VALUES(?,?,'migration-files-finalize',?,?)").bind(crypto.randomUUID(),actor,`${j.id} · ${p.id} · ${assets.length} files`,now),
  db().prepare("UPDATE commerce_state SET revision=revision+1 WHERE id='global' AND revision=?").bind(expected),db().prepare('DELETE FROM mutation_guards WHERE id=?').bind(marker)
 ],authorization);return {jobId:j.id,productId:p.id,finalized:true,files:assets.length,bodyImages:body.length};
}
async function resetAsset(input:any,actor:string,authorization:AuthorizationGuard){
 const j=await batchJob(clean(input.jobId,80)),a=await assetRow(clean(input.assetId,80),j.id),p=await draftProduct(a.product_id),reason=clean(input.reason,500);
 if(input.reviewed!==true||reason.length<5||a.linked_revision||a.revision!==input.assetRevision||!['READY','FAILED'].includes(a.status))throw new AppError('본문 연결 전의 파일과 재연결 사유를 확인해 주세요.',409);
 const document=JSON.parse(p.document);if(a.media_id&&productContentImages(document.content).includes('/api/media/'+a.media_id))throw new AppError('현재 본문에서 사용 중인 파일은 먼저 본문에서 교체해 주세요.',409);
 if(a.media_id&&a.method==='COPY'&&await db().prepare("SELECT id FROM migration_assets WHERE media_id=? AND id<>? AND status='READY'").bind(a.media_id,a.id).first())throw new AppError('다른 원본 항목에 연결된 파일입니다. 해당 항목의 연결을 먼저 해제해 주세요.',409);
 const m=a.media_id?await db().prepare('SELECT * FROM product_media WHERE id=? AND product_id=?').bind(a.media_id,p.id).first<any>():null,expected=await revision(),marker=crypto.randomUUID(),now=Date.now();
 const owned=!!m&&a.method==='COPY'&&m.object_key.startsWith('products/'+p.id+'/migration-'+a.id+'/');
 const statements=[db().prepare("INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN (SELECT revision FROM commerce_state WHERE id='global')=? AND EXISTS(SELECT 1 FROM migration_assets WHERE id=? AND revision=? AND linked_revision=0 AND status IN ('READY','FAILED')) AND EXISTS(SELECT 1 FROM products WHERE id=? AND revision=? AND json_extract(document,'$.status')='DRAFT') AND NOT EXISTS(SELECT 1 FROM bookings WHERE product_id=?) AND NOT EXISTS(SELECT 1 FROM quotes WHERE product_id=?) THEN 1 ELSE 0 END").bind(marker,expected,a.id,a.revision,p.id,p.revision,p.id,p.id)];
 if(owned)statements.push(db().prepare('UPDATE product_media SET deleted=1 WHERE id=?').bind(m.id));
 statements.push(db().prepare("UPDATE migration_assets SET status='PENDING',revision=revision+1,media_id='',lease_token='',lease_until=0,error='',sha256='',bytes=0,mime='',method='',verified_at=0 WHERE id=?").bind(a.id),db().prepare("INSERT INTO commerce_audit(id,actor,operation,summary,created_at) VALUES(?,?,'migration-file-reset',?,?)").bind(crypto.randomUUID(),actor,`${j.id} · ${a.id} · ${reason}`,now),db().prepare("UPDATE commerce_state SET revision=revision+1 WHERE id='global' AND revision=?").bind(expected),db().prepare('DELETE FROM mutation_guards WHERE id=?').bind(marker));
 await authorizedBatch(db(),statements,authorization);
 if(owned){try{if(!await productMediaObjectInUse(m.object_key))await bucket().delete(m.object_key)}catch{}}
 return {jobId:j.id,assetId:a.id,status:'PENDING'};
}
export async function migrationAssetsApi(request:Request){
 try{
  const user=await getChatGPTUser();if(!user)throw new AppError('로그인이 필요합니다.',401);const access=await staffAccess(user);if(!permits(access,'migrations.manage')||!permits(access,'media.write'))throw new AppError('CSV 이전 관리와 미디어 편집 권한이 필요합니다.',403);
  if(request.method!=='POST')throw new AppError('지원하지 않는 요청입니다.',405);const url=new URL(request.url);if(request.headers.get('origin')!==url.origin||!request.headers.get('content-type')?.includes('application/json'))throw new AppError('같은 사이트의 JSON 요청이 필요합니다.',403);
  if(Number(request.headers.get('content-length')??0)>10000)throw new AppError('파일 연결 요청이 너무 큽니다.',413);const reader=request.body?.getReader();if(!reader)throw new AppError('파일 연결 요청이 없습니다.');let size=0;const chunks:Uint8Array[]=[];while(true){const r=await reader.read();if(r.done)break;size+=r.value.length;if(size>10000){await reader.cancel();throw new AppError('파일 연결 요청이 너무 큽니다.',413);}chunks.push(r.value)}const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length}const text=new TextDecoder().decode(bytes);let input:any;try{input=JSON.parse(text)}catch{throw new AppError('JSON 요청을 확인해 주세요.');}
  if(!input||typeof input!=='object'||!['copy','link','finalize','reset'].includes(input.op))throw new AppError('파일 이전 작업을 확인해 주세요.');
  const m=staffPermissionGuard(user.userId,'migrations.manage',access),w=staffPermissionGuard(user.userId,'media.write',access),authorization={sql:`(${m.sql}) AND (${w.sql})`,args:[...m.args,...w.args]};
  return Response.json({...await(input.op==='finalize'?finalize(input,user.email,authorization):input.op==='reset'?resetAsset(input,user.email,authorization):attach(input,user.email,authorization)),commerceRevision:await revision()},{headers});
 }catch(error){
  // Drain bounded rejected JSON so a following request can reuse the connection safely.
  if(request.body&&!request.bodyUsed){try{const reader=request.body.getReader();let discarded=0;while(discarded<10000){const r=await reader.read();if(r.done)break;discarded+=r.value.length}await reader.cancel()}catch{}}
  const e=error instanceof AppError?error:new AppError('파일 이전 상태가 변경되었습니다. 새로고침한 뒤 확인해 주세요.',409);return Response.json({error:e.message},{status:e.status,headers});
 }
}
