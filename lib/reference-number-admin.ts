import {env} from 'cloudflare:workers';
import {AppError,digest} from './booking-logic';
import {authorizedBatch,type AuthorizationGuard} from './authorization-transaction';
import {authorizationFor,permits,type StaffAccess} from './staff-access';
import type {PortalUser} from './partners';
import {defaultReferencePolicy,referencePolicy,referenceRuleMutation,referenceText,type ReferenceRuleMutation} from './reference-number-core';

const db=()=>{if(!env.DB)throw new AppError('NUMBER_STORAGE',503);return env.DB;};
const scope=(user:PortalUser,access:StaffAccess,write=false)=>{const p=write?'references.manage':'references.read';if(!permits(access,p))throw new AppError('NUMBER_PERMISSION',403);return authorizationFor(access,user.userId,[p]);};
function state(row:any){if(!row)return {revision:0,policy:{...defaultReferencePolicy},updatedAt:null};try{if(!Number.isSafeInteger(row.revision)||row.revision<1)throw Error();return {revision:row.revision,policy:referencePolicy(JSON.parse(row.document)),updatedAt:row.updated_at};}catch{throw new AppError('NUMBER_STORAGE',503);}}
const params=(p:URLSearchParams,keys:string[])=>{if([...p.keys()].some(k=>!keys.includes(k)||p.getAll(k).length!==1))throw new AppError('NUMBER_INPUT');};
export async function referenceRuleLookup(key:string,user:PortalUser,g:AuthorizationGuard){
 const rows=await db().batch<any>([db().prepare('SELECT 1 allowed WHERE '+g.sql).bind(...g.args),db().prepare('SELECT fingerprint,request,result,created_at FROM reference_rule_events WHERE actor=? AND request_key=?').bind(user.userId,key),db().prepare("SELECT revision,document,updated_at FROM reference_rules WHERE id='global'")]);
 if(!rows[0].results.length)throw new AppError('NUMBER_PERMISSION',403);const event=rows[1].results[0];return {event:event??null,view:{viewerSubject:user.userId,requestKey:key,current:state(rows[2].results[0]),operation:event?{state:'COMMITTED',request:JSON.parse(event.request),result:JSON.parse(event.result),createdAt:event.created_at}:{state:'NOT_FOUND'}}};
}
export async function readReferenceNumbers(p:URLSearchParams,user:PortalUser,access:StaffAccess){
 const g=scope(user,access),mode=p.get('mode')??'overview';
 if(mode==='operation'){params(p,['mode','requestKey']);const key=referenceText(p.get('requestKey'),100);if(!/^[A-Za-z0-9_-]{16,100}$/.test(key))throw new AppError('NUMBER_INPUT');return (await referenceRuleLookup(key,user,g)).view;}
 if(mode==='events'){
  params(p,['mode','before']);const before=p.has('before')?Number(p.get('before')):null;if(before!==null&&(!/^[1-9]\d*$/.test(p.get('before')!)||!Number.isSafeInteger(before)))throw new AppError('NUMBER_INPUT');
  const rows=await db().batch<any>([db().prepare('SELECT 1 allowed WHERE '+g.sql).bind(...g.args),db().prepare('SELECT revision,result,created_at FROM reference_rule_events'+(before?' WHERE revision<?':'')+' ORDER BY revision DESC LIMIT 31').bind(...(before?[before]:[]))]);if(!rows[0].results.length)throw new AppError('NUMBER_PERMISSION',403);const found=rows[1].results.slice(0,30);return {viewerSubject:user.userId,events:found.map(r=>({revision:r.revision,policy:JSON.parse(r.result).policy,createdAt:r.created_at})),nextBefore:rows[1].results.length>30?found.at(-1).revision:null};
 }
 if(mode==='history'){
  params(p,['mode','cursor']);let cursor:{at:number;id:string}|null=null;if(p.has('cursor'))try{const raw=p.get('cursor')!;if(raw.length>300||!/^[A-Za-z0-9_-]+$/.test(raw))throw Error();const c=JSON.parse(atob(raw.replace(/-/g,'+').replace(/_/g,'/')));if(Object.keys(c).sort().join(',')!=='at,id'||!Number.isSafeInteger(c.at)||c.at<1||typeof c.id!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(c.id))throw Error();cursor=c;}catch{throw new AppError('NUMBER_INPUT');}
  const rows=await db().batch<any>([db().prepare('SELECT 1 allowed WHERE '+g.sql).bind(...g.args),db().prepare("SELECT a.entity_id,a.reference,a.kind,a.rule_revision,a.created_at,CASE WHEN a.kind='BOOKING' AND b.id IS NOT NULL THEN b.status WHEN a.kind='ORDER' AND o.id IS NOT NULL THEN 'ORDER' ELSE 'UNUSED' END status FROM reference_assignments a LEFT JOIN bookings b ON a.kind='BOOKING' AND b.id=a.entity_id LEFT JOIN orders o ON a.kind='ORDER' AND o.id=a.entity_id"+(cursor?' WHERE (a.created_at<? OR (a.created_at=? AND a.entity_id<?))':'')+' ORDER BY a.created_at DESC,a.entity_id DESC LIMIT 31').bind(...(cursor?[cursor.at,cursor.at,cursor.id]:[]))]);
  if(!rows[0].results.length)throw new AppError('NUMBER_PERMISSION',403);const found=rows[1].results.slice(0,30),last=found.at(-1),nextCursor=rows[1].results.length>30?btoa(JSON.stringify({at:last.created_at,id:last.entity_id})).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''):null;
  return {viewerSubject:user.userId,rows:found.map(r=>({reference:r.reference,kind:r.kind,status:r.status,revision:r.rule_revision,createdAt:r.created_at})),nextCursor};
 }
 if(mode!=='overview')throw new AppError('NUMBER_INPUT');params(p,['mode']);const rows=await db().batch<any>([db().prepare('SELECT 1 allowed WHERE '+g.sql).bind(...g.args),db().prepare("SELECT revision,document,updated_at FROM reference_rules WHERE id='global'"),db().prepare('SELECT revision,result,created_at FROM reference_rule_events ORDER BY revision DESC LIMIT 31')]);if(!rows[0].results.length)throw new AppError('NUMBER_PERMISSION',403);const events=rows[2].results.slice(0,30);
 return {viewerSubject:user.userId,clock:Date.now(),current:state(rows[1].results[0]),events:events.map(r=>({revision:r.revision,policy:JSON.parse(r.result).policy,createdAt:r.created_at})),nextBefore:rows[2].results.length>30?events.at(-1).revision:null};
}
export async function saveReferenceNumbers(value:any,user:PortalUser,access:StaffAccess){
 const input:ReferenceRuleMutation=referenceRuleMutation(value),g=scope(user,access,true),fingerprint=await digest(input),lookup=()=>referenceRuleLookup(input.requestKey,user,g),old=await lookup();
 const replay=(sample:Awaited<ReturnType<typeof lookup>>)=>{if(!sample.event)return null;if(sample.event.fingerprint!==fingerprint)throw new AppError('NUMBER_KEY_CONFLICT',409);return {...sample.view,replayed:true};};
 const known=replay(old);if(known)return known;
 try{
  const before=old.view.current;if(before.revision!==input.revision)throw new AppError('NUMBER_CHANGED',409);const now=Date.now(),result={revision:before.revision+1,policy:input.policy,updatedAt:now},guard={sql:'('+g.sql+") AND COALESCE((SELECT revision FROM reference_rules WHERE id='global'),0)=?",args:[...g.args,input.revision]};
  await authorizedBatch(db(),[db().prepare("INSERT INTO reference_rules(id,revision,document,updated_by,updated_at) VALUES('global',?,?,?,?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,document=excluded.document,updated_by=excluded.updated_by,updated_at=excluded.updated_at").bind(result.revision,JSON.stringify(input.policy),user.userId,now),db().prepare('INSERT INTO reference_rule_events(id,revision,actor,request_key,fingerprint,request,before_json,result,created_at) VALUES(?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),result.revision,user.userId,input.requestKey,fingerprint,JSON.stringify(input),JSON.stringify(before),JSON.stringify(result),now)],guard);
  return {viewerSubject:user.userId,requestKey:input.requestKey,current:result,operation:{state:'COMMITTED',request:input,result,createdAt:now},replayed:false};
 }catch(error){const sampled=await lookup(),again=replay(sampled);if(again)return again;if(sampled.view.current.revision>input.revision)throw new AppError('NUMBER_CHANGED',409);if(error instanceof AppError)throw error;throw new AppError('NUMBER_PENDING',503);}
}
