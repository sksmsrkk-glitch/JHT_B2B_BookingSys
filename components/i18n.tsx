'use client';
import {createContext,useCallback,useContext,useEffect,useState} from 'react';
import {isLocale,locales,translateText,type Locale} from '@/lib/i18n-data';
import {voucherKnownProblem} from '@/lib/voucher-template-messages';
import {cancellationPolicyProblem} from '@/lib/cancellation-policy-messages';
const portalText=(s:string,locale:Locale)=>cancellationPolicyProblem(locale,s)??voucherKnownProblem(locale,s)??translateText(s,locale);
const Context=createContext({locale:'en' as Locale,t:(s:string)=>portalText(s,'en'),setLocale:(_s:Locale)=>{}});
export function I18nProvider({children}:{children:React.ReactNode}){const [locale,setValue]=useState<Locale>('en');useEffect(()=>{const restore=()=>{const saved=new URLSearchParams(window.location.search).get('lang')||localStorage.getItem('jht.locale')||'en';if(isLocale(saved)){setValue(saved);localStorage.setItem('jht.locale',saved)}};restore();window.addEventListener('popstate',restore);return()=>window.removeEventListener('popstate',restore)},[]);const setLocale=useCallback((v:Locale)=>{setValue(v);localStorage.setItem('jht.locale',v);const url=new URL(window.location.href);url.searchParams.set('lang',v);window.history.replaceState(null,'',url.pathname+url.search+url.hash)},[]);useEffect(()=>{document.documentElement.lang=locale},[locale]);const t=useCallback((s:string)=>portalText(s,locale),[locale]);return <Context.Provider value={{locale,t,setLocale}}>{children}</Context.Provider>}
export const useI18n=()=>useContext(Context);
/** Localized staff previews must not change the global page language or preference. */
export function I18nPreview({locale,children}:{locale:Locale;children:React.ReactNode}){return <Context.Provider value={{locale,t:(s:string)=>portalText(s,locale),setLocale:()=>{}}}>{children}</Context.Provider>;}
export function LanguageSwitcher(){const {locale,setLocale,t}=useI18n();return <label className="language-switcher"><span>{t('언어')}</span><select aria-label="Language" value={locale} onChange={e=>{if(isLocale(e.target.value))setLocale(e.target.value)}}>{locales.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></label>}
