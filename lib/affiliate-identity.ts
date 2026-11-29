import {AppError,digest} from './booking-logic';
import {authorizedBatch,type AuthorizationGuard} from './authorization-transaction';
import {affiliateState} from './affiliate-admin';
import {affiliateCanonical,affiliateId} from './affiliate-core';
import {affiliateDb as db,affiliateBuyerGuard,affiliateFields,affiliateRandom,affiliateRequestKey,affiliateVersion} from './affiliate-security';
import type {PortalUser} from './partners';

const view=(r:any)=>r?{status:r.status,linked:!!r.user_id,revision:r.revision,inviteExpiresAt:r.invite_expires_at}:null;
const reason=(v:any)=>{if(typeof v!=='string'||v.trim().length<2||v.length>1000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v))throw new AppError('Enter a meaningful affiliate account reason.');return v.trim();};
const email=(u:PortalUser)=>String(u.email??'').trim().toLowerCase();
/** No email is sent. A newly issued raw link is returned exactly once to its authorized creator. */
export async function manageAffiliateAccount(user:PortalUser,input:any,origin:string,authorization?:AuthorizationGuard){
 affiliateFields(input,['op','phase','affiliateId','revision','accountRevision','reason','reviewed','requestKey','previewHash']);
 if(!['INVITE','REVOKE','REINSTATE'].includes(input.op)||!['PREVIEW','APPLY'].includes(input.phase))throw new AppError('Check the affiliate account operation.');
 const id=affiliateId(input.affiliateId),expected=affiliateVersion(input.revision),accountRevision=affiliateVersion(input.accountRevision),apply=input.phase==='APPLY',key=apply?affiliateRequestKey(input.requestKey):'',why=apply?reason(input.reason):'',payload={op:input.op,affiliateId:id,revision:expected,accountRevision},fingerprint=apply?await digest(affiliateCanonical({...payload,reason:why,reviewed:input.reviewed})):'';
 if(apply&&input.reviewed!==true)throw new AppError('Confirm the affiliate account review.');
 const replay=async()=>{if(!apply)return null;const row=await db().prepare('SELECT fingerprint,revision FROM affiliate_events WHERE actor=? AND request_key=?').bind(user.userId,key).first<any>();if(!row)return null;await authorizedBatch(db(),[db().prepare('SELECT 1')],authorization);if(row.fingerprint!==fingerprint)throw new AppError('This affiliate request key was used with different values.',409);const account=await db().prepare('SELECT * FROM affiliate_accounts WHERE affiliate_id=?').bind(id).first<any>();return {replayed:true,revision:(await affiliateState()).revision,appliedRevision:row.revision,account:view(account),linkReplayUnavailable:input.op==='INVITE'};};
 const prior=await replay();if(prior)return prior;
 const state=await affiliateState(),profile=state.document.profiles.find(p=>p.id===id),old=await db().prepare('SELECT * FROM affiliate_accounts WHERE affiliate_id=?').bind(id).first<any>();
 if(state.revision!==expected||(old?.revision??0)!==accountRevision)throw new AppError('Affiliate account changed. Review again.',409);
 if(!profile||profile.kind!=='EXTERNAL')throw new AppError('Only external affiliates can receive portal invitations.');
 if(input.op!=='REVOKE'&&profile.status!=='ACTIVE')throw new AppError('An active affiliate is required.');
 if(input.op==='INVITE'&&old?.user_id)throw new AppError('An existing affiliate identity cannot be transferred. Reinstate its original account.',409);
 if(input.op==='REVOKE'&&(!old||old.status==='REVOKED'))throw new AppError('This affiliate account is already inactive.',409);
 if(input.op==='REINSTATE'&&(!old?.user_id||old.status!=='REVOKED'))throw new AppError('Only the original revoked identity can be reinstated.',409);
 const after={status:input.op==='INVITE'?'INVITED':input.op==='REVOKE'?'REVOKED':'CLAIMED',linked:input.op!=='INVITE'&&!!old?.user_id,revision:accountRevision+1,invitationDays:input.op==='INVITE'?7:0},previewHash=await digest(affiliateCanonical({...payload,email:profile.email,before:view(old),after}));
 if(!apply)return {preview:{...payload,before:view(old),after,previewHash,changed:true}};
 if(input.previewHash!==previewHash)throw new AppError('The affiliate account preview changed. Review again.',409);
 const raw=input.op==='INVITE'?affiliateRandom():null,hash=raw?await digest(raw):null,now=Date.now(),until=raw?now+7*86400000:0,marker=crypto.randomUUID(),next=expected+1;
 try{await authorizedBatch(db(),[
  db().prepare("INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN EXISTS(SELECT 1 FROM affiliate_state s CROSS JOIN json_each(s.document,'$.profiles') p WHERE s.id='global' AND s.revision=? AND json_extract(p.value,'$.id')=? AND json_extract(p.value,'$.kind')='EXTERNAL' AND json_extract(p.value,'$.email')=?"+(input.op==='REVOKE'?'':" AND json_extract(p.value,'$.status')='ACTIVE'")+") AND COALESCE((SELECT revision FROM affiliate_accounts WHERE affiliate_id=?),0)=? THEN 1 ELSE 0 END").bind(marker,expected,id,profile.email,id,accountRevision),
  db().prepare('INSERT INTO affiliate_accounts(affiliate_id,user_id,email,status,invite_hash,invite_expires_at,revision,updated_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(affiliate_id) DO UPDATE SET user_id=excluded.user_id,email=excluded.email,status=excluded.status,invite_hash=excluded.invite_hash,invite_expires_at=excluded.invite_expires_at,revision=excluded.revision,updated_at=excluded.updated_at').bind(id,old?.user_id??null,profile.email,after.status,hash,until,after.revision,now),
  db().prepare("UPDATE affiliate_state SET revision=?,updated_at=? WHERE id='global'").bind(next,now),
  db().prepare('INSERT INTO affiliate_events(id,entity_id,actor,request_key,fingerprint,operation,reason,revision,before_json,after_json,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),id,user.userId,key,fingerprint,input.op,why,next,JSON.stringify(view(old)),JSON.stringify({...after,inviteExpiresAt:until}),now),
  db().prepare('DELETE FROM mutation_guards WHERE id=?').bind(marker)
 ],authorization);}catch(e){const resolved=await replay();if(resolved)return resolved;if(String(e).includes('mutation_guard_valid'))throw new AppError('Affiliate account or permissions changed. Review again.',409);throw e;}
 return {revision:next,appliedRevision:next,account:{...after,inviteExpiresAt:until},...(raw?{inviteUrl:new URL('/affiliate#invite='+raw,origin).href,expiresAt:until}:{}),replayed:false};
}
export async function affiliateInvitation(user:PortalUser,input:any){
 affiliateFields(input,['op','token','reviewed','requestKey']);if(!['preview','accept'].includes(input.op)||typeof input.token!=='string'||!/^[0-9a-f]{64}$/.test(input.token))throw new AppError('Check the affiliate invitation.');
 const buyer=affiliateBuyerGuard(user.userId);if(!await db().prepare('SELECT 1 WHERE '+buyer.sql).bind(...buyer.args).first())throw new AppError('Internal staff use the administration workspace, not the external affiliate portal.',403);
 const hash=await digest(input.token),accept=input.op==='accept',key=accept?affiliateRequestKey(input.requestKey):'',fingerprint=accept?await digest({op:'ACCEPT',hash,reviewed:input.reviewed}):'';
 if(accept&&input.reviewed!==true)throw new AppError('Confirm the affiliate invitation review.');
 const replay=async()=>{if(!accept)return null;const event=await db().prepare("SELECT fingerprint,entity_id FROM affiliate_events WHERE actor=? AND request_key=?").bind(user.userId,key).first<any>();if(!event)return null;if(event.fingerprint!==fingerprint)throw new AppError('This affiliate request key was used with different values.',409);await authorizedBatch(db(),[db().prepare('SELECT 1')],buyer);const row=await db().prepare('SELECT status,user_id FROM affiliate_accounts WHERE affiliate_id=?').bind(event.entity_id).first<any>();return {accepted:row?.status==='CLAIMED'&&row?.user_id===user.userId,replayed:true};};
 const prior=await replay();if(prior)return prior;
 const state=await affiliateState(),account=await db().prepare('SELECT * FROM affiliate_accounts WHERE invite_hash=?').bind(hash).first<any>(),profile=state.document.profiles.find(p=>p.id===account?.affiliate_id),now=Date.now();
 if(!account||account.status!=='INVITED'||account.user_id||account.invite_expires_at<=now||!profile||profile.kind!=='EXTERNAL'||profile.status!=='ACTIVE')throw new AppError('This affiliate invitation is invalid or expired.',409);
 if(email(user)!==account.email||profile.email!==account.email)throw new AppError('Sign in with the email assigned to this affiliate invitation.',403);
 if(!accept)return {profile:{name:profile.name,loginName:profile.loginName,currency:profile.currency},expiresAt:account.invite_expires_at};
 const marker=crypto.randomUUID(),next=state.revision+1;
 try{await authorizedBatch(db(),[
  db().prepare("INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN EXISTS(SELECT 1 FROM affiliate_state s CROSS JOIN json_each(s.document,'$.profiles') p WHERE s.id='global' AND s.revision=? AND json_extract(p.value,'$.id')=? AND json_extract(p.value,'$.kind')='EXTERNAL' AND json_extract(p.value,'$.status')='ACTIVE' AND json_extract(p.value,'$.email')=?) AND EXISTS(SELECT 1 FROM affiliate_accounts WHERE affiliate_id=? AND revision=? AND invite_hash=? AND status='INVITED' AND user_id IS NULL AND email=? AND invite_expires_at>?) AND NOT EXISTS(SELECT 1 FROM affiliate_accounts WHERE user_id=?) THEN 1 ELSE 0 END").bind(marker,state.revision,profile.id,email(user),profile.id,account.revision,hash,email(user),now,user.userId),
  db().prepare("UPDATE affiliate_accounts SET status='CLAIMED',user_id=?,invite_hash=NULL,invite_expires_at=0,revision=revision+1,updated_at=? WHERE affiliate_id=?").bind(user.userId,now,profile.id),
  db().prepare("UPDATE affiliate_state SET revision=?,updated_at=? WHERE id='global'").bind(next,now),
  db().prepare("INSERT INTO affiliate_events(id,entity_id,actor,request_key,fingerprint,operation,reason,revision,before_json,after_json,created_at) VALUES(?,?,?,?,?,'ACCEPT','External affiliate invitation accepted',?,?,?,?)").bind(crypto.randomUUID(),profile.id,user.userId,key,fingerprint,next,JSON.stringify(view(account)),JSON.stringify({status:'CLAIMED',linked:true,revision:account.revision+1,inviteExpiresAt:0}),now),
  db().prepare('DELETE FROM mutation_guards WHERE id=?').bind(marker)
 ],buyer);}catch(e){const resolved=await replay();if(resolved)return resolved;throw new AppError('Affiliate invitation or account state changed. Review again.',409);}
 return {accepted:true,replayed:false};
}
export async function affiliateMe(user:PortalUser){
 const buyer=affiliateBuyerGuard(user.userId);if(!await db().prepare('SELECT 1 WHERE '+buyer.sql).bind(...buyer.args).first())throw new AppError('Internal staff cannot use the external affiliate portal.',403);
 const state=await affiliateState(),account=await db().prepare("SELECT affiliate_id,status FROM affiliate_accounts WHERE user_id=?").bind(user.userId).first<any>();
 if(!account)return {kind:'NONE'};
 const profile=state.document.profiles.find(p=>p.id===account.affiliate_id&&p.kind==='EXTERNAL');if(!profile||profile.status!=='ACTIVE'||account.status!=='CLAIMED')throw new AppError('This affiliate account is inactive.',403);
 const group=state.document.groups.find(g=>g.id===profile.groupId&&g.status==='ACTIVE');
 return {kind:'EXTERNAL',profile:{id:profile.id,name:profile.name,loginName:profile.loginName,code:profile.code,currency:profile.currency},group:group?{name:group.name,rule:group.rule}:null,referralsEnabled:state.document.settings.enabled};
}
