'use client';
import {useEffect,useRef,useState} from 'react';
import {useI18n} from './i18n';
import {money,request} from '@/lib/client';
import {cancellationLabels,openCancellationStates} from '@/lib/cancellation-types';
import {cancellationPolicyProblem,cancellationPolicyText,cancellationPolicyActor,type CancellationPolicyKey} from '@/lib/cancellation-policy-messages';
import CancellationPolicySummary from './cancellation-policy-summary';
type Intent={path:string;body:any;signature:string;subject:string};
export default function CancellationPanel({booking:b,requests,capabilities:cap,onResult,subject}:{booking:any;requests:any[];capabilities:any;onResult:(d:any)=>void;subject:string}){
 const {t,locale}=useI18n(),P=(key:CancellationPolicyKey)=>cancellationPolicyText(locale,key);
 const [pending,setPending]=useState<any>(null),[reason,setReason]=useState(''),[fee,setFee]=useState('0'),[supplier,setSupplier]=useState(''),[overrideReason,setOverrideReason]=useState(''),[reviewed,setReviewed]=useState(false),[policyReviewed,setPolicyReviewed]=useState(false),[agreed,setAgreed]=useState<string[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[uncertain,setUncertain]=useState<Intent|null>(null),[readNotice,setReadNotice]=useState(false);
 const [quote,setQuote]=useState<any>(null),[quoteBusy,setQuoteBusy]=useState(false),[quoteUnknown,setQuoteUnknown]=useState(false),[clock,setClock]=useState(Date.now());
 const alive=useRef(true),locked=useRef(false),previewLocked=useRef(false),ticket=useRef(0),previewIntent=useRef<{key:string;version:number}|null>(null),lastIntent=useRef<Intent|null>(null),current=useRef({b,subject});current.current={b,subject};
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;ticket.current++;}},[]);
 useEffect(()=>{if(!quote)return;const timer=setTimeout(()=>setClock(Date.now()),Math.max(1,Math.min(2147483647,quote.expiresAt-Date.now()+1)));return()=>clearTimeout(timer);},[quote]);
 const open=requests.find(r=>openCancellationStates.includes(r.status)),selected=requests.find(r=>r.id===pending?.id),allowed=pending?.op==='create'?cap?.requestCancel:pending?.op==='decline'?cap?.reviewCancellation:cap?.priceCancellation,stale=!!pending&&(!allowed||pending.version!==b.statusVersion||!!pending.id&&selected?.revision!==pending.revision),expired=!!quote&&(quote.expired||quote.expiresAt<=Math.max(clock,Date.now())),covered=quote?.estimate?.bookingId===b.id&&quote.estimate.bookingVersion===pending?.version;
 const quoteReady=!!quote&&covered&&!expired&&!stale,estimate=selected?.policyEstimate,overrideNeeded=pending?.op==='propose'&&estimate?.amount!==null&&typeof estimate?.amount==='number'&&Number(fee)!==estimate.amount;
 const disabled=busy||quoteBusy||!!uncertain||!subject;
 async function fetchQuote(retry=false){
  if(previewLocked.current||locked.current||uncertain||!subject)return;previewLocked.current=true;setQuoteBusy(true);setPolicyReviewed(false);setError('');setReadNotice(false);
  const who=subject,bookingId=b.id,version=b.statusVersion,n=++ticket.current;
  if(!retry||!previewIntent.current||previewIntent.current.version!==version)previewIntent.current={key:crypto.randomUUID(),version};
  const intent=previewIntent.current;setPending((p:any)=>p?.op==='create'?{...p,version}:p);
  try{const data=await request('/api/bookings/cancellation',{op:'preview',bookingId,expectedVersion:version,requestKey:intent.key},undefined,who);if(!alive.current||n!==ticket.current||current.current.subject!==who||current.current.b.id!==bookingId)return;if(data.viewerSubject!==who||current.current.b.statusVersion!==version)throw Object.assign(new Error('CPE_SOURCE'),{status:409});setQuote(data.quote);setClock(Date.now());setQuoteUnknown(false);}
  catch(e:any){if(alive.current&&n===ticket.current){setQuote(null);setQuoteUnknown(!e.status||e.status>=500);setError(!e.status||e.status>=500?'CPE_UNCERTAIN':e.message);}}
  finally{previewLocked.current=false;if(alive.current&&n===ticket.current)setQuoteBusy(false);}
 }
 function choose(op:string,r?:any){if(disabled||previewLocked.current||locked.current)return;setPending({op,id:r?.id,revision:r?.revision,version:b.statusVersion});setReason('');setFee(String(r?.fee??0));setSupplier(r?.supplierResult??'');setOverrideReason('');setReviewed(false);setPolicyReviewed(false);setError('');setReadNotice(false);setQuote(null);setQuoteUnknown(false);previewIntent.current=null;lastIntent.current=null;if(op==='create')void fetchQuote();}
 async function execute(path:string,body:any,frozen?:Intent){
  if(locked.current||previewLocked.current||!subject||uncertain&&!frozen)return;locked.current=true;setBusy(true);setError('');setReadNotice(false);
  const signature=JSON.stringify({path,body,subject}),intent=frozen??(lastIntent.current?.signature===signature?lastIntent.current:{path,body:{...body,requestKey:crypto.randomUUID()},signature,subject});lastIntent.current=intent;
  try{const data=await request(intent.path,intent.body,undefined,intent.subject);if(!alive.current||current.current.subject!==intent.subject)return;if(data.viewerSubject!==intent.subject)throw new Error('CPE_SESSION');onResult(data);setPending(null);setQuote(null);setUncertain(null);lastIntent.current=null;}
  catch(e:any){if(alive.current){const unknown=!e.status||e.status>=500;setUncertain(unknown?intent:null);setError(unknown?'CPE_UNCERTAIN':e.message);}}
  finally{locked.current=false;if(alive.current)setBusy(false);}
 }
 async function readCurrent(){if(busy||quoteBusy||!subject)return;setError('');try{const data=await request('/api/bookings/detail?bookingId='+encodeURIComponent(b.id),undefined,undefined,subject);if(alive.current&&current.current.subject===subject){onResult(data);setReadNotice(true);}}catch(e:any){if(alive.current)setError(e.message);}}
 function submit(e:React.FormEvent){e.preventDefault();if(!pending||stale||disabled)return;
  if(pending.op==='create'){if(!quoteReady||!policyReviewed){setError('CPE_REVIEW');return;}void execute('/api/bookings/cancellation',{op:'create',bookingId:b.id,expectedVersion:pending.version,reason,quoteId:quote.id,policyReviewed:true});return;}
  if(pending.op==='propose'&&(!fee.trim()||!Number.isSafeInteger(Number(fee))||Number(fee)<0||Number(fee)>b.total)){setError('CPE_INPUT');return;}
  if(overrideNeeded&&overrideReason.trim().length<2){setError('CPE_OVERRIDE');return;}
  void execute('/api/admin/cancellations',{op:pending.op,requestId:pending.id,revision:pending.revision,reason,...(pending.op==='propose'?{fee:Number(fee),supplierResult:supplier,reviewed,...(overrideNeeded?{policyOverrideReason:overrideReason}:{})}:pending.op==='approve'?{reviewed}:{})});
 }
 const label=(op:string)=>t(op==='create'?'취소 요청 접수':op==='propose'?'취소료·조건 제안':op==='approve'?'최종 취소 승인':'요청 거절');
 return <section className="cancellation-panel"><h4>{t('취소 요청')}</h4><p>{t('요청만으로 예약과 재고는 변경되지 않습니다.')}</p>
  {error&&<div className="alert error" role="alert">{error==='CPE_UNCERTAIN'?P('uncertain'):cancellationPolicyProblem(locale,error)??t(error)}</div>}
  {readNotice&&<p role="status">{P('resultRead')}</p>}
  {uncertain&&<div className="portal-card"><p>{P('uncertain')}</p><button type="button" className="button secondary" disabled={busy} onClick={()=>void execute(uncertain.path,uncertain.body,uncertain)}>{P('retry')}</button><button type="button" className="button secondary" disabled={busy} onClick={()=>void readCurrent()}>{P('readCurrent')}</button></div>}
  {error&&!uncertain&&<button type="button" className="text-link" disabled={busy||quoteBusy} onClick={()=>void readCurrent()}>{P('readCurrent')}</button>}
  {cap?.requestCancel&&!open&&['REQUESTED','CONFIRMED'].includes(b.status)&&!pending&&<button type="button" className="button secondary" disabled={disabled} onClick={()=>choose('create')}>{label('create')}</button>}
  {requests.map(r=><article className="portal-card" key={r.id}><strong>{t(cancellationLabels[r.status])}</strong><small>{new Date(r.updatedAt).toLocaleString(locale,{timeZone:'Asia/Seoul'})}</small><p>{r.reason}</p><CancellationPolicySummary estimate={r.policyEstimate??null}/>{r.fee!==null&&<p>{t('제안된 취소료')} <strong>{money(r.fee,undefined,locale)}</strong></p>}{r.reviewReason&&<p>{t(r.reviewReason)}</p>}{r.supplierResult&&<p>{t('공급사 검토 결과')}: {r.supplierResult}</p>}
   {cap?.requestCancel&&r.status==='AWAITING_CONSENT'&&<><label className="check-label"><input type="checkbox" disabled={disabled} checked={agreed.includes(r.id+':'+r.revision)} onChange={e=>setAgreed(a=>e.target.checked?[...a,r.id+':'+r.revision]:a.filter(id=>id!==r.id+':'+r.revision))}/><span>{t('제안된 취소료와 처리 조건에 동의합니다.')}</span></label><button type="button" className="button secondary" disabled={disabled||!agreed.includes(r.id+':'+r.revision)} onClick={()=>void execute('/api/bookings/cancellation',{op:'accept',requestId:r.id,revision:r.revision,agreed:true})}>{t('취소료 동의')}</button></>}
   <div className="reservation-action-buttons">{cap?.requestCancel&&openCancellationStates.includes(r.status)&&<button type="button" className="button secondary" disabled={disabled} onClick={()=>void execute('/api/bookings/cancellation',{op:'withdraw',requestId:r.id,revision:r.revision})}>{t('요청 철회')}</button>}{cap?.reviewCancellation&&openCancellationStates.includes(r.status)&&<><button type="button" className="button secondary" disabled={disabled} onClick={()=>choose('decline',r)}>{t('요청 거절')}</button>{cap.priceCancellation&&<button type="button" className="button secondary" disabled={disabled} onClick={()=>choose('propose',r)}>{label('propose')}</button>}{cap.priceCancellation&&r.status==='CONSENTED'&&<button type="button" className="button" disabled={disabled} onClick={()=>choose('approve',r)}>{label('approve')}</button>}</>}</div>
   <details><summary>{t('요청 처리 이력')}</summary>{r.history.map((event:any)=><div key={event.id}><strong>{t(cancellationLabels[event.toStatus])}</strong><p>{new Date(event.createdAt).toLocaleString(locale,{timeZone:'Asia/Seoul'})} · {cancellationPolicyActor(locale,event.actorKind)}</p><p>{t(event.reason)}</p>{event.fee!==null&&<p>{money(event.fee,undefined,locale)}</p>}{event.policyReview?.overridden&&<p>{P('overridden')}{cap?.reviewCancellation&&event.policyReview.overrideReason&&<> · {event.policyReview.overrideReason}</>}</p>}</div>)}</details>
  </article>)}
  {pending&&<form className="reservation-decision" onSubmit={submit}><fieldset disabled={disabled}><h4>{label(pending.op)}</h4><label>{t('처리 사유')}<textarea required minLength={2} maxLength={1000} value={reason} onChange={e=>setReason(e.target.value)}/></label>
   {pending.op==='create'&&<>{quoteBusy?<p role="status">{P('loading')}</p>:quote&&<CancellationPolicySummary estimate={quote.estimate}/>}<button type="button" className="button secondary" onClick={()=>void fetchQuote(quoteUnknown)}>{P(quoteUnknown?'retry':'refresh')}</button>{expired&&<p className="alert error" role="alert">{P('expired')}</p>}<label className="check-label"><input type="checkbox" required disabled={!quoteReady} checked={policyReviewed} onChange={e=>setPolicyReviewed(e.target.checked)}/><span>{P('review')}</span></label></>}
   {pending.op==='propose'&&<><CancellationPolicySummary estimate={estimate??null}/><label>{t('제안된 취소료')} (KRW)<input type="number" min={0} max={b.total} step={1} required value={fee} onChange={e=>setFee(e.target.value)}/></label><label>{t('공급사 검토 결과')}<textarea required minLength={2} maxLength={1000} value={supplier} onChange={e=>setSupplier(e.target.value)}/></label>{overrideNeeded&&<label>{P('overrideReason')}<textarea required minLength={2} maxLength={1000} value={overrideReason} onChange={e=>setOverrideReason(e.target.value)}/><small>{P('overrideInternal')}</small></label>}</>}
   {['propose','approve'].includes(pending.op)&&<label className="check-label"><input type="checkbox" required checked={reviewed} onChange={e=>setReviewed(e.target.checked)}/><span>{t('원예약 정책·공급사 결과·취소료를 검토했습니다.')}</span></label>}
   {pending.op==='approve'&&<><CancellationPolicySummary estimate={estimate??null}/><p>{t('승인 시 재고를 반환하고 동의된 취소료를 청구액에 반영합니다. 실제 환급은 별도입니다.')} <strong>{money(selected?.fee??0,undefined,locale)}</strong></p></>}
   {stale&&<div className="alert error">{P('sourceChanged')}</div>}<div className="reservation-action-buttons"><button className="button" disabled={stale||pending.op==='create'&&(!quoteReady||!policyReviewed)} type="submit">{label(pending.op)}</button><button className="button secondary" type="button" onClick={()=>{setPending(null);setQuote(null);ticket.current++;}}>{t('돌아가기')}</button></div>
  </fieldset></form>}
 </section>;
}
