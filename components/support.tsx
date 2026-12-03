'use client';
import {useI18n} from '@/components/i18n';
import {useEffect,useRef} from 'react';
import {useSessionScope,useSessionState} from './use-session-scope';
import {ArrowRight,CheckCircle2,Loader2,MessageCircle,Send,X} from 'lucide-react';
import {request} from '@/lib/client';
const initialMessages=()=>[{role:'assistant',content:'안녕하세요. 정호여행사 파트너 상담입니다. 상품과 예약 요청 방법을 안내하고, 필요한 문의를 OP에게 전달할 수 있습니다.'}];
export default function Support({user,authorityKey,aiConnected,onClose,onNotice}:{user:any;authorityKey:string;aiConnected:boolean;onClose:()=>void;onNotice:(t:string)=>void}){const {t,locale}=useI18n(),session=useSessionScope(authorityKey);
 const [messages,setMessages]=useSessionState<any[]>(session,initialMessages),[text,setText]=useSessionState(session,''),[busy,setBusy]=useSessionState(session,false),[error,setError]=useSessionState(session,''),[handoff,setHandoff]=useSessionState(session,false),[inquiry,setInquiry]=useSessionState(session,''),[sent,setSent]=useSessionState(session,false);const key=useRef(''),end=useRef<HTMLDivElement>(null);
 useEffect(()=>{key.current=crypto.randomUUID()},[session.key]);
 useEffect(()=>{end.current?.scrollIntoView({block:'nearest'})},[messages,busy]);
 const ask=async(value:string)=>{if(!session.isCurrent()||!value.trim())return;if(!user){setError('상담하려면 파트너 로그인이 필요합니다.');return}setBusy(true);setError('');setText('');const history=messages.slice(-6);setMessages(m=>[...m,{role:'user',content:value}]);try{const d=await request('/api/chat',{message:value,history,locale},undefined,user.id);if(!session.isCurrent())return;if(d.viewerSubject!==user.id)throw Object.assign(new Error('로그인 계정이 변경되었습니다.'),{status:401});setMessages(m=>[...m,{role:'assistant',content:d.answer,notice:d.notice}])}catch(e:any){if([401,403].includes(e.status))setMessages(initialMessages());setError(e.message)}finally{setBusy(false)}};
 const send=async()=>{if(!session.isCurrent())return;setBusy(true);setError('');try{const d=await request('/api/handoff',{message:inquiry,requestKey:key.current},undefined,user.id);if(!session.isCurrent())return;setSent(true);onNotice(d.message)}catch(e:any){if([401,403].includes(e.status)){setMessages(initialMessages());setInquiry('');setHandoff(false)}setError(e.message)}finally{setBusy(false)}};
 return <section className="support-panel" aria-label={t("파트너 상담")}>
  <header><div className="support-icon"><MessageCircle size={22}/></div><div><h2>{t("파트너 상담")}</h2><p>{aiConnected?t("AI 안내 · 담당 OP 인계"):t("기본 안내 · AI 연결 대기")}</p></div><button className="icon-button" onClick={onClose} aria-label={t("상담 닫기")}><X size={20}/></button></header>
  <div className="support-messages" aria-live="polite">{messages.map((m,i)=><div key={i} className={'chat-message '+m.role}><span>{m.role==='assistant'?'JH PARTNER':t("나")}</span><p>{m.role==='assistant'?t(m.content):m.content}</p>{m.notice&&<small>{t(m.notice)}</small>}</div>)}{busy&&<p className="chat-loading"><Loader2 size={15} className="spin"/>{t("확인 중입니다.")}</p>}<div ref={end}/></div>
  <div className="quick-questions">{['예약 확정은 언제인가요?','공항 이동 정원 안내'].map(q=><button key={q} onClick={()=>ask(q)} disabled={busy}>{t(q)}</button>)}</div>
  {error&&<div className="alert error" role="alert">{t(error)}{!user&&<a href="/signin-with-chatgpt?return_to=/" target="_top">{t("로그인")}</a>}</div>}
  {handoff&&<div className="handoff-form">{sent?<p><CheckCircle2 size={18}/>{t("담당 OP 문의 목록에 접수했습니다.")}</p>:<><label>{t("담당자에게 전달할 내용")}<textarea rows={3} maxLength={4000} value={inquiry} onChange={e=>setInquiry(e.target.value)} placeholder={t("예약번호, 여행 기간, 인원과 요청 사항")}/></label><button className="button small" disabled={busy||inquiry.trim().length<5||!user} onClick={send}>{t("문의 접수")}</button></>}</div>}
  <form className="chat-compose" onSubmit={e=>{e.preventDefault();ask(text)}}><input aria-label={t("상담 질문")} placeholder={t("상품이나 예약에 대해 질문하세요")} value={text} onChange={e=>setText(e.target.value)} maxLength={1500}/><button type="submit" className="icon-button" disabled={busy||!text.trim()} aria-label={t("질문 보내기")}><Send size={19}/></button></form>
  <button className="handoff-link" onClick={()=>setHandoff(!handoff)}>{t("담당 OP에게 문의 남기기")} </button>
 </section>;
}
