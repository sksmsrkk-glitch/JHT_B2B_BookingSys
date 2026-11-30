import {env} from 'cloudflare:workers';
import {digest} from './booking-logic';
import {authorizedBatch,type AuthorizationGuard} from './authorization-transaction';
import {accessId,ExternalAccessError} from './external-access-core';

export const externalDb=()=>{if(!env.DB)throw new ExternalAccessError('UNAVAILABLE',503);return env.DB;};
export const accessToken=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
export const accessAnd=(...guards:AuthorizationGuard[]):AuthorizationGuard=>({sql:guards.map(g=>'('+g.sql+')').join(' AND '),args:guards.flatMap(g=>g.args)});
export const accessCondition=(sql:string,...args:any[]):AuthorizationGuard=>({sql,args});
export function accessCanonical(v:any,depth=0):any{
 if(depth>16)throw new ExternalAccessError('INVALID_FIELDS');
 if(Array.isArray(v))return v.map(x=>accessCanonical(x,depth+1));
 if(v&&typeof v==='object')return Object.fromEntries(Object.keys(v).sort().map(k=>[k,accessCanonical(v[k],depth+1)]));
 return v;
}
export type AccessMutation={kind:'SUPPLIER'|'SUPPORT';operation:string;target:string;supplierId?:string;actor:string;key:string;payload:any};
const fingerprint=(m:AccessMutation)=>digest(accessCanonical({operation:m.operation,target:m.target,payload:m.payload}));
export async function accessAuditStatement(m:AccessMutation,detail:any,result:any){return externalDb().prepare('INSERT INTO external_access_events(id,kind,target_id,supplier_id,operation,actor,request_key,fingerprint,detail,result,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),m.kind,m.target,m.supplierId??null,m.operation,m.actor,m.key,await fingerprint(m),JSON.stringify(detail),JSON.stringify(result),Date.now());}
export async function accessReplay(m:AccessMutation,guard:AuthorizationGuard){
 accessId(m.key);
 const old=await externalDb().prepare('SELECT fingerprint,result FROM external_access_events WHERE kind=? AND actor=? AND request_key=? AND ('+guard.sql+')').bind(m.kind,m.actor,m.key,...guard.args).first<any>();
 if(!old)return null;
 if(old.fingerprint!==await fingerprint(m))throw new ExternalAccessError('REQUEST_KEY_CONFLICT',409);
 return {...JSON.parse(old.result),replayed:true};
}
// Role/scope checks, optimistic revision checks, business writes and the audit
// either commit together or all roll back. An audit failure never grants access.
export async function commitAccess(m:AccessMutation,guard:AuthorizationGuard,statements:D1PreparedStatement[],detail:any,result:any,replayGuard=guard){
 const database=externalDb();
 try{
  await authorizedBatch(database,[...statements,await accessAuditStatement(m,detail,result)],guard);
 }catch(e){
  // A concurrent copy may already have completed. The replay still requires
  // live authorization; retired users cannot retrieve previously allowed data.
  const old=await accessReplay(m,replayGuard);if(old)return old;
  if(String(e).includes('mutation_guard_valid')||String(e).includes('UNIQUE')||(e as any)?.status===409)throw new ExternalAccessError('STALE_ACCESS',409);
  throw e;
 }
 return {...result,replayed:false};
}
export async function accessRequestBody(request:Request){
 const reader=request.body?.getReader();if(!reader)throw new ExternalAccessError('INVALID_FIELDS');
 let size=0;const chunks:Uint8Array[]=[];
 while(true){const item=await reader.read();if(item.done)break;size+=item.value.length;if(size>64000){await reader.cancel();throw new ExternalAccessError('REQUEST_TOO_LARGE',413);}chunks.push(item.value);}
 const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
 try{const v=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));if(!v||typeof v!=='object'||Array.isArray(v))throw Error();return v;}catch{throw new ExternalAccessError('INVALID_FIELDS');}
}
export const accessHeaders={'Cache-Control':'private, no-store'};
export function accessFailure(error:any){return Response.json({error:error instanceof ExternalAccessError?error.accessCode:'REQUEST_FAILED'},{status:error?.status??500,headers:accessHeaders});}
