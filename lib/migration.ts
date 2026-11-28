import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '@/app/chatgpt-auth';
import {staffAccess,permits,staffPermissionGuard} from './staff-access';
import {AppError,digest,clean} from './booking-logic';
import {revision} from './commerce';
import {buildMigrationPlan,type MigrationPlan} from './migration-plan';
import {migrationFields,requiredMigrationFields,encodeCsv,type MigrationEntity} from './migration-csv';

const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const db=()=>{if(!env.DB)throw new AppError('데이터베이스 연결을 확인해 주세요.',503);return env.DB};
const bucket=()=>{if(!env.BUCKET)throw new AppError('원본 보존 저장소를 확인해 주세요.',503);return env.BUCKET};
function serializeJob(j:any){return {id:j.id,status:j.status,fingerprint:j.fingerprint,sourceBytes:j.source_bytes,summary:JSON.parse(j.summary),report:JSON.parse(j.report),createdAt:j.created_at,createdBy:j.actor,expectedRevision:j.expected_revision,appliedRevision:j.applied_revision,appliedAt:j.applied_at,rolledBackAt:j.rolled_back_at,assetsFinalizedAt:j.assets_finalized_at??0};}
async function job(id:string){const j=await db().prepare('SELECT * FROM migration_jobs WHERE id=?').bind(id).first<any>();if(!j)throw new AppError('이전 배치를 찾을 수 없습니다.',404);return j;}
async function loadPlan(j:any):Promise<MigrationPlan>{const obj=await bucket().get(j.plan_key);if(!obj)throw new AppError('보존된 이전 계획을 찾을 수 없습니다.',409);const text=await obj.text();if(await digest(text)!==j.plan_hash)throw new AppError('이전 계획 검증에 실패했습니다.',409);return JSON.parse(text);}
async function stage(input:any,actor:string){
 const files=input.files,source=JSON.stringify({formatVersion:1,source:'BOOKINGMETA',files}),bytes=new TextEncoder().encode(source).byteLength;
 if(bytes>5*1024*1024)throw new AppError('한 배치 원본은 최대 5MB입니다.',413);
 const rev=await revision(),fingerprint=await digest({source,commerceRevision:rev}),old=await db().prepare('SELECT * FROM migration_jobs WHERE fingerprint=?').bind(fingerprint).first<any>();if(old)return {job:serializeJob(old),replayed:true};
 const plan=await buildMigrationPlan(files),ids=JSON.stringify(plan.products.map(p=>p.id)),conflicts=await db().prepare('SELECT id FROM products WHERE id IN (SELECT value FROM json_each(?))').bind(ids).all<any>();
 for(const p of conflicts.results)plan.errors.push({file:'products',record:0,message:'이미 존재하는 이전 상품입니다. 기존 상품은 덮어쓰지 않습니다: '+p.id});
 const keys=JSON.stringify(plan.references.map(r=>r.entity+':'+r.externalKey)),refs=await db().prepare("SELECT entity,external_key FROM migration_references WHERE source='BOOKINGMETA' AND entity||':'||external_key IN(SELECT value FROM json_each(?)) LIMIT 20").bind(keys).all<any>();
 for(const r of refs.results)plan.errors.push({file:r.entity,record:0,message:'이미 이전된 원본 ID입니다: '+r.external_key});
 if(await revision()!==rev)throw new AppError('검증 중 운영 데이터가 변경되었습니다. 다시 검증해 주세요.',409);
 const id=crypto.randomUUID(),prefix='migrations/'+id+'/',sourceKey=prefix+'source.json',planKey=prefix+'plan.json',planText=JSON.stringify(plan),planHash=await digest(planText),now=Date.now(),status=plan.errors.length?'INVALID':'STAGED';
 await bucket().put(sourceKey,source,{httpMetadata:{contentType:'application/json'}});await bucket().put(planKey,planText,{httpMetadata:{contentType:'application/json'}});
 const report={errors:plan.errors,warnings:plan.warnings},summary={...plan.counts,sourceRows:plan.sourceRows,products:plan.products.map(p=>({id:p.id,externalId:p.source.externalId,title:p.title,currency:p.currency,price:p.price,status:'DRAFT',packages:p.sellingModel?.packages.length??0,options:p.sellingModel?.packages.reduce((n,x)=>n+x.options.length,0)??0}))};
 await db().prepare('INSERT INTO migration_jobs(id,fingerprint,status,source_key,plan_key,plan_hash,source_bytes,summary,report,actor,created_at,expected_revision,applied_revision,applied_at,rolled_back_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,0,0,0) ON CONFLICT(fingerprint) DO NOTHING').bind(id,fingerprint,status,sourceKey,planKey,planHash,bytes,JSON.stringify(summary),JSON.stringify(report),actor,now,rev).run();
 const saved=await db().prepare('SELECT * FROM migration_jobs WHERE fingerprint=?').bind(fingerprint).first<any>();return {job:serializeJob(saved),replayed:saved.id!==id};
}
async function apply(input:any,actor:string,authorization:{sql:string;args:any[]}){
 const j=await job(clean(input.jobId,80));if(j.status==='APPLIED')return {job:serializeJob(j),replayed:true};
 if(j.status!=='STAGED'||input.reviewed!==true||input.fingerprint!==j.fingerprint)throw new AppError('검증된 배치와 경고를 검토한 뒤 초안 등록해 주세요.',409);
 const plan=await loadPlan(j);if(plan.errors.length)throw new AppError('오류가 있는 배치는 등록할 수 없습니다.',409);
 const expected=await revision();if(input.revision!==expected||expected!==j.expected_revision)throw new AppError('검증 후 운영 데이터가 변경되었습니다. 원본 CSV를 다시 사전 검증해 주세요.',409);
 await db().prepare("INSERT INTO commerce_state(id,revision) VALUES('global',0) ON CONFLICT DO NOTHING").run();
 const now=Date.now(),products=JSON.stringify(plan.products.map(p=>({id:p.id,document:{...p,sellingModel:undefined},revision:1}))),ids=JSON.stringify(plan.products.map(p=>p.id));
 const guard="(SELECT revision FROM commerce_state WHERE id='global')=? AND EXISTS(SELECT 1 FROM migration_jobs WHERE id=? AND status='STAGED') AND NOT EXISTS(SELECT 1 FROM products WHERE id IN(SELECT value FROM json_each(?))) AND "+authorization.sql;
 const args=()=>[expected,j.id,ids,...authorization.args];
 const statements:D1PreparedStatement[]=[db().prepare("UPDATE migration_jobs SET status='APPLYING',applied_at=? WHERE id=? AND "+guard).bind(now,j.id,...args())];
 // Claim and every write share the same D1 transaction; a failed claim changes nothing.
 const afterGuard="(SELECT revision FROM commerce_state WHERE id='global')=? AND EXISTS(SELECT 1 FROM migration_jobs WHERE id=? AND status='APPLYING' AND applied_at=?)";
 const add=(sql:string,values:any[])=>statements.push(db().prepare(sql+' WHERE '+afterGuard).bind(...values,expected,j.id,now));
 add("INSERT INTO products(id,document,revision,updated_at) SELECT json_extract(value,'$.id'),json_extract(value,'$.document'),1,? FROM json_each(?)",[now,products]);
 add("INSERT INTO selling_models(product_id,document,revision,updated_at) SELECT json_extract(value,'$.productId'),json_extract(value,'$.document'),1,? FROM json_each(?)",[now,JSON.stringify(plan.models)]);
 add("INSERT INTO product_calendar(product_id,date,price,capacity,blackout,note,revision) SELECT json_extract(value,'$.productId'),json_extract(value,'$.date'),json_extract(value,'$.price'),json_extract(value,'$.capacity'),json_extract(value,'$.blackout'),json_extract(value,'$.note'),? FROM json_each(?)",[expected+1,JSON.stringify(plan.productDays)]);
 add("INSERT INTO pool_calendar(product_id,pool_id,date,capacity,blackout,note,revision) SELECT json_extract(value,'$.productId'),json_extract(value,'$.poolId'),json_extract(value,'$.date'),json_extract(value,'$.capacity'),json_extract(value,'$.blackout'),json_extract(value,'$.note'),? FROM json_each(?)",[expected+1,JSON.stringify(plan.poolDays)]);
 add("INSERT INTO option_calendar(product_id,option_id,date,slot_id,adult_price,child_price,infant_price,unit_price,quota,blackout,note,revision) SELECT json_extract(value,'$.productId'),json_extract(value,'$.optionId'),json_extract(value,'$.date'),json_extract(value,'$.slotId'),json_extract(value,'$.adultPrice'),json_extract(value,'$.childPrice'),json_extract(value,'$.infantPrice'),json_extract(value,'$.unitPrice'),json_extract(value,'$.quota'),json_extract(value,'$.blackout'),json_extract(value,'$.note'),? FROM json_each(?)",[expected+1,JSON.stringify(plan.optionDays)]);
 add("INSERT INTO migration_references(source,entity,external_key,target_id,batch_id) SELECT 'BOOKINGMETA',json_extract(value,'$.entity'),json_extract(value,'$.externalKey'),json_extract(value,'$.targetId'),? FROM json_each(?)",[j.id,JSON.stringify(plan.references)]);
 add("INSERT INTO migration_assets(id,product_id,batch_id,source_url,placement,kind,name,alt,sort,status,media_id,created_at) SELECT json_extract(value,'$.id'),json_extract(value,'$.productId'),?,json_extract(value,'$.sourceUrl'),COALESCE(json_extract(value,'$.placement'),'GALLERY'),json_extract(value,'$.kind'),json_extract(value,'$.name'),json_extract(value,'$.alt'),json_extract(value,'$.sort'),'PENDING','',? FROM json_each(?)",[j.id,now,JSON.stringify(plan.assets)]);
 add("INSERT INTO product_translations(product_id,locale,source_hash,fields,status,revision,created_at,updated_at,updated_by,model) SELECT json_extract(value,'$.productId'),json_extract(value,'$.locale'),json_extract(value,'$.sourceHash'),json_extract(value,'$.fields'),'DRAFT',1,?,?,?,'MIGRATION' FROM json_each(?)",[now,now,actor,JSON.stringify(plan.translations)]);
 add("INSERT INTO commerce_audit(id,actor,operation,summary,created_at) SELECT ?,?,'migration-apply',?,?",[crypto.randomUUID(),actor,`${j.id} · ${plan.products.length}개 상품 초안 이전`,now]);
 statements.push(db().prepare('UPDATE commerce_state SET revision=revision+1 WHERE id=\'global\' AND '+afterGuard).bind(expected,j.id,now));
 statements.push(db().prepare("UPDATE migration_jobs SET status='APPLIED',applied_revision=? WHERE id=? AND status='APPLYING' AND applied_at=? AND (SELECT revision FROM commerce_state WHERE id='global')=?").bind(expected+1,j.id,now,expected+1));
 const result=await db().batch(statements);if(result.at(-1)?.meta.changes!==1)throw new AppError('다른 변경이 먼저 반영되었습니다. 새로고침 후 검토해 주세요.',409);return {job:serializeJob(await job(j.id))};
}
async function rollback(input:any,actor:string,authorization:{sql:string;args:any[]}){
 const j=await job(clean(input.jobId,80));if(j.status==='ROLLED_BACK')return {job:serializeJob(j),replayed:true};
 const reason=clean(input.reason,500);if(j.status!=='APPLIED'||reason.length<5)throw new AppError('등록된 배치와 되돌리기 사유를 확인해 주세요.');
 const plan=await loadPlan(j),ids=JSON.stringify(plan.products.map(p=>p.id)),expected=j.applied_revision,now=Date.now();
 const guard="(SELECT revision FROM commerce_state WHERE id='global')=? AND EXISTS(SELECT 1 FROM migration_jobs WHERE id=? AND status='APPLIED') AND NOT EXISTS(SELECT 1 FROM bookings WHERE product_id IN(SELECT value FROM json_each(?))) AND NOT EXISTS(SELECT 1 FROM quotes WHERE product_id IN(SELECT value FROM json_each(?))) AND NOT EXISTS(SELECT 1 FROM product_translations WHERE product_id IN(SELECT value FROM json_each(?)) AND revision<>1) AND "+authorization.sql;
 const args=()=>[expected,j.id,ids,ids,ids,...authorization.args];
 const statements=['product_calendar','pool_calendar','option_calendar','selling_models','product_translations'].map(table=>db().prepare(`DELETE FROM ${table} WHERE product_id IN(SELECT value FROM json_each(?)) AND ${guard}`).bind(ids,...args()));
 statements.push(db().prepare(`DELETE FROM products WHERE id IN(SELECT value FROM json_each(?)) AND ${guard}`).bind(ids,...args()),db().prepare(`DELETE FROM migration_references WHERE batch_id=? AND ${guard}`).bind(j.id,...args()),db().prepare(`DELETE FROM migration_assets WHERE batch_id=? AND ${guard}`).bind(j.id,...args()),db().prepare(`INSERT INTO commerce_audit(id,actor,operation,summary,created_at) SELECT ?,?,'migration-rollback',?,? WHERE ${guard}`).bind(crypto.randomUUID(),actor,j.id+' · '+reason,now,...args()),db().prepare(`UPDATE migration_jobs SET status='ROLLED_BACK',rolled_back_at=? WHERE id=? AND ${guard}`).bind(now,j.id,...args()),db().prepare("UPDATE commerce_state SET revision=revision+1 WHERE id='global' AND revision=? AND EXISTS(SELECT 1 FROM migration_jobs WHERE id=? AND status='ROLLED_BACK' AND rolled_back_at=?)").bind(expected,j.id,now));
 const result=await db().batch(statements);if(result.at(-1)?.meta.changes!==1)throw new AppError('이전 후 상품·재고가 변경됐거나 예약/견적/번역 작업이 있어 일괄 되돌릴 수 없습니다. 현재 데이터는 유지됩니다.',409);return {job:serializeJob(await job(j.id))};
}
export async function migrationApi(request:Request){
 try{
  const user=await getChatGPTUser();if(!user)throw new AppError('로그인이 필요합니다.',401);const access=await staffAccess(user);if(!permits(access,'migrations.manage'))throw new AppError('CSV 이전 관리 권한이 필요합니다.',403);
  const url=new URL(request.url);
  if(request.method==='GET'){
   const entity=url.searchParams.get('template') as MigrationEntity;if(entity){if(!Object.hasOwn(migrationFields,entity))throw new AppError('CSV 유형을 확인해 주세요.');return new Response(encodeCsv([[...migrationFields[entity]]]),{headers:{...headers,'Content-Type':'text/csv; charset=utf-8','Content-Disposition':`attachment; filename="${entity}.csv"`}});}
   const id=clean(url.searchParams.get('jobId'),80);if(id){const j=await job(id);if(url.searchParams.get('download')==='source'){const obj=await bucket().get(j.source_key);if(!obj)throw new AppError('원본을 찾을 수 없습니다.',404);return new Response(obj.body,{headers:{...headers,'Content-Type':'application/json','Content-Disposition':`attachment; filename="migration-${j.id}-source.json"`}});}return Response.json({job:serializeJob(j),revision:await revision(),assets:(await db().prepare('SELECT id,product_id,source_url,placement,kind,name,alt,sort,status,media_id,revision,lease_until,error,sha256,bytes,mime,method,verified_at,linked_revision FROM migration_assets WHERE batch_id=? ORDER BY sort LIMIT 4000').bind(id).all()).results,assetProducts:(await db().prepare("SELECT id,revision,json_extract(document,'$.title') AS title,json_extract(document,'$.status') AS status FROM products WHERE id IN(SELECT product_id FROM migration_assets WHERE batch_id=?)").bind(id).all()).results,availableMedia:(await db().prepare("SELECT id,product_id,placement,kind,name,alt,sort FROM product_media WHERE deleted=0 AND product_id IN(SELECT product_id FROM migration_assets WHERE batch_id=?) ORDER BY sort,created_at LIMIT 10000").bind(id).all()).results},{headers});}
   return Response.json({jobs:(await db().prepare('SELECT * FROM migration_jobs ORDER BY created_at DESC LIMIT 100').all<any>()).results.map(serializeJob),revision:await revision(),fields:migrationFields,required:requiredMigrationFields},{headers});
  }
  if(request.method!=='POST')throw new AppError('지원하지 않는 요청입니다.',405);
  if(request.headers.get('origin')!==url.origin||!request.headers.get('content-type')?.includes('application/json'))throw new AppError('같은 사이트의 JSON 요청이 필요합니다.',403);
  if(Number(request.headers.get('content-length')??0)>6*1024*1024)throw new AppError('CSV 요청이 너무 큽니다.',413);
  const reader=request.body?.getReader();if(!reader)throw new AppError('이전 요청이 없습니다.');let bytes=0;const chunks:Uint8Array[]=[];while(true){const r=await reader.read();if(r.done)break;bytes+=r.value.length;if(bytes>6*1024*1024){await reader.cancel();throw new AppError('CSV 요청은 최대 6MB입니다.',413);}chunks.push(r.value);}const body=new Uint8Array(bytes);let offset=0;for(const c of chunks){body.set(c,offset);offset+=c.length;}let input:any;try{input=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(body));}catch{throw new AppError('JSON/UTF-8 요청을 확인해 주세요.');}
  const authorization=staffPermissionGuard(user.userId,'migrations.manage',access),result=input.op==='stage'?await stage(input,user.email):input.op==='apply'?await apply(input,user.email,authorization):input.op==='rollback'?await rollback(input,user.email,authorization):null;if(!result)throw new AppError('이전 작업을 확인해 주세요.');return Response.json({...result,revision:await revision()},{headers});
 }catch(e){const error=e instanceof AppError?e:new AppError('CSV 이전 처리에 실패했습니다. 현재 배치 상태를 다시 확인해 주세요.',500);return Response.json({error:error.code},{status:error.status,headers});}
}
