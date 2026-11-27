'use client';
import {useRef,useState} from 'react';
import {CalendarDays,Check,ClipboardList,Loader2} from 'lucide-react';
import {money,request,tomorrow} from '@/lib/client';
import type {Product} from '@/lib/catalog';
import {Landscape,Modal} from './shared';
export default function Checkout({product:p,email,onClose,onSuccess}:{product:Product;email:string;onClose:()=>void;onSuccess:(b:any)=>void}){
 const [date,setDate]=useState(tomorrow()),[quantity,setQuantity]=useState(1),[travelers,setTravelers]=useState(2),[luggage,setLuggage]=useState(0),[quote,setQuote]=useState<any>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[agreed,setAgreed]=useState(false),[name,setName]=useState(''),[mail,setMail]=useState(email),[ref,setRef]=useState(''),[note,setNote]=useState('');const key=useRef('');
 const invalidate=()=>{setQuote(null);setAgreed(false);setError('')};
 const calculate=async()=>{setBusy(true);setError('');try{const d=await request('/api/quotes',{productId:p.id,serviceDate:date,quantity:p.unit==='PERSON'?travelers:quantity,travelers,luggage});setQuote(d.quote);key.current=crypto.randomUUID()}catch(e:any){setError(e.message)}finally{setBusy(false)}};
 const submit=async(e:React.FormEvent)=>{e.preventDefault();if(!quote||!agreed)return;setBusy(true);setError('');try{const d=await request('/api/bookings',{quoteId:quote.id,contactName:name,contactEmail:mail,partnerReference:ref,note},key.current);onSuccess(d.booking)}catch(e:any){setError(e.message)}finally{setBusy(false)}};
 return <Modal onClose={onClose} label="상품 선택 및 예약 접수"><div className="checkout">
  <div className="checkout-heading"><span className="eyebrow">RESERVATION REQUEST</span><h2>{p.title}</h2><p>{p.description}</p></div>
  <div className="checkout-grid"><form onSubmit={submit}><h3><span>01</span> 여행 조건</h3>
   <div className="field-grid">
    <label>서비스 날짜<input type="date" value={date} min={tomorrow()} onChange={e=>{setDate(e.target.value);invalidate()}} required/></label>
    <label>여행자 수<input type="number" min="1" max="100" value={travelers} onChange={e=>{setTravelers(Number(e.target.value));invalidate()}} required/></label>
    {p.unit!=='PERSON'&&<label>{p.unit==='VEHICLE'?'차량 수':'그룹 수'}<input type="number" min="1" max="20" value={quantity} onChange={e=>{setQuantity(Number(e.target.value));invalidate()}} required/></label>}
    {p.unit==='VEHICLE'&&<label>수하물 수<input type="number" min="0" max="100" value={luggage} onChange={e=>{setLuggage(Number(e.target.value));invalidate()}}/></label>}
   </div>
   <button type="button" className="button secondary calculate" onClick={calculate} disabled={busy}>{busy?<Loader2 size={16} className="spin"/>:<CalendarDays size={16}/>}조건 확인·금액 계산</button>
   <h3><span>02</span> 파트너 담당자</h3><div className="field-grid">
    <label>담당자 이름<input value={name} onChange={e=>setName(e.target.value)} maxLength={80} autoComplete="name" required placeholder="이름"/></label>
    <label>안내받을 이메일<input type="email" value={mail} onChange={e=>setMail(e.target.value)} maxLength={160} autoComplete="email" required/></label>
   </div>
   <label className="full-field">파트너 예약번호 <small>선택</small><input value={ref} onChange={e=>setRef(e.target.value)} maxLength={80} placeholder="자사 참조번호"/></label>
   <label className="full-field">요청 사항 <small>선택</small><textarea value={note} onChange={e=>setNote(e.target.value)} maxLength={1000} rows={3} placeholder="픽업 위치, 서비스 언어 등 필요한 조건을 남겨 주세요."/></label>
   <label className="check-label"><input type="checkbox" checked={agreed} onChange={e=>setAgreed(e.target.checked)} disabled={!quote}/><span>상품 조건을 확인했으며, 예약 접수와 확정이 별도임에 동의합니다.</span></label>
   {error&&<div className="alert error" role="alert">{error}</div>}
   <button className="button submit" type="submit" disabled={!quote||!agreed||busy}>{busy?<Loader2 className="spin" size={18}/>:<ClipboardList size={18}/>}예약 요청 접수</button>
  </form><aside className="quote-summary"><Landscape tone={p.tone}/><div><span className="status">검토용 상품</span><h3>선택 내용</h3>
   <dl><dt>지역</dt><dd>{p.region}</dd><dt>서비스 날짜</dt><dd>{date}</dd><dt>여행자</dt><dd>{travelers}명</dd>{p.unit!=='PERSON'&&<><dt>{p.unit==='VEHICLE'?'차량':'그룹'}</dt><dd>{quantity}{p.unit==='VEHICLE'?'대':'개'}</dd></>}</dl>
   <ul>{p.includes.map(x=><li key={x}><Check size={14}/>{x}</li>)}</ul>
   <div className="quote-total"><span>요청 금액</span><strong>{quote?money(quote.total):'조건 확인 필요'}</strong>{quote&&<small>견적 유효시간: {new Date(quote.expiresAt).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'})}까지</small>}</div>
   <p className="policy-text">{p.policy}</p></div></aside></div>
 </div></Modal>;
}
