import {AppError,digest} from './booking-logic';
import {authorizedBatch} from './authorization-transaction';
import {affiliateState} from './affiliate-admin';
import {activeAffiliate,affiliateCode} from './affiliate-core';
import {affiliateDb as db,affiliateBuyerGuard,affiliateLiveGuard,affiliateRandom,affiliateRequestKey} from './affiliate-security';
import type {PortalUser} from './partners';

export const affiliateCookieName='jht_affiliate_visit';
export function affiliateCookieToken(header:string|null){
 if(!header||header.length>20000)return null;const matches=header.split(';').map(p=>p.trim()).filter(p=>p.startsWith(affiliateCookieName+'=')).map(p=>p.slice(affiliateCookieName.length+1));
 return matches.length===1&&/^[0-9a-f]{64}$/.test(matches[0])?matches[0]:null;
}
export function affiliateCookie(value:string|null,url:string,seconds=0){return affiliateCookieName+'='+(value??'')+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+Math.max(0,Math.floor(seconds))+(new URL(url).protocol==='https:'?'; Secure':'');}
const email=(user:PortalUser)=>String(user.email??'').trim().toLowerCase();
export async function affiliateBound(user:PortalUser){
 const state=await affiliateState(),row=await db().prepare('SELECT * FROM affiliate_bindings WHERE owner_id=?').bind(user.userId).first<any>();
 if(!row)return {bound:false};const linked=await db().prepare('SELECT user_id FROM affiliate_accounts WHERE affiliate_id=?').bind(row.affiliate_id).first<any>(),binding={affiliateId:row.affiliate_id,revision:row.revision,expiresAt:row.expires_at},resolved=activeAffiliate(state.document,binding,{userId:user.userId,email:email(user)},linked?.user_id??null,Date.now());
 if(!resolved)return {bound:false};const buyer=affiliateBuyerGuard(user.userId),live=affiliateLiveGuard(row.affiliate_id,state.revision);
 if(!await db().prepare('SELECT 1 WHERE '+buyer.sql+' AND '+live.sql).bind(...buyer.args,...live.args).first())return {bound:false};
 return {bound:true,expiresAt:row.expires_at};
}
/** An explicit visit only. Raw token is returned to the HTTP adapter for HttpOnly Set-Cookie. */
export async function captureAffiliate(codeValue:unknown,now=Date.now()){
 let code:string;try{code=affiliateCode(codeValue)}catch{return {captured:false as const};}
 const state=await affiliateState(),profile=state.document.profiles.find(p=>p.code===code&&p.status==='ACTIVE'),group=profile?.groupId&&state.document.groups.find(g=>g.id===profile.groupId&&g.status==='ACTIVE');
 if(!state.document.settings.enabled||!profile||!group)return {captured:false as const};
 const live=affiliateLiveGuard(profile.id,state.revision),raw=affiliateRandom(),hash=await digest(raw),expiresAt=now+state.document.settings.validityDays*86400000,marker=crypto.randomUUID();
 if(!await db().prepare('SELECT 1 WHERE '+live.sql).bind(...live.args).first())return {captured:false as const};
 try{await db().batch([
  db().prepare('DELETE FROM affiliate_visits WHERE visitor_hash IN(SELECT visitor_hash FROM affiliate_visits WHERE expires_at<=? LIMIT 100)').bind(now),
  db().prepare('INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN '+live.sql+" AND (SELECT capture_seq FROM affiliate_state WHERE id='global')<9000000000000000 AND (SELECT COUNT(*) FROM affiliate_visits WHERE expires_at>?)<10000 THEN 1 ELSE 0 END").bind(marker,...live.args,now),
  db().prepare("UPDATE affiliate_state SET capture_seq=capture_seq+1 WHERE id='global'"),
  db().prepare("INSERT INTO affiliate_visits(visitor_hash,affiliate_id,capture_seq,revision,expires_at,created_at,updated_at,claimed_by,claimed_at) SELECT ?,?,capture_seq,1,?,?,?,NULL,0 FROM affiliate_state WHERE id='global'").bind(hash,profile.id,expiresAt,now,now),
  db().prepare('DELETE FROM mutation_guards WHERE id=?').bind(marker)
 ]);}catch(e){if(String(e).includes('mutation_guard_valid'))throw new AppError('Referral capture changed or reached capacity. Try again.',409);throw e;}
 return {captured:true as const,expiresAt,raw};
}
/** One anonymous visit may be claimed by exactly one authenticated, non-staff user. */
export async function claimAffiliate(user:PortalUser,raw:string|null,keyValue?:unknown,now=Date.now()){
 if(!raw||!/^[0-9a-f]{64}$/.test(raw))return affiliateBound(user);
 const hash=await digest(raw),key=affiliateRequestKey(keyValue??'claim:'+hash),fingerprint=await digest({op:'CLAIM',hash}),buyer=affiliateBuyerGuard(user.userId);
 if(!await db().prepare('SELECT 1 WHERE '+buyer.sql).bind(...buyer.args).first())return {bound:false};
 const previous=await db().prepare('SELECT operation,fingerprint FROM affiliate_events WHERE actor=? AND request_key=?').bind(user.userId,key).first<any>();
 if(previous){if(previous.operation!=='CLAIM'||previous.fingerprint!==fingerprint)throw new AppError('This affiliate request key was used with different values.',409);return {...await affiliateBound(user),replayed:true};}
 for(let attempt=0;attempt<3;attempt++){
  const state=await affiliateState(),rows=await db().batch<any>([db().prepare('SELECT * FROM affiliate_visits WHERE visitor_hash=?').bind(hash),db().prepare('SELECT * FROM affiliate_bindings WHERE owner_id=?').bind(user.userId)]),visit=rows[0].results[0],old=rows[1].results[0];
  if(!visit||visit.expires_at<=now||visit.claimed_by&&visit.claimed_by!==user.userId)return {bound:false};
  if(visit.claimed_by===user.userId)return {...await affiliateBound(user),replayed:true};
  const linked=await db().prepare('SELECT user_id FROM affiliate_accounts WHERE affiliate_id=?').bind(visit.affiliate_id).first<any>(),candidate={affiliateId:visit.affiliate_id,revision:1,expiresAt:visit.expires_at},resolved=activeAffiliate(state.document,candidate,{userId:user.userId,email:email(user)},linked?.user_id??null,now);
  if(!resolved)return {bound:false};
  const replace=!old||visit.capture_seq>old.capture_seq,next=(old?.revision??0)+1,live=affiliateLiveGuard(visit.affiliate_id,state.revision),marker=crypto.randomUUID(),after=replace?{affiliateId:visit.affiliate_id,revision:next,expiresAt:visit.expires_at,captureSeq:visit.capture_seq}:{affiliateId:old.affiliate_id,revision:old.revision,expiresAt:old.expires_at,captureSeq:old.capture_seq};
  try{await authorizedBatch(db(),[
   db().prepare("INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN "+live.sql+" AND COALESCE((SELECT revision FROM affiliate_bindings WHERE owner_id=?),0)=? AND EXISTS(SELECT 1 FROM affiliate_visits WHERE visitor_hash=? AND claimed_by IS NULL AND capture_seq=? AND expires_at>?) AND NOT EXISTS(SELECT 1 FROM affiliate_accounts WHERE affiliate_id=? AND user_id=?) AND EXISTS(SELECT 1 FROM affiliate_state s CROSS JOIN json_each(s.document,'$.profiles') p WHERE s.id='global' AND json_extract(p.value,'$.id')=? AND COALESCE(json_extract(p.value,'$.staffUserId'),'')<>? AND (COALESCE(json_extract(p.value,'$.email'),'')='' OR lower(json_extract(p.value,'$.email'))<>?)) THEN 1 ELSE 0 END").bind(marker,...live.args,user.userId,old?.revision??0,hash,visit.capture_seq,now,visit.affiliate_id,user.userId,visit.affiliate_id,user.userId,email(user)),
   ...(replace?[db().prepare('INSERT INTO affiliate_bindings(owner_id,affiliate_id,revision,expires_at,bound_at,capture_seq) VALUES(?,?,?,?,?,?) ON CONFLICT(owner_id) DO UPDATE SET affiliate_id=excluded.affiliate_id,revision=excluded.revision,expires_at=excluded.expires_at,bound_at=excluded.bound_at,capture_seq=excluded.capture_seq').bind(user.userId,visit.affiliate_id,next,visit.expires_at,visit.created_at,visit.capture_seq)]:[]),
   db().prepare('UPDATE affiliate_visits SET claimed_by=?,claimed_at=? WHERE visitor_hash=?').bind(user.userId,now,hash),
   db().prepare("INSERT INTO affiliate_events(id,entity_id,actor,request_key,fingerprint,operation,reason,revision,before_json,after_json,created_at) VALUES(?,?,?,?,?,'CLAIM','Authenticated referral claim',?,?,?,?)").bind(crypto.randomUUID(),visit.affiliate_id,user.userId,key,fingerprint,after.revision,JSON.stringify(old?{affiliateId:old.affiliate_id,revision:old.revision,expiresAt:old.expires_at,captureSeq:old.capture_seq}:null),JSON.stringify(after),now),
   db().prepare('DELETE FROM mutation_guards WHERE id=?').bind(marker)
  ],buyer);return {...await affiliateBound(user),replaced:replace};}
  catch(e){const replay=await db().prepare('SELECT fingerprint FROM affiliate_events WHERE actor=? AND request_key=?').bind(user.userId,key).first<any>();if(replay){if(replay.fingerprint!==fingerprint)throw new AppError('This affiliate request key was used with different values.',409);return {...await affiliateBound(user),replayed:true};}if(!String(e).includes('mutation_guard_valid'))throw e;}
 }
 throw new AppError('Referral changed concurrently. Try again.',409);
}
