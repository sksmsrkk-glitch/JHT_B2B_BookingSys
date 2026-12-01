import {AppError} from './booking-logic';
import type {AuthorizationGuard} from './authorization-transaction';

const resourceFields=['id','supplierId','name','category','city','supplierSku','productCode','status','revision','createdAt','updatedAt'] as const;
function historyValue(value:any,canCatalog:boolean,resourceEvent:boolean){
 if(canCatalog||value===null)return value;
 if(!resourceEvent&&!(value&&typeof value==='object'&&Object.hasOwn(value,'links')))return value;
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 return {...Object.fromEntries(resourceFields.filter(key=>Object.hasOwn(value,key)).map(key=>[key,value[key]])),links:[]};
}

/** Project visibility without rewriting immutable stored supplier audit JSON. */
export function supplierEventViews(rows:any[],canCatalog:boolean){
 return rows.map(row=>{
  const {before_json,after_json,...event}=row,resourceEvent=row.operation==='save-resource';
  return {...event,before:historyValue(JSON.parse(before_json),canCatalog,resourceEvent),after:historyValue(JSON.parse(after_json),canCatalog,resourceEvent)};
 });
}

/** Recheck the captured role/grant at the end of a read, with no marker writes. */
export async function assertSupplierRead(database:D1Database,guard?:AuthorizationGuard){
 if(!guard||guard.sql==='1=1')return;
 const result=await database.prepare('SELECT CASE WHEN '+guard.sql+' THEN 1 ELSE 0 END AS valid').bind(...guard.args).first<{valid:number}>();
 if(result?.valid!==1)throw new AppError('직원 역할 또는 이용 상태가 변경되었습니다. 새로고침해 주세요.',409);
}
