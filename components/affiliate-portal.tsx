'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {request} from '@/lib/client';
import {consumeAffiliateInvitation} from '@/lib/affiliate-portal-client';
import type {AffiliateRule} from '@/lib/affiliate-types';
import {useI18n,LanguageSwitcher} from './i18n';
import {Brand} from './shared';
import AffiliateFinanceBoard,{AffiliateMoney} from './affiliate-finance-board';

type User={id:string;email:string;isStaff:boolean};
type Me={kind:'NONE'}|{kind:'EXTERNAL';profile:{name:string;loginName:string;code:string;currency:string};group:{name:string;rule:AffiliateRule}|null;referralsEnabled:boolean};
type Invitation={profile:{name:string;loginName:string;currency:string};expiresAt:number};
const problem=(e:any)=>e.status===401?'로그인이 변경되었습니다. 다시 로그인한 뒤 원래 초대 링크를 열어 주세요.':e.status===403?'현재 계정으로 제휴자 포털을 이용할 수 없습니다. 초대 이메일과 계정 상태를 담당자에게 확인해 주세요.':e.status===409?'초대가 만료되었거나 변경되었습니다. 담당자에게 새 초대 링크를 요청해 주세요.':'제휴자 정보를 확인하지 못했습니다. 다시 불러와 주세요.';

export function AffiliateRuleLabel({rule}:{rule?:AffiliateRule|null}){const {t,locale}=useI18n();if(!rule)return <>{t('지정된 그룹 없음')}</>;return <>{t(rule.kind==='PERCENT'?'쿠폰 적용 후 예약 금액':'예약 수량당 정액')} · {rule.kind==='AMOUNT'?<AffiliateMoney minor={rule.amountMinor} currency={rule.currency}/>:new Intl.NumberFormat(locale,{style:'percent',maximumFractionDigits:2}).format(rule.basisPoints/10000)}</>;}

export default function AffiliatePortal(){
 const {t,locale}=useI18n(),[user,setUser]=useState<User|null>(null),[me,setMe]=useState<Me|null>(null),[invitation,setInvitation]=useState<Invitation|null>(null),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[reviewed,setReviewed]=useState(false),[uncertain,setUncertain]=useState(false),[origin,setOrigin]=useState('');
 const identity=useRef<string|null>(null),epoch=useRef(0),initialized=useRef(false),secret=useRef<string|null>(null),invalid=useRef(false),acceptance=useRef<{owner:string;token:string;requestKey:string}|null>(null),inflight=useRef(false);
 const load=useCallback(async()=>{
  const turn=++epoch.current;setLoading(true);setError('');setMe(null);setInvitation(null);setReviewed(false);setNotice('');
  try{
   const session=await request<{user:User|null}>('/api/session');if(turn!==epoch.current)return;
   const next=session.user?.id??null;if(identity.current!==null&&identity.current!==next){secret.current=null;acceptance.current=null;setUncertain(false);}identity.current=next;setUser(session.user);
   if(!session.user)return;
   const own=await request<Me>('/api/affiliates/me',undefined,undefined,session.user.id);if(turn!==epoch.current)return;setMe(own);
   if(secret.current){const preview=await request<Invitation>('/api/affiliates/invitation',{op:'preview',token:secret.current},undefined,session.user.id);if(turn!==epoch.current)return;setInvitation(preview);}
   else if(invalid.current)setError('초대 링크 형식을 확인해 주세요. 원래 초대 링크를 다시 열어 주세요.');
  }catch(e:any){if(turn===epoch.current)setError(problem(e));}finally{if(turn===epoch.current)setLoading(false);}
 },[]);
 useEffect(()=>{if(!initialized.current){const consumed=consumeAffiliateInvitation();secret.current=consumed.token;invalid.current=consumed.invalid;initialized.current=true;setOrigin(window.location.origin);}void load();const refresh=()=>{if(!inflight.current&&!acceptance.current)void load();};window.addEventListener('focus',refresh);return()=>{epoch.current++;window.removeEventListener('focus',refresh);};},[load]);
 const accept=async()=>{
  if(inflight.current||!user||!secret.current||(!reviewed&&!acceptance.current))return;
  const owner=user.id,turn=epoch.current,job=acceptance.current??{owner,token:secret.current,requestKey:crypto.randomUUID()};if(job.owner!==owner)return;
  acceptance.current=job;inflight.current=true;setBusy(true);setError('');setUncertain(false);
  try{
   const result=await request<{accepted:boolean}>('/api/affiliates/invitation',{op:'accept',token:job.token,requestKey:job.requestKey,reviewed:true},undefined,owner);
   if(turn!==epoch.current||identity.current!==owner)return;
   if(!result.accepted){secret.current=null;acceptance.current=null;setInvitation(null);setError('초대가 만료되었거나 변경되었습니다. 담당자에게 새 초대 링크를 요청해 주세요.');return;}
   secret.current=null;acceptance.current=null;setInvitation(null);await load();if(identity.current===owner)setNotice('제휴자 계정이 연결되었습니다.');
  }catch(e:any){if(turn!==epoch.current)return;if(!e.status||e.status>=500){setUncertain(true);setError('초대 수락 결과를 확인하지 못했습니다. 같은 요청으로 다시 확인해 주세요.');}else{acceptance.current=null;setError(problem(e));}}
  finally{inflight.current=false;setBusy(false);}
 };
 const external=me?.kind==='EXTERNAL'?me:null,active=!!external?.referralsEnabled&&!!external?.group,promotion=external&&origin?origin+'/?'+new URLSearchParams({ref:external.profile.code,lang:locale}):'';
 const copy=async()=>{try{await navigator.clipboard.writeText(promotion);setNotice('복사했습니다.');}catch{setNotice('추천 링크를 선택해 복사해 주세요.');}};
 const rule=external?.group?.rule;
 return <><header className="header"><div className="header-inner"><Brand/><LanguageSwitcher/><a href={'/?lang='+locale}>{t('상품 둘러보기')}</a></div></header><main className="portal-page affiliate-portal">
  <div className="page-heading"><div><h1>{t('제휴자 포털')}</h1><p>{t('내 추천 링크와 수수료 기준을 확인하세요.')}</p></div><button type="button" className="button secondary" disabled={loading||busy||uncertain} onClick={()=>void load()}>{t('새로고침')}</button></div>
  {loading&&<p role="status">{t('제휴자 정보를 불러오는 중입니다.')}</p>}
  {error&&<div className="alert error" role="alert">{t(error)}</div>}{notice&&<div className="cm-notice" role="status">{t(notice)}</div>}
  {!loading&&!user&&<section className="portal-card"><h2>{t('제휴자 로그인')}</h2><p>{t('초대받은 이메일의 계정으로 로그인한 뒤 원래 초대 링크를 다시 열어 주세요.')}</p><a className="button" target="_top" href={'/signin-with-chatgpt?return_to='+encodeURIComponent('/affiliate?lang='+locale)}>{t('로그인')}</a></section>}
  {!loading&&user&&<p className="affiliate-owner">{t('로그인한 계정')}: {user.email}</p>}
  {!loading&&invitation&&<section className="portal-card"><h2>{t('제휴자 초대 수락')}</h2><dl className="affiliate-details"><dt>{t('이름')}</dt><dd>{invitation.profile.name}</dd><dt>{t('계정명')}</dt><dd>{invitation.profile.loginName}</dd><dt>{t('정산 통화')}</dt><dd>{invitation.profile.currency}</dd><dt>{t('초대 만료')}</dt><dd>{new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short'}).format(invitation.expiresAt)}</dd></dl><p>{t('이 초대는 제휴자 계정만 연결합니다. 예약·정산은 별도의 업체 승인이 필요합니다.')}</p><label className="cm-check"><input type="checkbox" checked={reviewed} disabled={busy||uncertain} onChange={e=>setReviewed(e.target.checked)}/>{t('표시된 제휴자와 로그인 계정을 확인했습니다.')}</label><button type="button" className="button" disabled={busy||(!reviewed&&!uncertain)} onClick={()=>void accept()}>{t(busy?'처리 중…':uncertain?'초대 수락 결과 다시 확인':'초대 수락')}</button></section>}
  {!loading&&user&&me?.kind==='NONE'&&!invitation&&!error&&<section className="portal-card"><h2>{t('연결된 제휴자 계정이 없습니다.')}</h2><p>{t('담당자에게 제휴자 초대를 요청하고 원래 초대 링크를 열어 주세요.')}</p></section>}
  {!loading&&external&&<><section className="portal-card"><h2>{external.profile.name}</h2><dl className="affiliate-details"><dt>{t('계정명')}</dt><dd>{external.profile.loginName}</dd><dt>{t('정산 통화')}</dt><dd>{external.profile.currency}</dd><dt>{t('수수료 그룹')}</dt><dd>{external.group?.name??t('지정된 그룹 없음')}</dd><dt>{t('수수료 기준')}</dt><dd><AffiliateRuleLabel rule={rule}/></dd></dl><p>{t('추천 수수료는 예약 확정 후 담당자 검토를 거쳐 지급됩니다. 예약 변경·취소에 따라 달라질 수 있습니다.')}</p></section><section className="portal-card"><h2>{t('내 추천 링크')}</h2>{active?<><p>{t('이 링크로 방문한 고객의 유효한 예약이 추천 내역에 연결됩니다.')}</p><label>{t('내 추천 링크')}<input type="url" readOnly value={promotion} onFocus={e=>e.currentTarget.select()}/></label><button type="button" className="button" disabled={!promotion} onClick={()=>void copy()}>{t('추천 링크 복사')}</button></>:<p role="status">{t('현재 추천 링크가 비활성 상태입니다. 담당자에게 확인해 주세요.')}</p>}</section></>}
  {!loading&&external&&user&&<AffiliateFinanceBoard key={user.id} user={user} external/>}
 </main></>;
}
