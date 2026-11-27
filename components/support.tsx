'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowRight,CheckCircle2,Loader2,MessageCircle,Send,X} from 'lucide-react';
import {request} from '@/lib/client';
export default function Support({user,aiConnected,onClose,onNotice}:{user:any;aiConnected:boolean;onClose:()=>void;onNotice:(t:string)=>void}){
 const [messages,setMessages]=useState<any[]>([{role:'assistant',content:'안녕하세요. 정호여행사 파트너 상담입니다. 상품과 예약 요청 방법을 안내하고, 필요한 문의를 OP에게 전달할 수 있습니다.'}]),[text,setText]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[handoff,setHandoff]=useState(false),[inquiry,setInquiry]=useState(''),[sent,setSent]=useState(false);const key=useRef(''),end=useRef<HTMLDivElement>(null);
 useEffect(()=>{key.current=crypto.randomUUID()},[]);
 useEffect(()=>{end.current?.scrollIntoView({block:'nearest'})},[messages,busy]);
 const ask=async(value:string)=>{if(!value.trim())return;if(!user){setError('상담하려면 파트너 로그인이 필요합니다.');return}setBusy(true);setError('');setText('');const history=messages.slice(-6);setMessages(m=>[...m,{role:'user',content:value}]);try{const d=await request('/api/chat',{message:value,history});setMessages(m=>[...m,{role:'assistant',content:d.answer,notice:d.notice}])}catch(e:any){setError(e.message)}finally{setBusy(false)}};
 const send=async()=>{setBusy(true);setError('');try{const d=await request('/api/handoff',{message:inquiry,requestKey:key.current});setSent(true);onNotice(d.message)}catch(e:any){setError(e.message)}finally{setBusy(false)}};
 return <section className="support-panel" aria-label="파트너 상담">
  <header><div className="support-icon"><MessageCircle size={22}/></div><div><h2>파트너 상담</h2><p>{aiConnected?'AI 안내 · 담당 OP 인계':'기본 안내 · AI 연결 대기'}</p></div><button className="icon-button" onClick={onClose} aria-label="상담 닫기"><X size={20}/></button></header>
  <div className="support-messages" aria-live="polite">{messages.map((m,i)=><div key={i} className={'chat-message '+m.role}><span>{m.role==='assistant'?'JH PARTNER':'나'}</span><p>{m.content}</p>{m.notice&&<small>{m.notice}</small>}</div>)}{busy&&<p className="chat-loading"><Loader2 size={15} className="spin"/>확인 중입니다.</p>}<div ref={end}/></div>
  <div className="quick-questions">{['예약 확정은 언제인가요?','공항 이동 정원 안내'].map(t=><button key={t} onClick={()=>ask(t)} disabled={busy}>{t}</button>)}</div>
  {error&&<div className="alert error" role="alert">{error}{!user&&<a href="/signin-with-chatgpt?return_to=/" target="_top">로그인</a>}</div>}
  {handoff&&<div className="handoff-form">{sent?<p><CheckCircle2 size={18}/>담당 OP 문의 목록에 접수했습니다.</p>:<><label>담당자에게 전달할 내용<textarea rows={3} maxLength={4000} value={inquiry} onChange={e=>setInquiry(e.target.value)} placeholder="예약번호, 여행 기간, 인원과 요청 사항"/></label><button className="button small" disabled={busy||inquiry.trim().length<5||!user} onClick={send}>문의 접수</button></>}</div>}
  <form className="chat-compose" onSubmit={e=>{e.preventDefault();ask(text)}}><input aria-label="상담 질문" placeholder="상품이나 예약에 대해 질문하세요" value={text} onChange={e=>setText(e.target.value)} maxLength={1500}/><button type="submit" className="icon-button" disabled={busy||!text.trim()} aria-label="질문 보내기"><Send size={19}/></button></form>
  <button className="handoff-link" onClick={()=>setHandoff(!handoff)}>담당 OP에게 문의 남기기 </button>
 </section>;
}
