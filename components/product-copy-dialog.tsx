'use client';
import {useEffect,useRef,useState} from 'react';
import {useI18n} from './i18n';
import {useAdminPermissions} from './admin-permissions';
import {Modal} from './shared';
import {request} from '@/lib/client';
import {productCopyText,productCopyProblem,type ProductCopyText} from '@/lib/product-copy-messages';
import type {CopyRequest} from '@/lib/product-copy-core';
import '@/app/product-copy.css';
type Preview={viewerSubject:string;sourceId:string;sourceHash:string;sourceRevision:number;revision:number;title:string;counts:Record<string,number>};
export default function ProductCopyDialog({sourceId,onClose,onCreated}:{sourceId:string;onClose:()=>void;onCreated:(id:string)=>void}){
 const {locale}=useI18n(),{user}=useAdminPermissions(),who=user?.id??'',scope=JSON.stringify([who,[...(user?.permissions??[])].sort(),sourceId]),T=(key:ProductCopyText)=>productCopyText(locale,key);
 const [preview,setPreview]=useState<{scope:string;data:Preview}|null>(null),[title,setTitle]=useState(''),[reviewed,setReviewed]=useState(false),[intent,setIntent]=useState<{scope:string;payload:CopyRequest}|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState<ProductCopyText|null>(null),[refresh,setRefresh]=useState(0),[created,setCreated]=useState<{scope:string;id:string}|null>(null);
 const owner=useRef(scope),generation=useRef(0),submitting=useRef(false),uncertain=useRef(false);owner.current=scope;
 const data=preview?.scope===scope?preview.data:null,pending=intent?.scope===scope?intent.payload:null,saved=created?.scope===scope?created.id:null,active=(s:string,n:number)=>owner.current===s&&generation.current===n;
 useEffect(()=>{generation.current++;submitting.current=false;uncertain.current=false;setPreview(null);setTitle('');setReviewed(false);setIntent(null);setBusy(false);setError(null);setCreated(null);return()=>{generation.current++}},[scope]);
 useEffect(()=>{if(!who)return;const s=scope,n=++generation.current;setPreview(null);setReviewed(false);setBusy(true);setError(null);request<Preview>('/api/admin/product-copy?'+new URLSearchParams({mode:'preview',sourceId}),undefined,undefined,who).then(d=>{if(active(s,n)&&d.viewerSubject===who&&d.sourceId===sourceId){setPreview({scope:s,data:d});setTitle(d.title)}}).catch(e=>{if(active(s,n))setError(productCopyProblem(e.message))}).finally(()=>{if(active(s,n))setBusy(false)});},[scope,refresh]);
 const accept=(d:any,payload:CopyRequest,s:string,n:number)=>{if(!active(s,n)||d.viewerSubject!==who||d.requestKey!==payload.requestKey)return null;const op=d.operation;if(op?.state==='NOT_FOUND')return Number.isSafeInteger(d.commerceRevision)&&d.commerceRevision>payload.revision?'FENCED' as const:'NOT_FOUND' as const;if(op?.state==='COMMITTED'&&JSON.stringify(op.request)===JSON.stringify(payload)&&typeof op.targetId==='string'&&/^p-[A-Za-z0-9_-]+$/.test(op.targetId)){setIntent(null);setCreated({scope:s,id:op.targetId});setError(null);return 'COMMITTED' as const}return null};
 const reconcile=async(payload:CopyRequest,s:string,n:number)=>accept(await request('/api/admin/product-copy?'+new URLSearchParams({mode:'operation',requestKey:payload.requestKey}),undefined,undefined,who),payload,s,n);
 const run=async(checkOnly=false)=>{
  if(submitting.current||saved)return;if(!pending&&(!data||!reviewed||!title.trim()||title.length>200)){setError('input');return}
  const s=scope,n=generation.current,payload=pending??{sourceId,sourceHash:data!.sourceHash,sourceRevision:data!.sourceRevision,revision:data!.revision,title:title.trim().normalize('NFC'),requestKey:crypto.randomUUID()};
  submitting.current=true;setBusy(true);setError(null);setIntent({scope:s,payload});
  try{const resolved=checkOnly?await reconcile(payload,s,n):accept(await request('/api/admin/product-copy',payload,undefined,who),payload,s,n);if(active(s,n)&&resolved!=='COMMITTED'){if(checkOnly&&resolved==='FENCED'){setIntent(null);setPreview(null);setReviewed(false);uncertain.current=false;setError('changed')}else{uncertain.current=true;setError('pending')}}}
  catch(e:any){if(!active(s,n))return;let resolved:ReturnType<typeof accept>=null;try{resolved=await reconcile(payload,s,n)}catch{}if(!active(s,n))return;if(resolved!=='COMMITTED'){if(resolved==='FENCED'||resolved==='NOT_FOUND'&&!uncertain.current&&[400,403,409,413,415,422].includes(e.status)){setIntent(null);setPreview(null);setReviewed(false);uncertain.current=false;setError(productCopyProblem(e.message))}else{uncertain.current=true;setError('pending')}}}
  finally{if(active(s,n)){submitting.current=false;setBusy(false)}}
 };
 const close=()=>{if(!pending&&!busy&&!submitting.current)onClose()};
 return <Modal label={T('title')} onClose={close}><section className="product-copy" data-workflow-pending={pending?'true':undefined}><h2>{T('title')}</h2><p>{T('intro')}</p>{error&&<p className="alert error" role="alert">{T(error)}</p>}{pending&&<p className="alert" role="status">{T('pending')}</p>}{saved?<><p role="status">{T('saved')}</p><button type="button" className="button" onClick={()=>onCreated(saved)}>{T('created')}</button></>:<><p className="product-copy-contract">{T('contract')}</p>{!data&&!error&&<p role="status">{T('loading')}</p>}{data&&<><dl>{Object.entries(data.counts).map(([key,count])=><div key={key}><dt>{T(key as ProductCopyText)}</dt><dd>{new Intl.NumberFormat(locale).format(count)}</dd></div>)}</dl><label>{T('name')}<input value={title} maxLength={200} disabled={!!pending||busy} onChange={e=>{setTitle(e.target.value);setReviewed(false)}}/></label><label className="product-copy-review"><input type="checkbox" checked={reviewed} disabled={!!pending||busy} onChange={e=>setReviewed(e.target.checked)}/><span>{T('review')}</span></label></>}
 <div className="product-copy-actions">{pending?<><button type="button" className="button secondary" disabled={busy} onClick={()=>void run(true)}>{T('check')}</button><button type="button" className="button" disabled={busy} onClick={()=>void run()}>{T('retry')}</button></>:<><button type="button" className="button secondary" disabled={busy} onClick={()=>setRefresh(v=>v+1)}>{T('refresh')}</button><button type="button" className="button" disabled={!data||!reviewed||busy||!title.trim()} onClick={()=>void run()}>{T('copy')}</button></>}</div></>}
 <button type="button" className="button secondary" disabled={!!pending||busy} onClick={close}>{T('close')}</button></section></Modal>;
}
