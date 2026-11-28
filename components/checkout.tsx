'use client';
import {useEffect,useRef,useState} from 'react';
import {CalendarDays,Check,ClipboardList,Loader2} from 'lucide-react';
import {money,request,tomorrow} from '@/lib/client';
import type {Product} from '@/lib/catalog';
import {Landscape,Modal} from './shared';
import SellingCheckout from './selling-checkout';
export default function Checkout(props:{product:Product;email:string;onClose:()=>void;onSuccess:(b:any)=>void}){return props.product.sellingModel?.enabled?<SellingCheckout {...props}/>:<LegacyCheckout {...props}/>}
function LegacyCheckout({product:p,email,onClose,onSuccess}:{product:Product;email:string;onClose:()=>void;onSuccess:(b:any)=>void}){
 const [date,setDate]=useState(tomorrow()),[quantity,setQuantity]=useState(1),[travelers,setTravelers]=useState(2),[luggage,setLuggage]=useState(0),[quote,setQuote]=useState<any>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[agreed,setAgreed]=useState(false),[name,setName]=useState(''),[mail,setMail]=useState(email),[ref,setRef]=useState(''),[note,setNote]=useState('');const key=useRef('');
 const [availability,setAvailability]=useState<any>(null),[loadingDates,setLoadingDates]=useState(false);
 useEffect(()=>{if(!date)return;let active=true,ticket=0;setLoadingDates(true);setAvailability(null);const [y,m]=date.slice(0,7).split('-').map(Number),q=new URLSearchParams({productId:p.id,from:date.slice(0,7)+'-01',to:new Date(Date.UTC(y,m,0)).toISOString().slice(0,10)});const sync=()=>{if(document.visibilityState!=='visible')return;const current=++ticket;request('/api/availability?'+q).then(d=>{if(active&&current===ticket)setAvailability(d)}).catch(e=>{if(active&&current===ticket)setError(e.message)}).finally(()=>{if(active&&current===ticket)setLoadingDates(false)})};sync();const timer=setInterval(sync,15000);window.addEventListener('focus',sync);document.addEventListener('visibilitychange',sync);return()=>{active=false;clearInterval(timer);window.removeEventListener('focus',sync);document.removeEventListener('visibilitychange',sync)}},[p.id,date.slice(0,7)]);
 const chosen=availability?.days.find((d:any)=>d.date===date);
 const invalidate=()=>{setQuote(null);setAgreed(false);setError('')};
 const calculate=async()=>{setBusy(true);setError('');try{const d=await request('/api/quotes',{productId:p.id,serviceDate:date,quantity:p.unit==='PERSON'?travelers:quantity,travelers,luggage});setQuote(d.quote);key.current=crypto.randomUUID()}catch(e:any){setError(e.message)}finally{setBusy(false)}};
 const submit=async(e:React.FormEvent)=>{e.preventDefault();if(!quote||!agreed)return;setBusy(true);setError('');try{const d=await request('/api/bookings',{quoteId:quote.id,contactName:name,contactEmail:mail,partnerReference:ref,note},key.current);onSuccess(d.booking)}catch(e:any){setError(e.message)}finally{setBusy(false)}};
 return <Modal onClose={onClose} label="상품 선택 및 예약 접수"><div className="checkout">
  <div className="checkout-heading"><span className="eyebrow">RESERVATION REQUEST</span><h2>{p.title}</h2><p>{p.subtitle}</p></div>
  <details className="cm-product-information"><summary>상품 설명·일정·미디어 보기</summary><div className="cm-public-media">{p.media?.map(m=>m.kind==='image'?<img key={m.id} src={m.url} alt={m.alt}/>:<video key={m.id} src={m.url} controls preload="metadata"/>)}{p.videoUrl&&<a className="text-link" href={p.videoUrl} target="_blank" rel="noopener noreferrer">상품 소개 동영상 열기</a>}</div><p>{p.description}</p>{p.meetingPoint&&<><h4>미팅·픽업</h4><p>{p.meetingPoint}</p></>}<h4>포함 사항</h4><p>{p.includes.join('\n')}</p>{!!p.excludes?.length&&<><h4>불포함 사항</h4><p>{p.excludes.join('\n')}</p></>}<h4>예약 정책</h4><p>{p.policy}</p></details>
  <div className="checkout-grid"><form onSubmit={submit}><h3><span>01</span> 여행 조건</h3>
   <div className="field-grid">
    <label>서비스 날짜<input type="date" value={date} onChange={e=>{setDate(e.target.value);invalidate()}} required/></label>
    <label>여행자 수<input type="number" min="1" max="100" value={travelers} onChange={e=>{setTravelers(Number(e.target.value));invalidate()}} required/></label>
    {p.unit!=='PERSON'&&<label>{p.unit==='VEHICLE'?'차량 수':'그룹 수'}<input type="number" min="1" max="20" value={quantity} onChange={e=>{setQuantity(Number(e.target.value));invalidate()}} required/></label>}
    {p.unit==='VEHICLE'&&<label>수하물 수<input type="number" min="0" max="100" value={luggage} onChange={e=>{setLuggage(Number(e.target.value));invalidate()}}/></label>}
   </div>
   <div className="cm-booking-availability">{loadingDates?'운영일을 확인하고 있습니다.':chosen?.available?`선택일 잔여 ${chosen.remaining}${p.unit==='PERSON'?'명':p.unit==='VEHICLE'?'대':'그룹'} · ${money(chosen.price??0,p.currency)} / 단위`:chosen?.blackout?'Black-out · 판매 중지일입니다.':chosen?.configured?'선택일 재고가 소진되었거나 판매 기간이 아닙니다.':'선택일의 요금·재고가 아직 등록되지 않았습니다.'}</div>
   <details className="cm-booking-date-list"><summary>{date.slice(0,7)} 판매 가능 날짜 보기</summary><div>{availability?.days.map((d:any)=><button key={d.date} type="button" disabled={!d.available} aria-pressed={d.date===date} onClick={()=>{setDate(d.date);invalidate()}}><strong>{Number(d.date.slice(-2))}</strong><small>{d.blackout?'휴무':d.available?'잔여 '+d.remaining:'마감'}</small></button>)}</div></details>
   <button type="button" className="button secondary calculate" onClick={calculate} disabled={busy||loadingDates||!chosen?.available}>{busy?<Loader2 size={16} className="spin"/>:<CalendarDays size={16}/>}조건 확인·금액 계산</button>
   <h3><span>02</span> 파트너 담당자</h3><div className="field-grid">
    <label>담당자 이름<input value={name} onChange={e=>setName(e.target.value)} maxLength={80} autoComplete="name" required placeholder="이름"/></label>
    <label>안내받을 이메일<input type="email" value={mail} onChange={e=>setMail(e.target.value)} maxLength={160} autoComplete="email" required/></label>
   </div>
   <label className="full-field">파트너 예약번호 <small>선택</small><input value={ref} onChange={e=>setRef(e.target.value)} maxLength={80} placeholder="자사 참조번호"/></label>
   <label className="full-field">요청 사항 <small>선택</small><textarea value={note} onChange={e=>setNote(e.target.value)} maxLength={1000} rows={3} placeholder="픽업 위치, 서비스 언어 등 필요한 조건을 남겨 주세요."/></label>
   <label className="check-label"><input type="checkbox" checked={agreed} onChange={e=>setAgreed(e.target.checked)} disabled={!quote}/><span>상품 조건을 확인했으며, 예약 접수와 확정이 별도임에 동의합니다.</span></label>
   {error&&<div className="alert error" role="alert">{error}</div>}
   <button className="button submit" type="submit" disabled={!quote||!agreed||busy}>{busy?<Loader2 className="spin" size={18}/>:<ClipboardList size={18}/>}예약 요청 접수</button>
  </form><aside className="quote-summary">{p.media?.find(m=>m.kind==='image')?<img className="product-cover" src={p.media.find(m=>m.kind==='image')!.url} alt={p.media.find(m=>m.kind==='image')!.alt}/>:<Landscape tone={p.tone}/>}<div><span className="status">{p.demo?'검토용 상품':'예약 요청 상품'}</span><h3>선택 내용</h3>
   <dl><dt>지역</dt><dd>{p.region}</dd><dt>서비스 날짜</dt><dd>{date}</dd><dt>여행자</dt><dd>{travelers}명</dd>{p.unit!=='PERSON'&&<><dt>{p.unit==='VEHICLE'?'차량':'그룹'}</dt><dd>{quantity}{p.unit==='VEHICLE'?'대':'개'}</dd></>}</dl>
   <ul>{p.includes.map(x=><li key={x}><Check size={14}/>{x}</li>)}</ul>
   {quote?.pricing&&<div className="cm-price-breakdown"><p>상품 합계 <strong>{money(quote.pricing.gross,quote.pricing.sourceCurrency)}</strong></p>{quote.pricing.discount>0&&<p>할인 · {quote.pricing.promotion?.name}<strong>−{money(quote.pricing.discount,quote.pricing.sourceCurrency)}</strong></p>}{quote.pricing.sourceCurrency!=='KRW'&&<small>적용환율: 1 {quote.pricing.sourceCurrency} = {quote.pricing.fx.rate} KRW</small>}<small>적용 가능한 할인 중 최대 할인 1개만 반영합니다.</small></div>}
   <div className="quote-total"><span>요청 금액 (KRW)</span><strong>{quote?money(quote.total):'조건 확인 필요'}</strong>{quote&&<small>견적 유효시간: {new Date(quote.expiresAt).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Seoul'})}까지</small>}</div>
   <p className="policy-text">{p.policy}</p></div></aside></div>
 </div></Modal>;
}
