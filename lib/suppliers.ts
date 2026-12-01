import {env} from 'cloudflare:workers';
import {AppError,digest} from './booking-logic';
import {authorizedBatch,type AuthorizationGuard} from './authorization-transaction';
import {supplierEventViews,assertSupplierRead} from './supplier-read';
import {listProducts,revision} from './commerce';
import type {PortalUser} from './partners';
import {contactMethods,supplierCurrencies,type Supplier,type SupplierContact,type SupplierResource,type SupplierLink} from './supplier-types';
const db=()=>{if(!env.DB)throw new AppError('데이터베이스 연결이 필요합니다.',503);return env.DB};
function text(v:unknown,max:number,label:string,required=false){if(v===undefined||v===null)v='';if(typeof v!=='string'||v.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v))throw new AppError(label+' 형식·길이를 확인해 주세요.');const value=v.trim();if(required&&!value)throw new AppError(label+' 항목을 입력해 주세요.');return value;}
function version(v:unknown){if(!Number.isSafeInteger(v)||Number(v)<0)throw new AppError('수정 버전을 확인해 주세요.');return Number(v);}
function status(v:unknown):'ACTIVE'|'INACTIVE'{if(v!=='ACTIVE'&&v!=='INACTIVE')throw new AppError('사용 상태를 확인해 주세요.');return v;}
function id(v:unknown){const value=text(v,80,'ID',true);if(!/^[a-zA-Z0-9_-]+$/.test(value))throw new AppError('ID 형식을 확인해 주세요.');return value;}
const supplierView=(r:any):Supplier=>({id:r.id,code:r.code,name:r.name,contractName:r.contract_name,currency:r.currency,country:r.country,city:r.city,contacts:JSON.parse(r.contacts),note:r.note,status:r.status,revision:r.revision,createdAt:r.created_at,updatedAt:r.updated_at,...(r.resource_count===undefined?{}:{resourceCount:r.resource_count})});
const resourceView=(r:any,links:SupplierLink[]=[]):SupplierResource=>({id:r.id,supplierId:r.supplier_id,name:r.name,category:r.category,city:r.city,supplierSku:r.supplier_sku,productCode:r.product_code,status:r.status,revision:r.revision,createdAt:r.created_at,updatedAt:r.updated_at,links});
async function supplierRow(supplierId:string){const r=await db().prepare('SELECT * FROM suppliers WHERE id=?').bind(supplierId).first<any>();if(!r)throw new AppError('공급사를 찾을 수 없습니다.',404);return r;}
function contacts(v:unknown):SupplierContact[]{
 if(!Array.isArray(v)||v.length>10)throw new AppError('공급사 연락처는 최대 10개입니다.');
 const values=v.map((c:any,i)=>{if(!c||typeof c!=='object')throw new AppError('연락처를 확인해 주세요.');const method=c.method;if(!Object.hasOwn(contactMethods,method))throw new AppError('연락 방법을 확인해 주세요.');
  const value=text(c.value,200,'연락처 값',true),dialCode=text(c.dialCode,8,'국가 전화 코드');
  if(method==='EMAIL'&&!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(value))throw new AppError('공급사 이메일 형식을 확인해 주세요.');
  if(['MOBILE','TEL'].includes(method)&&(!/^[+\d().\s-]{3,40}$/.test(value)||!/[0-9]/.test(value)))throw new AppError('공급사 전화번호 형식을 확인해 주세요.');
  if(dialCode&&!/^\+?\d{1,6}$/.test(dialCode))throw new AppError('국가 전화 코드를 확인해 주세요.');
  return {id:c.id?id(c.id):'contact-'+i,name:text(c.name,80,'담당자',true),role:text(c.role,80,'담당 역할'),method,dialCode,value} as SupplierContact;
 });if(new Set(values.map(c=>c.id)).size!==values.length)throw new AppError('연락처 ID가 중복되었습니다.');return values;
}
async function targets(){
 const products=await listProducts(true);return products.map(p=>({id:p.id,title:p.title,status:p.status??'PUBLISHED',options:p.sellingModel?.enabled?p.sellingModel.packages.filter(k=>k.enabled).flatMap(k=>k.options.filter(o=>o.enabled).map(o=>({id:o.id,name:k.name+' / '+o.name}))):[{id:'',name:'기본 상품'}]}));
}
function annotate(links:SupplierLink[],catalog:Awaited<ReturnType<typeof targets>>){return links.map(l=>{const p=catalog.find(p=>p.id===l.productId),o=p?.options.find(o=>o.id===l.optionId);return {...l,productTitle:p?.title??l.productId,optionName:o?.name??l.optionId,state:!p?'MISSING_PRODUCT':!o?'MISSING_OPTION':p.status!=='PUBLISHED'?'UNPUBLISHED':'READY'};});}
export async function supplierOverview(params:URLSearchParams,canCatalog:boolean,authorization?:AuthorizationGuard){
 const finish=async<T,>(value:T)=>{await assertSupplierRead(db(),authorization);return value};
 const supplierId=params.get('supplierId');
 if(supplierId){
  const s=await supplierRow(id(supplierId)),[rows,links,events,catalog,rev]=await Promise.all([
   db().prepare('SELECT * FROM supplier_resources WHERE supplier_id=? ORDER BY updated_at DESC,id LIMIT 500').bind(s.id).all<any>(),
   db().prepare('SELECT l.* FROM supplier_resource_links l JOIN supplier_resources r ON r.id=l.resource_id WHERE r.supplier_id=?').bind(s.id).all<any>(),
   db().prepare('SELECT id,target_id,operation,reason,before_json,after_json,created_at FROM supplier_events WHERE supplier_id=? ORDER BY created_at DESC,rowid DESC LIMIT 100').bind(s.id).all<any>(),
   canCatalog?targets():Promise.resolve([]),revision()]);
  return finish({supplier:supplierView(s),resources:rows.results.map(r=>resourceView(r,canCatalog?annotate(links.results.filter(l=>l.resource_id===r.id).map(l=>({productId:l.product_id,optionId:l.option_id})),catalog):[])),events:supplierEventViews(events.results,canCatalog),catalog,catalogVisible:canCatalog,catalogRevision:rev,resourceLimit:500});
 }
 const page=Number(params.get('page')||1),q=text(params.get('q'),100,'검색어'),currency=text(params.get('currency'),3,'정산 통화'),state=text(params.get('status'),10,'사용 상태');
 if(!Number.isSafeInteger(page)||page<1||page>100000||currency&&!supplierCurrencies.includes(currency as any)||state&&!['ACTIVE','INACTIVE'].includes(state))throw new AppError('공급사 검색 조건을 확인해 주세요.');
 const clauses=['1=1'],args:any[]=[];if(q){clauses.push('(name LIKE ? OR code LIKE ? OR contract_name LIKE ?)');args.push(...Array(3).fill('%'+q+'%'));}if(currency){clauses.push('currency=?');args.push(currency);}if(state){clauses.push('status=?');args.push(state);}const where=clauses.join(' AND ');
 const [count,rows]=await db().batch<any>([db().prepare('SELECT COUNT(*) AS total FROM suppliers WHERE '+where).bind(...args),db().prepare('SELECT s.*,(SELECT COUNT(*) FROM supplier_resources r WHERE r.supplier_id=s.id) AS resource_count FROM suppliers s WHERE '+where+' ORDER BY updated_at DESC,id LIMIT 50 OFFSET ?').bind(...args,(page-1)*50)]);
 return finish({suppliers:rows.results.map(supplierView),page,pageSize:50,total:count.results[0].total,supplierLimit:2000});
}
async function replay(actor:string,key:string,fp:string){const r=await db().prepare('SELECT target_id,fingerprint FROM supplier_events WHERE actor=? AND request_key=?').bind(actor,key).first<any>();if(!r)return null;if(r.fingerprint!==fp)throw new AppError('같은 요청 키의 공급사 변경 내용이 다릅니다.',409);return {id:r.target_id,replayed:true};}
async function commit(statements:D1PreparedStatement[],condition:string,args:any[],event:{id:string;targetId:string;supplierId:string;op:string;actor:string;key:string;fp:string;reason:string;before:any;after:any;now:number},authorization:AuthorizationGuard){
 const guardId=crypto.randomUUID();
 try{await authorizedBatch(db(),[
  db().prepare('INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN '+condition+' THEN 1 ELSE 0 END').bind(guardId,...args),
  ...statements,
  db().prepare('INSERT INTO supplier_events(id,target_id,supplier_id,operation,actor,request_key,fingerprint,reason,before_json,after_json,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(event.id,event.targetId,event.supplierId,event.op,event.actor,event.key,event.fp,event.reason,JSON.stringify(event.before),JSON.stringify(event.after),event.now),
  db().prepare('DELETE FROM mutation_guards WHERE id=?').bind(guardId)
 ],authorization);}catch(e){const again=await replay(event.actor,event.key,event.fp);if(again)return again;if(e instanceof AppError)throw e;if(String(e).includes('mutation_guard_valid'))throw new AppError('공급사·연결 상품 또는 실행자 권한이 변경되었습니다. 새로고침해 주세요.',409);if(String(e).includes('UNIQUE'))throw new AppError('같은 공급사에 등록된 공급사 SKU가 있습니다.',409);throw e;}
 return {id:event.targetId,replayed:false};
}
export async function editSupplier(input:any,user:PortalUser,authorization:AuthorizationGuard){
 const op=text(input.op,30,'작업',true);if(!['save-supplier','save-resource'].includes(op))throw new AppError('공급사 작업을 확인해 주세요.');
 const key=text(input.requestKey,100,'요청 키',true),expected=version(input.revision),reason=text(input.reason,500,'변경 사유',true);if(reason.length<2)throw new AppError('변경 사유는 2자 이상 입력해 주세요.');
 // Fingerprint the submitted ID (empty for create) before allocating a new ID.
 const fp=await digest({op,revision:expected,reason,id:input.id??'',supplierId:input.supplierId??'',catalogRevision:input.catalogRevision??null,values:input.values}),again=await replay(user.userId,key,fp);if(again)return again;
 const targetId=input.id?id(input.id):crypto.randomUUID(),now=Date.now(),event={id:crypto.randomUUID(),targetId,supplierId:targetId,op,actor:user.userId,key,fp,reason,before:null as any,after:null as any,now};
 if(op==='save-supplier'){
  const v=input.values??{},old=await db().prepare('SELECT * FROM suppliers WHERE id=?').bind(targetId).first<any>();if(input.id&&!old)throw new AppError('공급사를 찾을 수 없습니다.',404);if((old?.revision??0)!==expected)throw new AppError('공급사가 변경되었습니다.',409);
  const currency=text(v.currency,3,'정산 통화',true);if(!supplierCurrencies.includes(currency as any))throw new AppError('정산 통화를 확인해 주세요.');
  const after:Supplier={id:targetId,code:old?.code??'SUP-'+targetId.slice(0,8).toUpperCase(),name:text(v.name,200,'공급사명',true),contractName:text(v.contractName,200,'계약명'),currency,country:text(v.country,80,'국가'),city:text(v.city,80,'도시'),contacts:contacts(v.contacts),note:text(v.note,2000,'내부 메모'),status:status(v.status),revision:expected+1,createdAt:old?.created_at??now,updatedAt:now};event.before=old?supplierView(old):null;event.after=after;
  const condition=old?'EXISTS(SELECT 1 FROM suppliers WHERE id=? AND revision=?)':'NOT EXISTS(SELECT 1 FROM suppliers WHERE id=?) AND (SELECT COUNT(*) FROM suppliers)<2000',args=old?[targetId,expected]:[targetId];
  const statement=db().prepare('INSERT INTO suppliers(id,code,name,contract_name,currency,country,city,contacts,note,status,revision,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,contract_name=excluded.contract_name,currency=excluded.currency,country=excluded.country,city=excluded.city,contacts=excluded.contacts,note=excluded.note,status=excluded.status,revision=excluded.revision,updated_at=excluded.updated_at').bind(targetId,after.code,after.name,after.contractName,currency,after.country,after.city,JSON.stringify(after.contacts),after.note,after.status,after.revision,after.createdAt,now);
  return {...await commit([statement],condition,args,event,authorization),supplierId:targetId};
 }
 const supplierId=id(input.supplierId),s=await supplierRow(supplierId),v=input.values??{},old=await db().prepare('SELECT * FROM supplier_resources WHERE id=?').bind(targetId).first<any>();
 if(input.id&&!old)throw new AppError('공급사 상품을 찾을 수 없습니다.',404);if(old&&old.supplier_id!==supplierId)throw new AppError('공급사 상품을 다른 공급사로 옮길 수 없습니다.',409);if((old?.revision??0)!==expected)throw new AppError('공급사 상품이 변경되었습니다.',409);if(s.status!=='ACTIVE')throw new AppError('중지된 공급사의 상품은 편집할 수 없습니다.',409);
 const catalogRevision=version(input.catalogRevision);if(await revision()!==catalogRevision)throw new AppError('연결할 상품 조건이 변경되었습니다.',409);const catalog=await targets();
 if(!Array.isArray(v.links)||v.links.length>50)throw new AppError('상품·옵션 연결은 최대 50개입니다.');const links:SupplierLink[]=v.links.map((l:any)=>({productId:id(l?.productId),optionId:text(l?.optionId,80,'옵션 ID')}));
 if(new Set(links.map(l=>JSON.stringify([l.productId,l.optionId]))).size!==links.length)throw new AppError('같은 상품·옵션 연결이 중복되었습니다.');
 for(const l of links)if(!catalog.some(p=>p.id===l.productId&&p.options.some(o=>o.id===l.optionId)))throw new AppError('사용 가능한 상품·옵션을 선택해 주세요.');
 const after:SupplierResource={id:targetId,supplierId,name:text(v.name,200,'공급사 상품명',true),category:text(v.category,80,'분류',true),city:text(v.city,80,'도시')||s.city,supplierSku:text(v.supplierSku,12,'공급사 SKU'),productCode:text(v.productCode,20,'공급사 상품 코드'),status:status(v.status),revision:expected+1,createdAt:old?.created_at??now,updatedAt:now,links};
 const previous=old?(await db().prepare('SELECT product_id,option_id FROM supplier_resource_links WHERE resource_id=?').bind(targetId).all<any>()).results.map(l=>({productId:l.product_id,optionId:l.option_id})):[];event.supplierId=supplierId;event.before=old?resourceView(old,previous):null;event.after=after;
 let condition='EXISTS(SELECT 1 FROM suppliers WHERE id=? AND revision=? AND status=\'ACTIVE\') AND COALESCE((SELECT revision FROM commerce_state WHERE id=\'global\'),0)=?',args:any[]=[supplierId,s.revision,catalogRevision];
 if(old){condition+=' AND EXISTS(SELECT 1 FROM supplier_resources WHERE id=? AND revision=? AND supplier_id=?)';args.push(targetId,expected,supplierId);}else{condition+=' AND NOT EXISTS(SELECT 1 FROM supplier_resources WHERE id=?) AND (SELECT COUNT(*) FROM supplier_resources WHERE supplier_id=?)<500';args.push(targetId,supplierId);}
 const statements=[db().prepare('INSERT INTO supplier_resources(id,supplier_id,name,category,city,supplier_sku,product_code,status,revision,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,category=excluded.category,city=excluded.city,supplier_sku=excluded.supplier_sku,product_code=excluded.product_code,status=excluded.status,revision=excluded.revision,updated_at=excluded.updated_at').bind(targetId,supplierId,after.name,after.category,after.city,after.supplierSku,after.productCode,after.status,after.revision,after.createdAt,now),db().prepare('DELETE FROM supplier_resource_links WHERE resource_id=?').bind(targetId)];
 if(links.length)statements.push(db().prepare("INSERT INTO supplier_resource_links(resource_id,product_id,option_id) SELECT ?,json_extract(value,'$.productId'),json_extract(value,'$.optionId') FROM json_each(?)").bind(targetId,JSON.stringify(links)));
 return {...await commit(statements,condition,args,event,authorization),supplierId};
}
