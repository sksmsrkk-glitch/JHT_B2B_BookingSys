'use client';
import {createContext,useCallback,useContext,useEffect,useRef,useState} from 'react';
import type {SitePublicBody} from '@/lib/site-content-projection';
import {siteContentText} from '@/lib/site-content-messages';
import {useI18n} from './i18n';
type State={body:SitePublicBody|null;loading:boolean;failed:boolean;reload:()=>void};
const Context=createContext<State>({body:null,loading:false,failed:false,reload:()=>{}});
export const useSitePresentation=()=>useContext(Context);
export function SitePresentationPreview({body,children}:{body:SitePublicBody;children:React.ReactNode}){return <Context.Provider value={{body,loading:false,failed:false,reload:()=>{}}}>{children}</Context.Provider>;}
export function SitePresentationProvider({children}:{children:React.ReactNode}){
 const {locale}=useI18n(),[surface,setSurface]=useState<'DESKTOP'|'MOBILE'>('DESKTOP'),[body,setBody]=useState<SitePublicBody|null>(null),[loading,setLoading]=useState(true),[failed,setFailed]=useState(false),[nonce,setNonce]=useState(0),ticket=useRef(0),controller=useRef<AbortController|null>(null),reload=useCallback(()=>setNonce(v=>v+1),[]);
 useEffect(()=>{const query=window.matchMedia('(max-width:760px)'),sync=()=>setSurface(query.matches?'MOBILE':'DESKTOP');sync();query.addEventListener('change',sync);return()=>query.removeEventListener('change',sync);},[]);
 useEffect(()=>{let active=true;setBody(null);const load=async()=>{const request=++ticket.current;controller.current?.abort();const abort=new AbortController();controller.current=abort;setLoading(true);const path=window.location.pathname,slug=/^\/pages\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/.exec(path)?.[1];try{const response=await fetch('/api/site-content?'+new URLSearchParams({locale,surface,...(slug?{slug}:{})}),{signal:abort.signal,cache:'no-store'});if(!response.ok)throw Error('content');const next=await response.json() as SitePublicBody;if(active&&request===ticket.current){setBody(next);setFailed(false);}}catch{if(active&&request===ticket.current&&!abort.signal.aborted){setBody(null);setFailed(true);}}finally{if(active&&request===ticket.current)setLoading(false);}};void load();const sync=()=>{if(document.visibilityState==='visible')void load();},timer=setInterval(sync,15000);window.addEventListener('focus',sync);document.addEventListener('visibilitychange',sync);window.addEventListener('jht:site-content-changed',sync);return()=>{active=false;ticket.current++;controller.current?.abort();clearInterval(timer);window.removeEventListener('focus',sync);document.removeEventListener('visibilitychange',sync);window.removeEventListener('jht:site-content-changed',sync);};},[locale,surface,nonce]);
 useEffect(()=>{if(!body?.nextChangeAt)return;const wait=Math.max(10,Math.min(2147483647,body.nextChangeAt-body.asOf));const timer=setTimeout(reload,wait);return()=>clearTimeout(timer);},[body?.nextChangeAt,body?.asOf,reload]);
 useEffect(()=>{document.title=body?.page?.title||body?.portal.title||'Jung Ho Travel · Partner Desk';document.querySelector('meta[name="description"]')?.setAttribute('content',siteContentText(locale,'description'));for(const link of document.querySelectorAll<HTMLLinkElement>('link[rel="icon"],link[rel="shortcut icon"]'))link.href=body?.portal.faviconUrl||'/favicon.svg?v=jht-035';},[body,locale]);
 return <Context.Provider value={{body,loading,failed,reload}}>{children}</Context.Provider>;
}
