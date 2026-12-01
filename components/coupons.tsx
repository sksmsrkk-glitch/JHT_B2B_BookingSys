'use client';
import {useEffect,useId,useState} from 'react';
import {request,money} from '@/lib/client';
import {useI18n} from './i18n';
import '@/app/coupons.css';
export function CouponInput({value,onChange,disabled=false}:{value:string;onChange:(value:string)=>void;disabled?:boolean}){
 const {t}=useI18n(),id=useId(),[enabled,setEnabled]=useState(false);
 useEffect(()=>{let alive=true;const refresh=()=>{request('/api/products/coupons').then(d=>{if(alive)setEnabled(d.enabled===true)}).catch(()=>{if(alive)setEnabled(false)})};refresh();window.addEventListener('focus',refresh);return()=>{alive=false;window.removeEventListener('focus',refresh)}},[]);
 if(!enabled&&!value)return null;
 return <div className="coupon-input"><label htmlFor={id}>{t('Coupon code')}</label><input id={id} value={value} disabled={disabled} maxLength={8} autoComplete="off" autoCapitalize="none" spellCheck={false} onChange={e=>onChange(e.target.value)} aria-describedby={id+'-hint'}/><p id={id+'-hint'}>{t('One coupon per order. Codes are case-sensitive.')}</p>{!enabled&&<p role="status">{t('Coupons are currently unavailable. Clear the code or recalculate.')}</p>}<p>{t('Coupon use remains consumed after cancellation or refund.')}</p></div>;
}
export function CouponSummary({snapshot,coupon}:{snapshot?:any;coupon?:any}){
 const {t,locale}=useI18n(),c=coupon??snapshot?.coupon;if(!c||c.discountKrw<=0)return null;
 return <section className="coupon-summary"><h4>{t('Coupon discount')}</h4><p>{c.names?.[locale]??c.name} · <bdi>{c.code}</bdi></p><dl><dt>{t('Before coupon')}</dt><dd>{money(c.beforeKrw,undefined,locale)}</dd><dt>{t('Coupon discount')}</dt><dd>−{money(c.discountKrw,undefined,locale)}</dd></dl>{c.amendmentPolicy&&<p>{t('The original allocated coupon discount is retained when this booking changes.')}</p>}</section>;
}
