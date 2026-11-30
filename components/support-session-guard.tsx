'use client';
import {useEffect,useState} from 'react';
import {useI18n,LanguageSwitcher} from './i18n';
import {Brand} from './shared';
import {supportSessionText} from '@/lib/external-access-navigation';
export default function SupportSessionGuard({grant,children}:{grant?:{id:string;expiresAt:number};children:React.ReactNode}){
 const {locale,t}=useI18n(),[blocked,setBlocked]=useState(false);
 useEffect(()=>{setBlocked(false);if(!grant)return;let active=true;const check=async()=>{try{const r=await fetch('/api/session'),s:any=await r.json();if(active&&(!r.ok||s.user?.supportGrant?.id!==grant.id||s.user.supportGrant.expiresAt<=Date.now()))setBlocked(true);}catch{if(active)setBlocked(true);}},timer=setTimeout(()=>setBlocked(true),Math.max(0,grant.expiresAt-Date.now()));window.addEventListener('focus',check);return()=>{active=false;clearTimeout(timer);window.removeEventListener('focus',check);};},[grant?.id,grant?.expiresAt]);
 if(grant&&(blocked||grant.expiresAt<=Date.now()))return <><header className="header"><div className="header-inner"><Brand/><LanguageSwitcher/></div></header><main className="access-denied"><h1>{supportSessionText(locale,true)}</h1><a className="button" href="/catalog">{t('상품 둘러보기')}</a></main></>;
 return <>{grant&&<p className="alert" role="status">{supportSessionText(locale,false)} {new Intl.DateTimeFormat(locale,{timeZone:'Asia/Seoul',dateStyle:'medium',timeStyle:'short'}).format(grant.expiresAt)} · Asia/Seoul</p>}{children}</>;
}
