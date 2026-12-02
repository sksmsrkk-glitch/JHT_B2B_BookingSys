'use client';
import {visibleTicketCategories,ticketCount} from '@/lib/package-operations';
import {useCallback,useEffect,useRef,useState} from 'react';
import {useI18n} from './i18n';
import {useAdminPermissions} from './admin-permissions';
import {request} from '@/lib/client';
import {supplierTicketText} from '@/lib/supplier-ticket-messages';
import {PackageOperationsSummary} from './package-operations';
import '@/app/supplier-tickets.css';
export default function BookingSupplierTickets({bookingId,refreshKey=''}:{bookingId:string;refreshKey?:string}){
 const {locale}=useI18n(),{user}=useAdminPermissions(),s=(key:string)=>supplierTicketText(locale,key),[stored,setStored]=useState<any>(null),[error,setError]=useState(false),seq=useRef(0),subject=useRef(user?.id);subject.current=user?.id;const data=stored?.subject===user?.id?stored:null;
 const load=useCallback(async()=>{const n=++seq.current,who=subject.current;try{const d=await request('/api/bookings/supplier-tickets?'+new URLSearchParams({bookingId}));if(n===seq.current&&who===subject.current){setStored({...d,subject:who});setError(false)}}catch{if(n===seq.current&&who===subject.current){setStored(null);setError(true)}}},[bookingId]);
 useEffect(()=>{setStored(null);setError(false);load();const sync=()=>{if(document.visibilityState==='visible')load()},timer=setInterval(sync,15000);window.addEventListener('focus',sync);document.addEventListener('visibilitychange',sync);return()=>{seq.current++;clearInterval(timer);window.removeEventListener('focus',sync);document.removeEventListener('visibilitychange',sync)}},[load,user?.id,refreshKey]);
 return <section className="supplier-ticket-panel"><div className="st-actions"><h3>{s('customerTitle')}</h3><button className="text-link" onClick={load}>{s('refresh')}</button></div>{error?<p role="alert">{s('error')}</p>:!data?<p>{s('loading')}</p>:<><SupplierPackageSupply supply={data.packageSupply}/>{(!data.packageSupply||data.packageSupply.phase==='ISSUED'||data.allocations.length>0)&&<SupplierTicketAllocations allocations={data.allocations}/>}</>}</section>
}

export function SupplierPackageSupply({supply}:{supply?:any}){const {locale}=useI18n(),s=(key:string)=>supplierTicketText(locale,key);if(!supply)return null;return <div className="supplier-package-status"><PackageOperationsSummary operations={supply.operations}/><p role="status"><strong>{s(supply.phase==='HELD'?'packageHeld':supply.phase==='ISSUED'?'packageIssued':supply.phase==='REVIEW'?'packageReview':'none')}</strong></p>{supply.phase==='HELD'&&<p>{s('heldHelp')}</p>}{supply.phase==='REVIEW'&&<p className="alert">{s('supplyReviewHelp')}</p>}{['HELD','ISSUED'].includes(supply.phase)&&<p>{s('total')}: {supply.quantity} · {visibleTicketCategories(supply.paxCounts).map(k=><span key={k}>{s(k)} {ticketCount(supply.paxCounts,k)} · </span>)}</p>}</div>}

export function SupplierTicketAllocations({allocations}:{allocations:any[]}){const {locale}=useI18n(),s=(key:string)=>supplierTicketText(locale,key);return !allocations.length?<p>{s('none')}</p>:<><p>{s('disclosure')}</p>{allocations.map((a:any)=><article key={a.id}><h4>{a.templateName}</h4><p>{a.supplierName}</p>{!a.current?<p className="alert">{s('review')}</p>:a.items.map((i:any)=><div className="st-credential" key={i.id}><strong>{s(i.category)}</strong><code>{i.code??i.mask}</code><span>{s('valid')}: {new Date(i.validFrom).toLocaleString(locale,{timeZone:i.timezone})} — {new Date(i.validUntil).toLocaleString(locale,{timeZone:i.timezone})} · {i.timezone}</span>{Date.now()>=i.validUntil?<b>{s('expired')}</b>:Date.now()<i.validFrom?<b>{s('upcoming')}</b>:null}</div>)}</article>)}</>}
