'use client';
import {useRef} from 'react';
import {request} from '@/lib/client';
import {productLifecycleText} from '@/lib/product-lifecycle-messages';
import {adminCatalogText,type AdminCatalogMessage} from '@/lib/admin-catalog-messages';
import {useI18n} from './i18n';
import {useAdminPermissions} from './admin-permissions';
import {adminReadIdentity,useAdminRead} from './admin-read';
import {useSessionScope,useSessionState} from './use-session-scope';
import RecordedForm from './recorded-form';
import {Modal} from './shared';

const endpoint='/api/admin/product-lifecycle';
export default function ProductLifecycleDialog({product,onClose,onSaved}:{product:{id:string;title:string;status:string};onClose:()=>void;onSaved:()=>void}){
 const {locale}=useI18n(),{user,can}=useAdminPermissions(),actor=String(user?.id??''),op=product.status==='DELETED'?'RESTORE':'DELETE',writable=can('catalog.write')&&can('catalog.publish'),T=(key:string)=>productLifecycleText(locale,key),S=(key:string)=>adminCatalogText(locale,key as AdminCatalogMessage);
 const scope=useSessionScope(JSON.stringify([adminReadIdentity(user),product.id,op])),[reason,setReason]=useSessionState(scope,''),[reviewed,setReviewed]=useSessionState(scope,false),[locked,setLocked]=useSessionState(scope,false),[receipt,setReceipt]=useSessionState<any>(scope,null),[cursor,setCursor]=useSessionState(scope,''),lock=useRef(false),written=useRef<any>(null);
 const preview=useAdminRead<any>(writable&&!receipt?endpoint+'?'+new URLSearchParams({mode:'PREVIEW',productId:product.id,op}):null,scope.key,d=>{if(d?.viewerSubject!==actor||d.preview?.productId!==product.id||d.preview?.op!==op||!Number.isSafeInteger(d.preview?.productRevision)||!Number.isSafeInteger(d.preview?.commerceRevision)||!/^[a-f0-9]{64}$/.test(d.preview?.previewHash))throw Error('PL_SESSION')});
 const history=useAdminRead<any>(endpoint+'?'+new URLSearchParams({mode:'HISTORY',productId:product.id,cursor}),scope.key,d=>{if(d?.viewerSubject!==actor||d.productId!==product.id||!Array.isArray(d.history))throw Error('PL_SESSION')});
 const p=preview.data,busy=locked||preview.loading||history.loading,close=()=>{if(scope.isCurrent()&&!lock.current&&!preview.loading&&!history.loading)onClose()};
 return <Modal label={T(writable?op:'history')} onClose={close}><div className="product-lifecycle-dialog"><h2>{T(writable?op:'history')}</h2><p><strong>{product.title}</strong><br/>{product.id}</p><p>{T('retained')}</p>
 {preview.error&&<p role="alert" className="alert error">{T(preview.error)}</p>}{preview.loading&&<p role="status">{T('loading')}</p>}
 {receipt?<p role="status">{T('saved')} · {S(receipt.status)} · {receipt.eventId}</p>:p?.preview&&writable&&<RecordedForm key={scope.key} label={T(op)} externalBusy={preview.loading} submitDisabled={!reviewed||reason.trim().length<2} onLock={v=>{if(scope.isCurrent()){lock.current=v;setLocked(v)}}} build={()=>{if(!scope.isCurrent()||!writable||!p.preview)throw Error('PL_SESSION');written.current={owner:scope.owner,preview:p.preview};return {path:endpoint,body:{op,productId:product.id,productRevision:p.preview.productRevision,commerceRevision:p.preview.commerceRevision,previewHash:p.preview.previewHash,reviewed,reason}}}} onSuccess={async(_response,submitted)=>{
  if(!scope.isCurrent()||written.current?.owner!==scope.owner)throw Error('PL_SESSION');
  // GET-only readback after an accepted POST. RecordedForm never re-sends an
  // accepted write when a later history read fails.
  if(!submitted||submitted.subject!==actor||submitted.body.productId!==product.id)throw Error('PL_SESSION');
  const current=await request(endpoint+'?'+new URLSearchParams({mode:'OPERATION',requestKey:submitted.body.requestKey}),undefined,undefined,actor);if(!scope.isCurrent()||current.viewerSubject!==actor||current.requestKey!==submitted.body.requestKey)throw Error('PL_SESSION');
  const event=current.operation?.state==='COMMITTED'?current.operation.result:null;
  if(!event||event.productId!==product.id||event.operation!==op||event.productRevision!==written.current.preview.productRevision+1||event.commerceRevision!==written.current.preview.commerceRevision+1||event.requestKey!==submitted.body.requestKey||event.status!==written.current.preview.afterStatus)throw Error('PL_CHANGED');
  setReceipt({status:event.status,eventId:event.eventId});setCursor('');void history.load();onSaved();
 }}><dl><div><dt>{S('status')}</dt><dd>{S(p.preview.beforeStatus)} → {S(p.preview.afterStatus)}</dd></div><div><dt>{T('bookings')}</dt><dd>{p.preview.bookings}</dd></div><div><dt>{T('active')}</dt><dd>{p.preview.activeBookings}</dd></div></dl><label>{T('reason')}<textarea maxLength={500} value={reason} onChange={e=>{if(!lock.current)setReason(e.target.value)}} required/></label><label className="check-label"><input type="checkbox" checked={reviewed} onChange={e=>{if(!lock.current)setReviewed(e.target.checked)}}/>{T('reviewed')}</label></RecordedForm>}
 {!receipt&&writable&&<button type="button" className="button secondary" disabled={busy} onClick={()=>{setReviewed(false);void preview.load()}}>{T('reload')}</button>}
 <h3>{T('history')}</h3>{history.error&&<p role="alert" className="alert error">{T(history.error)}</p>}{history.loading?<p role="status">{T('loading')}</p>:history.data&&<><ul>{history.data.history.map((e:any)=><li key={e.id}><strong>{T(e.operation)}</strong> · {S(e.from_status)} → {S(e.to_status)}<p>{e.reason}</p><small>{e.actor} · {new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Seoul'}).format(e.created_at)}</small></li>)}</ul>{!history.data.history.length&&<p>{T('empty')}</p>}{history.data.nextCursor&&<button type="button" className="button secondary" disabled={busy} onClick={()=>setCursor(history.data.nextCursor)}>{T('more')}</button>}</>}
 <button type="button" className="button secondary" disabled={busy} onClick={close}>{T('close')}</button></div></Modal>;
}
