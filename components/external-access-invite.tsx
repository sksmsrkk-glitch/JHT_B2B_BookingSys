'use client';
import {useEffect,useRef,useState} from 'react';
import {request} from '@/lib/client';
import {externalAccessText,externalAccessProblem} from '@/lib/external-access-messages';
import {ExternalInviteIdentity,parseExternalInvitation} from '@/lib/external-invite-client';
import {useI18n,LanguageSwitcher} from './i18n';
import {Brand} from './shared';
import '@/app/external-access.css';
type Session={user:{id:string;email:string}|null};
export function ExternalInvitationDetails({view}:{view:any}){
 const {locale}=useI18n(),T=(key:Parameters<typeof externalAccessText>[1])=>externalAccessText(locale,key),date=(n:number)=>new Intl.DateTimeFormat(locale,{timeZone:'Asia/Seoul',dateStyle:'medium',timeStyle:'short'}).format(n);
 return <section className="external-invitation-details"><p>{view.email}</p>{view.supplierName&&<p><strong>{T('supplier')}: </strong>{view.supplierName}</p>}{view.roleName&&<p><strong>{T('role')}: </strong>{view.roleName}</p>}<h2>{T('permissions')}</h2><ul>{(view.kind==='SUPPORT'?view.scopes:view.permissions).map((key:any)=><li key={key}>{T(key)}</li>)}</ul>{view.kind==='SUPPORT'&&<p>{T('readOnly')}</p>}{view.includesBookingPersonalData&&<p className="alert">{T('personalData')}</p>}{view.kind==='SUPPLIER'&&<><h2>{T('resources')}</h2><p>{T(view.resourceScope==='ALL'?'allResources':'selectedResources')}{view.resourceScope!=='ALL'?' ('+new Intl.NumberFormat(locale).format(view.resourceIds.length)+')':''}</p>{view.resources?.length>0&&<ul>{view.resources.map((r:any)=><li key={r.id}>{r.name}{r.sku?' · '+r.sku:''}</li>)}</ul>}</>}<h2>{T('window')}</h2><p>{view.startsAt?date(view.startsAt)+' – ':''}{view.expiresAt||view.accessUntil?date(view.expiresAt||view.accessUntil):T('noExpiry')}</p><small>{T('timezone')}</small></section>;
}
export function ExternalInvitationReceipt({result,now}:{result:any;now:number}){
 const {locale}=useI18n(),T=(key:Parameters<typeof externalAccessText>[1])=>externalAccessText(locale,key),date=(n:number)=>new Intl.DateTimeFormat(locale,{timeZone:'Asia/Seoul',dateStyle:'medium',timeStyle:'short'}).format(n),scheduled=Number.isSafeInteger(result.startsAt)&&result.startsAt>now,ended=Number.isSafeInteger(result.expiresAt)&&result.expiresAt<=now;
 return <>{Number.isSafeInteger(result.startsAt)&&<><h2>{T('window')}</h2><p>{date(result.startsAt)} – {date(result.expiresAt)}</p><small>{T('timezone')}</small></>}{ended?<p role="alert">{T('ended')}</p>:scheduled?<><p role="status">{T('scheduled')}</p><button className="button" disabled>{T('openPortal')}</button></>:<a className="button" href={result.returnTo}>{T('openPortal')}</a>}</>;
}
export default function ExternalAccessInvite(){
 const {locale}=useI18n(),T=(key:Parameters<typeof externalAccessText>[1])=>externalAccessText(locale,key),[session,setSession]=useState<Session|null>(null),[view,setView]=useState<any>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[reviewed,setReviewed]=useState(false),[accepted,setAccepted]=useState<any>(null),[hasSecret,setHasSecret]=useState(false);
 const identity=useRef<ExternalInviteIdentity|null>(null),inflight=useRef(false),attempt=useRef<{subject:string;proof:string;key:string}|null>(null),mounted=useRef(true);
 const [clock,setClock]=useState(Date.now());
 useEffect(()=>{if(!accepted||!Number.isSafeInteger(accepted.startsAt))return;const now=Date.now(),next=accepted.startsAt>now?accepted.startsAt:accepted.expiresAt;if(next<=now)return;const timer=setTimeout(()=>setClock(Date.now()),next-now);return()=>clearTimeout(timer);},[accepted,clock]);
 const load=async()=>{try{const current=await request<Session>('/api/session');if(!mounted.current)return;identity.current?.observe(current.user?.id??null);setSession(current);setHasSecret(!!identity.current?.secret);setView(null);setReviewed(false);setError('');}catch{if(mounted.current)setError('REQUEST_FAILED');}};
 useEffect(()=>{mounted.current=true;if(!identity.current){identity.current=new ExternalInviteIdentity(parseExternalInvitation(window.location.hash));if(window.location.hash)window.history.replaceState(null,'',window.location.pathname+window.location.search);setHasSecret(!!identity.current.secret);}void load();return()=>{mounted.current=false;};},[]);
 const operate=async(accept:boolean)=>{
  if(inflight.current)return;const guard=identity.current,subject=session?.user?.id;if(!guard?.secret||!subject)return;const epoch=guard.observe(subject);inflight.current=true;setBusy(true);setError('');
  try{
   const current=await request<Session>('/api/session');guard.observe(current.user?.id??null);if(!guard.current(subject,epoch)){setSession(current);setView(null);setReviewed(false);setHasSecret(false);throw Error('SIGN_IN_REQUIRED');}
   if(accept&&(!view||!reviewed))return;
   if(accept&&(!attempt.current||attempt.current.subject!==subject||attempt.current.proof!==view.reviewHash))attempt.current={subject,proof:view.reviewHash,key:crypto.randomUUID()};
   const result=await request('/api/external-invite',{...guard.secret,op:accept?'accept':'preview',...(accept?{reviewed:true,reviewHash:view.reviewHash,requestKey:attempt.current!.key}:{})},undefined,subject);
   if(!mounted.current||!guard.current(subject,epoch))return;
   if(accept){guard.clear();setHasSecret(false);setView(null);setClock(Date.now());setAccepted(result);}else{setView(result);setReviewed(false);}
  }catch(e:any){if(mounted.current)setError(e.message);}finally{inflight.current=false;if(mounted.current)setBusy(false);}
 };
 return <><header className="header"><div className="header-inner"><Brand/><LanguageSwitcher/></div></header><main className="external-invite"><section className="portal-card"><h1>{T(accepted?'accepted':'title')}</h1>{error&&<p className="alert error" role="alert">{externalAccessProblem(locale,error)}</p>}{accepted?<ExternalInvitationReceipt result={accepted} now={clock}/>:<><p>{T('intro')}</p>{session===null?<p role="status">{T('loading')}</p>:session.user?<><p>{T('signedIn')}: {session.user.email}</p><a className="text-link" href="/signout-with-chatgpt?return_to=/access-invite" target="_blank" rel="noopener noreferrer">{T('wrongAccount')}</a></>:<a className="button" href="/signin-with-chatgpt?return_to=/access-invite" target="_blank" rel="noopener noreferrer">{T('signIn')}</a>}<button type="button" className="button secondary" disabled={busy} onClick={()=>void load()}>{T('refresh')}</button>{hasSecret&&session?.user?<><button type="button" className="button" disabled={busy} onClick={()=>void operate(false)}>{T('preview')}</button>{view&&<><ExternalInvitationDetails view={view}/><label className="check-label"><input type="checkbox" checked={reviewed} disabled={busy} onChange={e=>setReviewed(e.target.checked)}/>{T('consent')}</label><button type="button" className="button" disabled={busy||!reviewed} onClick={()=>void operate(true)}>{T('accept')}</button></>}</>:<p>{T('reopen')}</p>}</>}<a className="text-link" href="/catalog">{T('home')}</a></section></main></>;
}
