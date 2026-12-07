'use client';
import {useEffect,useRef,useState} from 'react';
import {useI18n} from './i18n';
import {useAdminPermissions} from './admin-permissions';
import {adminReadIdentity} from './admin-read';
import {AdminAccessMessage} from './admin-access-denied';
import DateInput from './date-input';
import {request} from '@/lib/client';
import {defaultCashFilters,type CashFilters,type CashRow} from '@/lib/cash-movements-core';
import {cashCopy,cashError} from '@/lib/cash-movements-copy';
import {minorText} from '@/lib/procurement-types';
import {statisticsMessage,statisticsNumber,statisticsStamp} from '@/lib/statistics-locale';
import '@/app/cash-movements.css';

export default function CashMovements(){
 const {user,can}=useAdminPermissions();
 return user?.id&&can('statistics.financial.read')?<CashMovementsView key={adminReadIdentity(user)} subject={user.id}/>:<AdminAccessMessage/>;
}
export function CashMovementsView({subject}:{subject:string}){
 const {locale}=useI18n(),c=cashCopy(locale),[form,setForm]=useState(defaultCashFilters),[data,setData]=useState<any>(null),[applied,setApplied]=useState<CashFilters|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState<{scope:object;message:string}|null>(null);
 const lease=useRef({subject,locale,epoch:0});if(lease.current.subject!==subject||lease.current.locale!==locale)lease.current={subject,locale,epoch:lease.current.epoch+1};
 const scope=lease.current,alive=useRef(true),ticket=useRef(0),dirty=!!applied&&JSON.stringify(form)!==JSON.stringify(applied),visible=data?.scope===scope?data:null;
 useEffect(()=>{alive.current=true;setData(null);setApplied(null);setError(null);setBusy(false);return()=>{alive.current=false;ticket.current++}},[subject,locale]);
 const valid=(n:number)=>alive.current&&lease.current===scope&&ticket.current===n;
 const change=(key:keyof CashFilters,value:string)=>{ticket.current++;setBusy(false);setForm(f=>({...f,[key]:value}));};
 const load=async(page=1)=>{const n=++ticket.current;setBusy(true);setError(null);try{const result=await request('/api/admin/statistics/cash?'+new URLSearchParams({...form,page:String(page),locale}),undefined,undefined,subject);if(valid(n)){setData({...result,scope});setApplied({...form})}}catch(e:any){if(valid(n)){setData(null);setError({scope,message:e.message||c.failure})}}finally{if(valid(n))setBusy(false)}};
 const csv=async()=>{if(!applied||dirty||!visible)return;const n=++ticket.current;setBusy(true);setError(null);try{const r=await fetch('/api/admin/statistics/cash?'+new URLSearchParams({...applied,locale,format:'csv'}),{credentials:'same-origin',headers:{'X-JHT-Subject':subject}});if(!valid(n))return;if(!r.ok){let message=c.downloadFailure;try{message=((await r.json()) as any).error||message}catch{}throw Error(message)}const blob=await r.blob();if(!valid(n))return;const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=r.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1]??'JHT-cash-movements.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}catch(e:any){if(valid(n))setError({scope,message:e.message||c.failure})}finally{if(valid(n))setBusy(false)}};
 const num=(n:number)=>statisticsNumber(locale,n),time=(n:number)=>n?statisticsStamp(locale,n):c.unknownTime;
 return <section className="cash-report"><h3>{c.title}</h3><p>{c.help}</p><div className="cash-filters">
 {(['from','to'] as const).map(k=><div key={k}><label>{c[k]}</label><DateInput aria-label={c[k]} value={form[k]} min="1900-01-01" max="9998-12-31" disabled={form.basis==='UNDATED'} onValueChange={v=>change(k,v)}/></div>)}
 {([['basis',['OCCURRED','RECORDED','UNDATED']],['party',['ALL','CUSTOMER','SUPPLIER','OTHER']],['state',['ACTIVE','ALL','VOIDED']]] as const).map(([k,options])=><label key={k}>{c[k]}<select value={form[k]} onChange={e=>change(k,e.target.value)}>{options.map(o=><option key={o} value={o}>{c[o]}</option>)}</select></label>)}
 <label>{c.q}<input value={form.q} maxLength={150} onChange={e=>change('q',e.target.value)}/></label></div>
 <div className="cash-actions"><button type="button" className="button" disabled={busy} onClick={()=>load()}>{busy?c.loading:c.search}</button><button type="button" className="button secondary" disabled={busy||!visible||dirty} onClick={csv}>{c.csv}</button></div>
 {error?.scope===scope&&<p role="alert">{statisticsMessage(locale,cashError(locale,error.message),[])}</p>}{dirty&&<p role="status">{c.dirty}</p>}
 {visible&&<><div className="cash-totals">{(['inflow','outflow','net','balance','excluded'] as const).map(k=><div key={k}><span>{c[k]}</span><strong>{num(visible.summary[k==='excluded'?'voided':k])}</strong></div>)}</div><p>{c.count}: {num(visible.total)} · {c.asOf}: {time(visible.asOf)}</p><p>{c.unknown}: {num(visible.diagnostics.unknownActual)} · {c.undated}: {num(visible.diagnostics.undated)}</p>
 <div className="cash-table"><table><thead><tr>{(['reference','counterparty','effect','amount','krw','occurred','recorded','original','state','channel'] as const).map(k=><th key={k}>{c[k]}</th>)}</tr></thead><tbody>{visible.rows.map((r:CashRow)=><tr key={r.source}><td>{r.reference}<small>{r.product}</small><small>{r.source}</small></td><td>{r.counterparty}</td><td>{c[r.effect as keyof typeof c]??r.effect}</td><td>{minorText(r.sourceMinor,r.currency)} {r.currency}</td><td>{num(r.amountKrw)}</td><td>{time(r.occurredAt)}</td><td>{time(r.createdAt)}</td><td>{r.occurredOn}<small>{r.timezone}</small></td><td>{r.voidedAt?c.VOIDED:c.ACTIVE}</td><td>{c[r.channel as 'OFFLINE'|'ACCOUNT_BALANCE']}</td></tr>)}</tbody></table></div>{!visible.rows.length&&<p>{c.empty}</p>}<div className="cash-actions"><button className="button secondary" disabled={busy||dirty||visible.page<=1} onClick={()=>load(visible.page-1)}>{c.previous}</button><span>{num(visible.page)} / {num(visible.pages)}</span><button className="button secondary" disabled={busy||dirty||visible.page>=visible.pages} onClick={()=>load(visible.page+1)}>{c.next}</button></div></>}
 </section>;
}
export function CashReportLauncher(){const {locale}=useI18n(),[open,setOpen]=useState(false);return <details className="cash-launcher" onToggle={e=>setOpen(e.currentTarget.open)}><summary>{cashCopy(locale).title}</summary>{open&&<CashMovements/>}</details>}
