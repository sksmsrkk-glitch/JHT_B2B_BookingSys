'use client';
import {useState} from 'react';
import type {ReactNode} from 'react';
import {ChevronDown,ShieldCheck} from 'lucide-react';
import {useI18n} from './i18n';
import {visibleAdminMenu} from '@/lib/admin-menu';
import {adminMenuText} from '@/lib/admin-menu-messages';
import {productGroups} from '@/lib/product-discovery';
import {catalogSearchText} from '@/lib/catalog-search-messages';
import type {Permission} from '@/lib/permissions';
import '@/app/admin-navigation.css';
export default function AdminSidebar({section,bookingGroup,can,label,onNavigate,inquiriesCount}:{section:string;bookingGroup:string;can:(p:Permission)=>boolean;label:(id:string)=>ReactNode;onNavigate:(id:string,group?:string)=>void;inquiriesCount:number}){
 const {locale,t}=useI18n(),groups=visibleAdminMenu(can),[opened,setOpened]=useState<Record<string,boolean>>({});
 return <aside className="sidebar admin-sidebar"><nav aria-label={adminMenuText(locale,'navigation')}>{groups.map(group=>{const active=group.sections.some(id=>id===section),open=opened[group.id]??active;return <section className="admin-menu-group" key={group.id}><button className="admin-menu-heading" aria-expanded={open} aria-controls={'admin-menu-'+group.id} onClick={()=>setOpened(v=>({...v,[group.id]:!open}))}>{adminMenuText(locale,group.id)}<ChevronDown size={16} className={open?'expanded':''}/></button><div id={'admin-menu-'+group.id} hidden={!open}>{group.sections.map(id=><div key={id}><button data-admin-section={id} className={'admin-menu-item'+(section===id&&(id!=='bookings'||!bookingGroup)?' chosen':'')} aria-current={section===id&&(id!=='bookings'||!bookingGroup)?'page':undefined} onClick={()=>onNavigate(id)}>{id==='inquiries'?adminMenuText(locale,'inquiries'):label(id)}{id==='inquiries'&&inquiriesCount>0&&<b>{inquiriesCount}</b>}</button>{id==='bookings'&&<details className="admin-menu-types" open={section==='bookings'&&!!bookingGroup}><summary>{adminMenuText(locale,'byType')}</summary>{[...productGroups,'UNCLASSIFIED'].map(kind=><button key={kind} data-booking-group={kind} className={'admin-menu-item'+(section==='bookings'&&bookingGroup===kind?' chosen':'')} aria-current={section==='bookings'&&bookingGroup===kind?'page':undefined} onClick={()=>onNavigate('bookings',kind)}>{catalogSearchText(locale,kind==='UNCLASSIFIED'?'unclassified':kind as typeof productGroups[number])}</button>)}</details>}</div>)}</div></section>})}</nav><div className="sidebar-note"><ShieldCheck size={20}/><p>{t('운영 검토 환경')}<small>{t('예약 접수와 운영 조회를')}<br/>{t('같은 데이터로 연결합니다.')}</small></p></div></aside>;
}
