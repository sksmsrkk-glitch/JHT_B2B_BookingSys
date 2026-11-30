import {env} from 'cloudflare:workers';
import {AppError,digest} from './booking-logic';
import {findProduct} from './commerce';
import {catalog as demoCatalog} from './catalog';
import {authorizedBatch,type AuthorizationGuard} from './authorization-transaction';
import type {PortalUser} from './partners';

const db=()=>{if(!env.DB)throw new AppError('데이터베이스 연결이 필요합니다.',503);return env.DB};
const roots=()=>String(env.ADMIN_USER_IDS??'').split(',').map(s=>s.trim()).filter(Boolean);
const eligible="sa.status='ACTIVE' AND sr.status='ACTIVE' AND sa.user_id IS NOT NULL AND EXISTS(SELECT 1 FROM json_each(sr.permissions) p WHERE p.value='catalog.write')";
const text=(v:unknown,max:number,label:string,empty=false)=>{if(typeof v!=='string'||v.length>max||/[\u0000-\u001f\u007f]/.test(v)||!empty&&!v.trim())throw new AppError(label+' 형식·길이를 확인해 주세요.');return v.trim().normalize('NFC')};
const revision=(v:unknown)=>{if(!Number.isSafeInteger(v)||Number(v)<0)throw new AppError('상품 담당자 수정 버전을 확인해 주세요.');return Number(v)};
const productId=(v:unknown)=>{const id=text(v,80,'상품 ID');if(!/^[a-zA-Z0-9_-]+$/.test(id))throw new AppError('상품 ID 형식을 확인해 주세요.');return id};
export type ProductOperator={productId:string;userId:string;name:string;revision:number;active:boolean;updatedAt:number|null;updatedBy:string|null};
export async function assertOperatorAccess(guard:AuthorizationGuard){if(!(await db().prepare('SELECT 1 AS allowed WHERE '+guard.sql).bind(...guard.args).first()))throw new AppError('직원 권한이 변경되었습니다. 화면을 다시 열어 주세요.',403)}
export async function productOperatorChoices(user:PortalUser){
 const rows=(await db().prepare('SELECT sa.user_id AS userId,sa.name FROM staff_accounts sa JOIN staff_roles sr ON sr.id=sa.role_id WHERE '+eligible+' ORDER BY sa.name,sa.user_id LIMIT 2001').all<{userId:string;name:string}>()).results;
 if(rows.length>2000)throw new AppError('상품 담당자 선택 범위를 확인해 주세요.',413);
 const owners=roots().map((userId,i)=>({userId,name:userId===user.userId?user.displayName||'사이트 소유자':'사이트 소유자 '+(i+1)}));
 return [...owners,...rows.filter(row=>!owners.some(r=>r.userId===row.userId))];
}
export async function productOperatorRecord(id:string):Promise<ProductOperator>{
 const row=await db().prepare("SELECT o.*,CASE WHEN EXISTS(SELECT 1 FROM json_each(?) r WHERE r.value=o.user_id) OR EXISTS(SELECT 1 FROM staff_accounts sa JOIN staff_roles sr ON sr.id=sa.role_id WHERE sa.user_id=o.user_id AND "+eligible+") THEN 1 ELSE 0 END AS active FROM product_operators o WHERE product_id=?").bind(JSON.stringify(roots()),id).first<any>();
 return row?{productId:id,userId:row.user_id,name:row.name,revision:row.revision,active:!!row.active,updatedAt:row.updated_at,updatedBy:row.updated_by}:{productId:id,userId:'',name:'',revision:0,active:false,updatedAt:null,updatedBy:null};
}
export async function productOperatorOverview(params:URLSearchParams,user:PortalUser,authorization:AuthorizationGuard){
 await assertOperatorAccess(authorization);const id=productId(params.get('productId'));await findProduct(id,true);
 const cursor=params.get('beforeRevision'),before=cursor===null?null:revision(Number(cursor));
 if(cursor!==null&&(!/^[1-9]\d*$/.test(cursor)||!before))throw new AppError('상품 담당자 이력 위치를 확인해 주세요.');
 const requestKey=params.has('requestKey')?text(params.get('requestKey'),160,'요청 키'):'';
 const [record,operators,events,operation]=await Promise.all([productOperatorRecord(id),productOperatorChoices(user),
  db().prepare('SELECT id,revision,actor,reason,before_json,after_json,created_at FROM product_operator_events WHERE product_id=?'+(before===null?'':' AND revision<?')+' ORDER BY revision DESC LIMIT 26').bind(id,...(before===null?[]:[before])).all<any>(),
  requestKey?db().prepare('SELECT after_json FROM product_operator_events WHERE actor=? AND request_key=? AND product_id=?').bind(user.userId,requestKey,id).first<any>():Promise.resolve(null)]);
 await assertOperatorAccess(authorization);return {viewerSubject:user.userId,record,operators,history:events.results.slice(0,25).map(e=>({id:e.id,revision:e.revision,actor:e.actor,reason:e.reason,before:JSON.parse(e.before_json),after:JSON.parse(e.after_json),createdAt:e.created_at})),nextBeforeRevision:events.results.length>25?events.results[24].revision:null,...(requestKey?{operation:operation?{state:'COMMITTED',committed:JSON.parse(operation.after_json)}:{state:'NOT_FOUND'}}:{})};
}
export async function saveProductOperator(input:any,user:PortalUser,authorization:AuthorizationGuard){
 if(input.op!=='save')throw new AppError('상품 담당자 작업을 확인해 주세요.');
 const id=productId(input.productId),expected=revision(input.revision),target=text(input.userId,160,'상품 담당자',true),key=text(input.requestKey,160,'요청 키'),reason=text(input.reason,500,'변경 사유');
 if(/\s/.test(target)||/\s/.test(key))throw new AppError('상품 담당자·요청 키를 확인해 주세요.');
 await assertOperatorAccess(authorization);
 const fp=await digest({productId:id,revision:expected,userId:target,reason});
 const replay=async()=>{const prior=await db().prepare('SELECT fingerprint,after_json FROM product_operator_events WHERE actor=? AND request_key=?').bind(user.userId,key).first<any>();if(!prior)return null;if(prior.fingerprint!==fp)throw new AppError('같은 요청 키의 상품 담당자 변경 내용이 다릅니다.',409);const record=await productOperatorRecord(id);await assertOperatorAccess(authorization);return {viewerSubject:user.userId,replayed:true,committed:JSON.parse(prior.after_json),record};};
 const prior=await replay();if(prior)return prior;
 const product=await findProduct(id,true),before=await productOperatorRecord(id);if(before.revision!==expected){const completed=await replay();if(completed)return completed;throw new AppError('상품 담당자가 변경되었습니다. 새로고침 후 다시 검토해 주세요.',409);}
 let name='',targetGuard='1=1',targetArgs:any[]=[];
 if(target){const owner=roots().indexOf(target);if(owner>=0)name=target===user.userId?user.displayName||'사이트 소유자':'사이트 소유자 '+(owner+1);else{
  const staff=await db().prepare('SELECT sa.id,sa.name,sa.revision,sr.id AS role_id,sr.revision AS role_revision FROM staff_accounts sa JOIN staff_roles sr ON sr.id=sa.role_id WHERE sa.user_id=? AND '+eligible).bind(target).first<any>();
  if(!staff)throw new AppError('상품 편집 권한이 있는 활성 직원을 선택해 주세요.',409);name=staff.name;
  targetGuard='EXISTS(SELECT 1 FROM staff_accounts sa JOIN staff_roles sr ON sr.id=sa.role_id WHERE sa.id=? AND sa.user_id=? AND sa.revision=? AND sr.id=? AND sr.revision=? AND '+eligible+')';targetArgs=[staff.id,target,staff.revision,staff.role_id,staff.role_revision];
 }}
 const now=Date.now(),after={productId:id,userId:target,name,revision:expected+1,updatedAt:now,updatedBy:user.userId},marker=crypto.randomUUID();
 const stored=await db().prepare('SELECT revision FROM products WHERE id=?').bind(id).first<{revision:number}>();
 if(!stored&&!demoCatalog.some(p=>p.id===id)||stored&&stored.revision!==product.revision)throw new AppError('상품이 변경되었습니다. 다시 조회해 주세요.',409);
 const productGuard=stored?'EXISTS(SELECT 1 FROM products WHERE id=? AND revision=?)':'NOT EXISTS(SELECT 1 FROM products WHERE id=?)',productArgs=stored?[id,stored.revision]:[id];
 const condition='COALESCE((SELECT revision FROM product_operators WHERE product_id=?),0)=? AND '+productGuard+' AND '+targetGuard;
 try{await authorizedBatch(db(),[
  db().prepare('INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN '+condition+' THEN 1 ELSE 0 END').bind(marker,id,expected,...productArgs,...targetArgs),
  db().prepare('INSERT INTO product_operators(product_id,user_id,name,revision,updated_by,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(product_id) DO UPDATE SET user_id=excluded.user_id,name=excluded.name,revision=excluded.revision,updated_by=excluded.updated_by,updated_at=excluded.updated_at').bind(id,target,name,expected+1,user.userId,now),
  db().prepare('INSERT INTO product_operator_events(id,product_id,revision,actor,request_key,fingerprint,reason,before_json,after_json,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),id,expected+1,user.userId,key,fp,reason,JSON.stringify(before),JSON.stringify(after),now),
  db().prepare('DELETE FROM mutation_guards WHERE id=?').bind(marker)
 ],authorization);}catch(e){const completed=await replay();if(completed)return completed;if(String(e).includes('mutation_guard_valid'))throw new AppError('상품·담당자·직원 권한이 변경되었습니다. 다시 조회해 주세요.',409);throw e;}
 const record=await productOperatorRecord(id);await assertOperatorAccess(authorization);return {viewerSubject:user.userId,replayed:false,committed:after,record};
}
