'use client';
import {useEffect,useState} from 'react';
import {useI18n} from './i18n';
import BookingSearchFields from './booking-search-fields';
import {bookingSearchCopy,bookingSearchValue} from '@/lib/booking-search-copy';
import type {Permission} from '@/lib/permissions';
type Props={value:Record<string,string>;onApply:(value:Record<string,string>)=>void;can?:(permission:Permission)=>boolean;staff?:boolean;disabled?:boolean;partnerFinance?:boolean};
export default function BookingSearchForm({value,onApply,can,staff=false,disabled=false,partnerFinance=false}:Props){
 const {locale}=useI18n(),S=bookingSearchCopy(locale),[draft,setDraft]=useState(()=>({...value}));
 const appliedKey=JSON.stringify(value);useEffect(()=>setDraft({...value}),[appliedKey]);
 const applied=Object.entries(value).filter(([key,v])=>v&&!(key==='referenceMatch'&&v==='CONTAINS'));
 return <form className="booking-list-search" onSubmit={e=>{e.preventDefault();onApply({...draft})}}><fieldset disabled={disabled}><div className="booking-list-search-main"><label><span>{S.search}</span><input aria-label={S.search} maxLength={100} value={draft.q??''} onChange={e=>setDraft({...draft,q:e.target.value})}/></label><button type="submit" className="button">{S.apply}</button><button type="button" className="button secondary" onClick={()=>{setDraft({q:''});onApply({q:''})}}>{S.reset}</button></div><BookingSearchFields value={draft} onChange={setDraft} can={can} staff={staff} partnerFinance={partnerFinance}/></fieldset>{applied.length>0&&<div className="booking-search-applied"><strong>{S.applied}</strong><ul>{applied.map(([key,v])=><li key={key}>{key==='q'?S.search:S[key as keyof typeof S]??key}: {bookingSearchValue(locale,key,v)}</li>)}</ul></div>}</form>;
}
