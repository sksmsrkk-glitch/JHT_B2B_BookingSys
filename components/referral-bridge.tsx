'use client';
import {useEffect,useState} from 'react';
import {useI18n} from './i18n';
import {captureReferralFromUrl} from '@/lib/referral-client';

export default function ReferralBridge({user}:{user:{id:string}|null|undefined}){
 const {t}=useI18n(),[error,setError]=useState(false),[unavailable,setUnavailable]=useState(false),[retry,setRetry]=useState(0);
 useEffect(()=>{let alive=true;setError(false);(async()=>{
  const result=await captureReferralFromUrl();if(alive)setUnavailable(result.hadReferral&&!result.captured);
  if(user?.id){const response=await fetch('/api/affiliates/referral',{method:'POST',headers:{'Content-Type':'application/json','X-JHT-Subject':user.id},body:JSON.stringify({op:'claim',requestKey:crypto.randomUUID()}),signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('Claim failed.');}
 })().catch(()=>{if(alive)setError(true)});return()=>{alive=false};},[user?.id,retry]);
 if(error)return <div className="alert error" role="alert">{t('추천 정보를 확인하지 못했습니다. 다시 시도해 주세요.')} <button type="button" className="text-link" onClick={()=>setRetry(n=>n+1)}>{t('다시 불러오기')}</button></div>;
 return unavailable?<div className="cm-notice" role="status">{t('이 추천 링크는 만료되었거나 사용할 수 없습니다.')}</div>:null;
}
