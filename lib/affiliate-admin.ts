import {env} from 'cloudflare:workers';
import {AppError,digest} from './booking-logic';
import {authorizedBatch,type AuthorizationGuard} from './authorization-transaction';
import {affiliateCanonical,affiliateDocument,affiliateGroup,affiliateId,affiliateProfile,affiliateProfileView,affiliateSettings,affiliateSubject,assertAffiliateEdit,assignAffiliateMembers,defaultAffiliateDocument} from './affiliate-core';
import type {AffiliateDocument} from './affiliate-types';

const db=()=>{if(!env.DB)throw new AppError('Database connection required.',503);return env.DB;};
function bounded(v:any,max:number,min=0){if(typeof v!=='string'||v.length>max||v.trim().length<min||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v))throw new AppError('Check the affiliate change reason.');return v.trim();}
function normalize<T>(f:()=>T){try{return f()}catch(e){throw new AppError((e as Error).message);}}
export async function affiliateState(){const row=await db().prepare("SELECT * FROM affiliate_state WHERE id='global'").first<any>();if(row&&(!Number.isSafeInteger(row.revision)||row.revision<0||row.revision>1000000000000))throw new AppError('Affiliate state needs an operator review.',409);return {revision:row?.revision??0,document:normalize(()=>row?affiliateDocument(JSON.parse(row.document)):defaultAffiliateDocument())};}
export async function affiliateStaffChoices(user:{userId:string;displayName:string;email:string}){
 const rows=(await db().prepare("SELECT a.user_id id,a.name,a.email FROM staff_accounts a JOIN staff_roles r ON r.id=a.role_id WHERE a.status='ACTIVE' AND r.status='ACTIVE' AND a.user_id IS NOT NULL ORDER BY a.name,a.user_id").all<any>()).results;
 for(const id of String(env.ADMIN_USER_IDS??'').split(',').map(s=>s.trim()).filter(Boolean))if(!rows.some(r=>r.id===id))rows.push({id,name:id===user.userId?user.displayName:id,email:id===user.userId?user.email:''});
 return {staff:rows};
}
export async function affiliateAdminOverview(financial=false){
 const state=await affiliateState(),rows=await db().batch<any>([db().prepare('SELECT affiliate_id,status,revision,user_id,invite_expires_at FROM affiliate_accounts'),db().prepare("SELECT id,entity_id,actor,operation,reason,revision,before_json,after_json,created_at FROM affiliate_events WHERE operation IN('SETTINGS','PROFILE','GROUP','MEMBERS','INVITE','ACCEPT','REVOKE','REINSTATE') ORDER BY created_at DESC,id DESC LIMIT 80")]);
 const redact=(v:any):any=>Array.isArray(v)?v.map(redact):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,value])=>[k,k==='number'&&!financial&&typeof value==='string'?'••••'+value.slice(-4):redact(value)])):v;
 return {revision:state.revision,settings:state.document.settings,groups:state.document.groups,profiles:state.document.profiles.map(p=>({...affiliateProfileView(p,financial),identity:rows[0].results.find(a=>a.affiliate_id===p.id)?{status:rows[0].results.find(a=>a.affiliate_id===p.id).status,linked:!!rows[0].results.find(a=>a.affiliate_id===p.id).user_id,revision:rows[0].results.find(a=>a.affiliate_id===p.id).revision,inviteExpiresAt:rows[0].results.find(a=>a.affiliate_id===p.id).invite_expires_at}:null})),events:rows[1].results.map(e=>({id:e.id,entityId:e.entity_id,actor:e.actor,operation:e.operation,reason:e.reason,revision:e.revision,before:redact(JSON.parse(e.before_json)),after:redact(JSON.parse(e.after_json)),createdAt:e.created_at}))};
}
async function references(document:AffiliateDocument,previous:AffiliateDocument){
 const admins=String(env.ADMIN_USER_IDS??'').split(',').map(s=>s.trim()).filter(Boolean);
 const targets=document.profiles.filter(p=>{if(p.kind!=='INTERNAL'||p.status!=='ACTIVE')return false;const old=previous.profiles.find(v=>v.id===p.id),group=document.groups.find(g=>g.id===p.groupId),oldGroup=previous.groups.find(g=>g.id===p.groupId);return !old||old.staffUserId!==p.staffUserId||old.status!=='ACTIVE'||old.groupId!==p.groupId||document.settings.enabled&&!previous.settings.enabled||group?.status==='ACTIVE'&&oldGroup?.status!=='ACTIVE';}),sql:string[]=[],args:any[]=[];
 for(const p of targets){if(admins.includes(p.staffUserId!))continue;const clause="EXISTS(SELECT 1 FROM staff_accounts a JOIN staff_roles r ON r.id=a.role_id WHERE a.user_id=? AND a.status='ACTIVE' AND r.status='ACTIVE')";if(!await db().prepare('SELECT 1 WHERE '+clause).bind(p.staffUserId).first())throw new AppError('Choose an active internal staff account.');sql.push(clause);args.push(p.staffUserId);}
 return {sql:sql.length?sql.join(' AND '):'1=1',args};
}
/** Configuration transaction only. HTTP authorization and identity/booking hooks are separate. */
export async function affiliateAdminChange(actor:string,input:any,authorization?:AuthorizationGuard,financial=false){
 affiliateSubject(actor);if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!['op','phase','revision','settings','profile','group','groupId','memberIds','reason','reviewed','previewHash','requestKey'].includes(k)))throw new AppError('Check the affiliate change.');
 if(!['SETTINGS','PROFILE','GROUP','MEMBERS'].includes(input.op)||!['PREVIEW','APPLY'].includes(input.phase)||!Number.isSafeInteger(input.revision)||input.revision<0||input.revision>=1000000000000)throw new AppError('Check the affiliate change.');
 const fields:Record<string,string[]>={SETTINGS:['settings'],PROFILE:['profile'],GROUP:['group','memberIds'],MEMBERS:['groupId','memberIds']};if(Object.keys(input).some(k=>!['op','phase','revision','reason','reviewed','previewHash','requestKey',...fields[input.op]].includes(k)))throw new AppError('Affiliate operations cannot mix unrelated fields.');
 const op=input.op,expected=input.revision,apply=input.phase==='APPLY',key=apply?bounded(input.requestKey,120,8):'',reason=apply?bounded(input.reason,1000,2):'',payload=Object.fromEntries(Object.entries(input).filter(([k])=>!['phase','requestKey','previewHash','reason','reviewed'].includes(k))),fingerprint=apply?await digest(affiliateCanonical({...payload,reason,reviewed:input.reviewed})):'';
 if(apply&&input.reviewed!==true)throw new AppError('Confirm the affiliate before and after review.');
 const replay=async()=>{if(!apply)return null;const row=await db().prepare('SELECT fingerprint,revision FROM affiliate_events WHERE actor=? AND request_key=?').bind(actor,key).first<any>();if(!row)return null;await authorizedBatch(db(),[db().prepare('SELECT 1')],authorization);if(row.fingerprint!==fingerprint)throw new AppError('This affiliate request key was used with different values.',409);return {revision:(await affiliateState()).revision,appliedRevision:row.revision,replayed:true};};
 const prior=await replay();if(prior)return prior;
 const state=await affiliateState();if(state.revision!==expected)throw new AppError('Affiliate settings changed. Review again.',409);
 let document:AffiliateDocument=structuredClone(state.document),entityId='global',before:any,after:any;
 const project=(p:any)=>p?affiliateProfileView(p,financial):null;
 if(op==='SETTINGS'){before=document.settings;after=normalize(()=>affiliateSettings(input.settings));document.settings=after;}
 if(op==='PROFILE'){
  entityId=normalize(()=>affiliateId(input.profile?.id));const old=document.profiles.find(p=>p.id===entityId),raw={...input.profile};
  if(!financial){if(raw.receivingAccounts!==undefined&&JSON.stringify(raw.receivingAccounts)!=='[]')throw new AppError('Financial access is required to edit receiving accounts.',403);raw.receivingAccounts=old?.receivingAccounts??[];}
  const profile=normalize(()=>affiliateProfile(raw)),identity=await db().prepare('SELECT user_id,invite_hash FROM affiliate_accounts WHERE affiliate_id=?').bind(entityId).first<any>();
  if(old)normalize(()=>assertAffiliateEdit(old,profile,!!(identity?.user_id||identity?.invite_hash)));
  before=project(old);after=project(profile);document.profiles=[...document.profiles.filter(p=>p.id!==entityId),profile];
 }
 if(op==='GROUP'){
  const group=normalize(()=>affiliateGroup(input.group));entityId=group.id;before={group:document.groups.find(g=>g.id===entityId)??null,memberIds:document.profiles.filter(p=>p.groupId===entityId).map(p=>p.id)};
  document.groups=[...document.groups.filter(g=>g.id!==entityId),group];if(input.memberIds!==undefined)document=normalize(()=>assignAffiliateMembers(document,entityId,input.memberIds));
  after={group,memberIds:document.profiles.filter(p=>p.groupId===entityId).map(p=>p.id)};
 }
 if(op==='MEMBERS'){entityId=normalize(()=>affiliateId(input.groupId));before=document.profiles.filter(p=>p.groupId===entityId).map(p=>p.id);document=normalize(()=>assignAffiliateMembers(document,entityId,input.memberIds));after=document.profiles.filter(p=>p.groupId===entityId).map(p=>p.id);}
 document=normalize(()=>affiliateDocument(document));const referenceGuard=await references(document,state.document);
 const changed=JSON.stringify(affiliateCanonical(state.document))!==JSON.stringify(affiliateCanonical(document)),previewHash=await digest(affiliateCanonical({op,entityId,revision:expected,before:state.document,after:document}));
 if(!apply)return {preview:{op,entityId,revision:expected,before,after,changed,previewHash}};
 if(input.previewHash!==previewHash)throw new AppError('The affiliate preview changed. Review again.',409);if(!changed)return {revision:expected,changed:false};
 const marker=crypto.randomUUID(),next=expected+1;
 try{await authorizedBatch(db(),[db().prepare("INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN COALESCE((SELECT revision FROM affiliate_state WHERE id='global'),0)=? AND "+referenceGuard.sql+' THEN 1 ELSE 0 END').bind(marker,expected,...referenceGuard.args),db().prepare("INSERT INTO affiliate_state(id,document,revision,updated_at) VALUES('global',?,?,?) ON CONFLICT(id) DO UPDATE SET document=excluded.document,revision=excluded.revision,updated_at=excluded.updated_at").bind(JSON.stringify(document),next,Date.now()),db().prepare('INSERT INTO affiliate_events(id,entity_id,actor,request_key,fingerprint,operation,reason,revision,before_json,after_json,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),entityId,actor,key,fingerprint,op,reason,next,JSON.stringify(before),JSON.stringify(after),Date.now()),db().prepare('DELETE FROM mutation_guards WHERE id=?').bind(marker)],authorization);}catch(e){const resolved=await replay();if(resolved)return resolved;if(String(e).includes('mutation_guard_valid'))throw new AppError('Affiliate settings, staff references or permissions changed. Review again.',409);throw e;}
 return {revision:next,appliedRevision:next,changed:true};
}
