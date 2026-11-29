'use client';
import '@/app/welcome-boards.css';
import {useEffect,useRef,useState} from 'react';
import {request} from '@/lib/client';
import {welcomeServices,type WelcomeService} from '@/lib/welcome-board-core';
import {welcomeTextLabel as label} from '@/lib/welcome-board-messages';
import {useAdminPermissions} from './admin-permissions';
import {useI18n} from './i18n';
export default function BookingWelcomeBoard({bookingId,refreshKey}:{bookingId:string;refreshKey:string}){
 const {locale}=useI18n(),{user}=useAdminPermissions(),t=(key:Parameters<typeof label>[1])=>label(locale,key),[open,setOpen]=useState(false),[service,setService]=useState<WelcomeService>('PICKUP'),[data,setData]=useState<any>(null),[selected,setSelected]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');const ticket=useRef(0);
 useEffect(()=>{if(!open||!user?.id)return;const current=++ticket.current;setBusy(true);setData(null);setError('');request('/api/bookings/welcome-board?'+new URLSearchParams({mode:'choices',bookingId,service}),undefined,undefined,user.id).then(d=>{if(current===ticket.current){setData(d);setSelected(d.chooseTemplate&&d.templates.length>1?'':d.defaultId);}}).catch(e=>{if(current===ticket.current)setError(e.message)}).finally(()=>{if(current===ticket.current)setBusy(false)});return()=>{ticket.current++;};},[open,service,bookingId,user?.id,refreshKey]);
 const url='/api/bookings/welcome-board?'+new URLSearchParams({bookingId,service,templateId:selected});
 return <section className="booking-welcome"><button className="button secondary" type="button" onClick={()=>setOpen(v=>!v)}>{t('open')}</button>{open&&<div><p>{t('eligibility')}</p><p>{t('notice')}</p><label>{t('service')}<select value={service} onChange={e=>setService(e.target.value as WelcomeService)}>{welcomeServices.map(s=><option key={s} value={s}>{t(s)}</option>)}</select></label>{busy&&<p role="status">{t('busy')}</p>}{error&&<p role="alert" className="alert error">{error}</p>}{data&&<><label>{t('template')}<select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">{t('template')}</option>{data.templates.map((x:any)=><option key={x.id} value={x.id}>{x.name} · {x.language}</option>)}</select></label>{selected&&<div className="welcome-actions"><a className="button" href={url} download>{t('pdf')}</a><a className="button secondary" href={url+'&format=html'} target="_blank" rel="noopener noreferrer">{t('print')}</a></div>}</>}</div>}</section>;
}
