'use client';
import {useState} from 'react';
import {useI18n} from './i18n';
import {useAdminPermissions} from './admin-permissions';
import {adminReadIdentity,useAdminRead} from './admin-read';
import {AdminAccessMessage} from './admin-access-denied';
import DateInput from './date-input';
import {jobKinds,jobStates,jobMonitorSchema,type JobFilters,type JobMonitorResult} from '@/lib/job-monitor-core';
import {jobMonitorText,jobMonitorProblem,type JobMonitorMessage} from '@/lib/job-monitor-messages';
import '@/app/job-monitor.css';
type Props={onOpenBooking:(booking:any)=>void;onOpenOrder:(id:string)=>void;onOpenExport:(id:string)=>void};
const initial=():JobFilters=>({kind:'ALL',state:'ATTENTION',from:'',to:'',q:'',page:1});
export default function JobMonitor(props:Props){const {user,can}=useAdminPermissions();return user?.id&&can('operations.read')&&can('bookings.read')?<JobMonitorView key={adminReadIdentity(user)} {...props}/>:<AdminAccessMessage/>;}
export function JobMonitorView({onOpenBooking,onOpenOrder,onOpenExport}:Props){
 const {locale}=useI18n(),{user}=useAdminPermissions(),J=(key:JobMonitorMessage,values:unknown[]=[])=>jobMonitorText(locale,key,values),[draft,setDraft]=useState(initial),[applied,setApplied]=useState(initial),query=new URLSearchParams(Object.entries(applied).map(([k,v])=>[k,String(v)]));
 const read=useAdminRead<JobMonitorResult>('/api/admin/job-monitor?'+query,'job-monitor'),data=read.data?.schema===jobMonitorSchema&&read.data.viewerSubject===user?.id?read.data:null,dirty=JSON.stringify(draft)!==JSON.stringify(applied);
 const stamp=(n:number)=>n?new Date(n).toLocaleString(locale,{timeZone:'Asia/Seoul'}):'—';
 const fields=(patch:Partial<JobFilters>)=>setDraft(v=>({...v,...patch,page:1})),move=(delta:number)=>{setApplied(v=>({...v,page:v.page+delta}));setDraft(v=>({...v,page:applied.page+delta}));};
 return <section className="job-monitor"><div className="page-heading"><div><h1>{J('title')}</h1><p>{J('intro')}</p></div><button type="button" className="button secondary" disabled={read.loading} onClick={()=>void read.load()}>{J('refresh')}</button></div>
 <p className="alert">{J('notice')}</p><form className="job-monitor-filters" onSubmit={e=>{e.preventDefault();setApplied({...draft,page:1});setDraft(v=>({...v,page:1}));if(!dirty)void read.load();}}>
 <label>{J('kind')}<select value={draft.kind} onChange={e=>fields({kind:e.target.value as JobFilters['kind']})}><option value="ALL">{J('ALL')}</option>{(data?.allowedKinds??jobKinds).map(k=><option key={k} value={k}>{J(k)}</option>)}</select></label>
 <label>{J('state')}<select value={draft.state} onChange={e=>fields({state:e.target.value as JobFilters['state']})}>{['ATTENTION','ALL',...jobStates].map(s=><option key={s} value={s}>{J(s as JobMonitorMessage)}</option>)}</select></label>
 <label>{J('search')}<input maxLength={100} value={draft.q} onChange={e=>fields({q:e.target.value})}/></label><div className="date-field">{J('from')}<DateInput aria-label={J('from')} value={draft.from} onValueChange={from=>fields({from})}/></div><div className="date-field">{J('to')}<DateInput aria-label={J('to')} value={draft.to} onValueChange={to=>fields({to})}/></div>
 <div className="job-monitor-actions"><button className="button" disabled={read.loading}>{J('apply')}</button><button type="button" className="button secondary" disabled={read.loading} onClick={()=>{const next=initial();setDraft(next);setApplied(next)}}>{J('reset')}</button></div></form>
 {dirty&&<p role="status">{J('dirty')}</p>}{read.error&&<p className="alert error" role="alert">{jobMonitorProblem(locale,read.error)}</p>}{read.loading&&<p role="status">{J('loading')}</p>}
 {data&&<><p>{J('asOf',[stamp(data.asOf)])}</p>{!data.allowedKinds.length?<p>{J('noKinds')}</p>:<><div className="job-monitor-counts">{jobStates.map(s=><article key={s}><span>{J(s)}</span><strong>{data.counts[s].toLocaleString(locale)}</strong></article>)}</div><p>{J('summary',[data.total.toLocaleString(locale),data.page.toLocaleString(locale)])}</p>
 <div className="table-scroll"><table><thead><tr>{['kind','jobId','reference','state','created','updated','attempts','open'].map(k=><th key={k}>{J(k as JobMonitorMessage)}</th>)}</tr></thead><tbody>{data.rows.map(row=><tr key={row.kind+':'+row.id}><td>{J(row.kind)}</td><td><code>{row.id}</code></td><td>{row.reference||'—'}</td><td><span className={'job-state job-state-'+row.state.toLowerCase()}>{J(row.state)}</span>{row.hasError&&<small>{J('error')}</small>}</td><td>{stamp(row.createdAt)}</td><td>{stamp(row.updatedAt)}</td><td>{row.kind==='EMAIL'?'—':row.attempts.toLocaleString(locale)}</td><td>{!row.targetId?<span>{J('unavailable')}</span>:<button type="button" className="text-link" disabled={read.loading} onClick={()=>{if(read.isCurrent(read.scope)){if(row.kind==='EXPORT')onOpenExport(row.id);else if(row.kind==='ORDER_DOCUMENT')onOpenOrder(row.targetId!);else onOpenBooking({id:row.targetId,reference:row.reference});}}}>{J(row.kind==='EXPORT'?'openExports':row.kind==='ORDER_DOCUMENT'?'openOrder':'openBooking')}</button>}</td></tr>)}</tbody></table>{!data.rows.length&&<p>{J('empty')}</p>}</div>
 <div className="job-monitor-actions"><button type="button" className="button secondary" disabled={read.loading||dirty||data.page<=1} onClick={()=>move(-1)}>{J('previous')}</button><span>{data.page} / {Math.max(1,data.totalPages)}</span><button type="button" className="button secondary" disabled={read.loading||dirty||data.page>=data.totalPages} onClick={()=>move(1)}>{J('next')}</button></div></>}</>}
 </section>;
}
