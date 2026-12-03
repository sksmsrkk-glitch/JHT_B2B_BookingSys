import {TransferPicker,TransferSummary,useTransferSelection} from './transfer-rules';
import {ServiceAreaPicker,useServiceAreaSelection} from './service-area-picker';
import AddonPicker,{AddonSummary} from './addons';
import {CouponInput,CouponSummary} from './coupons';
import DateInput from './date-input';
import ProductRefreshNotice from './product-refresh-notice';
import AgreementConsent,{useAgreementConsent} from './agreement-consent';
import {agreementProblem} from '@/lib/agreement-messages';
'use client';
import {AgencyPricingSummary} from './agency-pricing';
import type {CheckoutProps} from './checkout-types';
import {useI18n} from '@/components/i18n';
import ProductDetails from './product-details';
import CheckoutInclusions from './checkout-inclusions';
import BookingIntake from './booking-intake';
import {effectiveBookingRequirements,type BookingAnswers,type IntakeIssue} from '@/lib/booking-requirements';
import {useEffect,useRef,useState} from 'react';
import {CalendarDays,ClipboardList,Loader2} from 'lucide-react';
import {money,request,tomorrow} from '@/lib/client';
import type {Product} from '@/lib/catalog';
import {Landscape,Modal} from './shared';
import SellingCheckout from './selling-checkout';
export default function Checkout(props:CheckoutProps){const {t,locale}=useI18n();return props.product.sellingModel?.enabled?<SellingCheckout {...props}/>:<LegacyCheckout {...props}/>}
function LegacyCheckout({product:p,email,subject,onClose,onSuccess,onAdd,initial,cartOnly,productLoading=false,productError='',onProductRetry}:CheckoutProps){const {t,locale}=useI18n();
 const [date,setDate]=useState(initial?.snapshot.serviceDate??tomorrow()),[quantity,setQuantity]=useState(initial?.snapshot.quantity??1),[travelers,setTravelers]=useState(initial?.snapshot.travelers??2),[luggage,setLuggage]=useState(initial?.snapshot.luggage??0),[quote,setQuote]=useState<any>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[agreed,setAgreed]=useState(false),[name,setName]=useState(''),[mail,setMail]=useState(email),[ref,setRef]=useState(''),[note,setNote]=useState('');const key=useRef('');
 const [couponCode,setCouponCode]=useState('');
 const [addOns,setAddOns]=useState<Array<{id:string;quantity:number}>>((initial?.snapshot.addOns??[]).map((a:any)=>({id:a.id,quantity:a.quantity})));const quoteTicket=useRef(0);
 const [bookingAnswers,setBookingAnswers]=useState<BookingAnswers|undefined>(initial?.bookingAnswers),[intakeIssues,setIntakeIssues]=useState<IntakeIssue[]>([]);
 const [availability,setAvailability]=useState<any>(null),[loadingDates,setLoadingDates]=useState(false);
 useEffect(()=>{if(!date)return;let active=true,ticket=0;setLoadingDates(true);setAvailability(null);const [y,m]=date.slice(0,7).split('-').map(Number),q=new URLSearchParams({productId:p.id,from:date.slice(0,7)+'-01',to:new Date(Date.UTC(y,m,0)).toISOString().slice(0,10)});const sync=()=>{if(document.visibilityState!=='visible')return;const current=++ticket;request('/api/availability?view=calendar&'+q).then(d=>{if(active&&current===ticket)setAvailability(d)}).catch(e=>{if(active&&current===ticket)setError(e.message)}).finally(()=>{if(active&&current===ticket)setLoadingDates(false)})};sync();const timer=setInterval(sync,15000);window.addEventListener('focus',sync);document.addEventListener('visibilitychange',sync);return()=>{active=false;clearInterval(timer);window.removeEventListener('focus',sync);document.removeEventListener('visibilitychange',sync)}},[p.id,date.slice(0,7)]);
 const chosen=availability?.days.find((d:any)=>d.date===date);
 const invalidate=()=>{quoteTicket.current++;setQuote(null);setAgreed(false);setError('');setIntakeIssues([])};
 const transfer=useTransferSelection(p.id,'',initial?.snapshot.transfer?.input);
 const area=useServiceAreaSelection({productId:p.id,subject,initial:initial?.snapshot.serviceArea});
 useEffect(()=>{quoteTicket.current++;setQuote(null);setAgreed(false)},[area.signature]);
 useEffect(()=>{quoteTicket.current++;setQuote(null);setAgreed(false)},[JSON.stringify(transfer.value),transfer.revision]);
 useEffect(()=>{quoteTicket.current++;setQuote(null);setAgreed(false)},[locale,productLoading,productError]);
 const calculate=async()=>{if(productLoading||productError||!area.ready)return;const ticket=++quoteTicket.current;setBusy(true);setError('');setAgreed(false);try{const d=await request('/api/quotes',{productId:p.id,serviceDate:date,quantity:p.unit==='PERSON'?travelers:quantity,travelers,luggage,addOns,locale,...transfer.body,...area.body,couponCode:cartOnly?'':couponCode});if(ticket===quoteTicket.current){if(area.data?.required&&d.quote.serviceArea?.stateRevision!==area.data.stateRevision){area.retry();setError('AREA_CONDITIONS_CHANGED')}else{setQuote(d.quote);key.current=crypto.randomUUID()}}}catch(e:any){setError(e.message)}finally{setBusy(false)}};
 const add=async()=>{if(!quote||busy||!onAdd||productLoading||productError||!area.ready||!area.matches(quote))return;setBusy(true);setError('');try{await onAdd({snapshot:quote,bookingAnswers})}catch(e:any){setError(e.message)}finally{setBusy(false)}};
 const submit=async(e:React.FormEvent)=>{e.preventDefault();if(cartOnly||!quote||!agreed||!legal.ready||productLoading||productError||!area.ready||!area.matches(quote))return;setBusy(true);setError('');try{const consent=await legal.prepare();const d=await request('/api/bookings',{quoteId:quote.id,contactName:name,contactEmail:mail,partnerReference:ref,note,bookingAnswers,...consent.body},key.current,consent.subject);onSuccess(d.booking)}catch(e:any){setError(e.message);setIntakeIssues(Array.isArray(e.issues)?e.issues:[])}finally{setBusy(false)}};
 const visibleQuote=productLoading||productError||!area.ready||!area.matches(quote)?null:quote;
 const legal=useAgreementConsent({scope:'BOOKING',contextId:visibleQuote?.id??'',requirements:visibleQuote?.agreementRequirements,subject,enabled:!cartOnly&&!!visibleQuote});
 return <Modal onClose={()=>{if(!busy)onClose()}} label={t("상품 선택 및 예약 접수")}><div className="checkout">
  <div className="checkout-heading"><span className="eyebrow">RESERVATION REQUEST</span><h2>{productLoading?t('상품을 불러오는 중입니다.'):productError?'':(p.title)}</h2>{!productLoading&&!productError&&<p>{p.subtitle}</p>}</div>
  <ProductRefreshNotice loading={productLoading} error={productError} onRetry={onProductRetry}/>{!productLoading&&!productError&&<ProductDetails product={p}/>}
  <div className="checkout-grid"><form onSubmit={submit}><fieldset disabled={busy||productLoading||!!productError} className="sv-checkout-fields"><h3><span>01</span>{t("여행 조건")}</h3>
   <div className="field-grid">
    <div className="date-field">{t("서비스 날짜")}<DateInput aria-label={t("서비스 날짜")} value={date} onValueChange={dateValue=>{setDate(dateValue);invalidate()}} required/></div>
    <label>{t("여행자 수")}<input type="number" min="1" max="100" value={travelers} onChange={e=>{setTravelers(Number(e.target.value));invalidate()}} required/></label>
    {p.unit!=='PERSON'&&<label>{p.unit==='VEHICLE'?t("차량 수"):t("그룹 수")}<input type="number" min="1" max="20" value={quantity} onChange={e=>{setQuantity(Number(e.target.value));invalidate()}} required/></label>}
    {p.unit==='VEHICLE'&&<label>{t("수하물 수")}<input type="number" min="0" max="100" value={luggage} onChange={e=>{setLuggage(Number(e.target.value));invalidate()}}/></label>}
   </div>
   <div className="cm-booking-availability">{loadingDates?t("운영일을 확인하고 있습니다."):chosen?.available?<>{t('잔여')} {chosen.remaining}{t(p.unit==='PERSON'?'명':p.unit==='VEHICLE'?'대':'그룹')} · {money(chosen.price??0,p.currency,locale)} / {t('단위')}</>:chosen?.blackout?t("Black-out · 판매 중지일입니다."):chosen?.configured?t("선택일 재고가 소진되었거나 판매 기간이 아닙니다."):t("선택일의 요금·재고가 아직 등록되지 않았습니다.")}</div>
   <details className="cm-booking-date-list"><summary>{date.slice(0,7)}{t("판매 가능 날짜 보기")}</summary><div>{availability?.days.map((d:any)=><button key={d.date} type="button" disabled={!d.available} aria-pressed={d.date===date} onClick={()=>{setDate(d.date);invalidate()}}><strong>{Number(d.date.slice(-2))}</strong><small>{d.blackout?t("휴무"):d.available?t("잔여 ")+d.remaining:t("마감")}</small></button>)}</div></details>
   <TransferPicker timezone={p.timezone} state={transfer}/>
   <ServiceAreaPicker state={area}/>
   <AddonPicker productId={p.id} date={date} bookingQuantity={p.unit==='PERSON'?travelers:quantity} value={addOns} onChange={v=>{setAddOns(v);invalidate()}} disabled={busy}/>
   {!cartOnly&&<CouponInput value={couponCode} onChange={v=>{setCouponCode(v);invalidate()}} disabled={busy}/>}<button type="button" className="button secondary calculate" onClick={calculate} disabled={busy||loadingDates||!chosen?.available||!transfer.ready||!area.ready}>{busy?<Loader2 size={16} className="spin"/>:<CalendarDays size={16}/>}{t("조건 확인·금액 계산")}</button>
   {onAdd&&<button type="button" className="button secondary" disabled={!visibleQuote||busy} onClick={add}>{t(cartOnly?'항목 변경 저장':'주문함에 추가')}</button>}<BookingIntake requirements={visibleQuote?visibleQuote.bookingRequirements:effectiveBookingRequirements(p)} travelers={travelers} value={bookingAnswers} onChange={answers=>{setBookingAnswers(answers);setIntakeIssues([])}} issues={intakeIssues} disabled={busy} luggage={p.unit==='VEHICLE'?luggage:undefined}/>{!cartOnly&&<><h3><span>02</span>{t("파트너 담당자")}</h3><div className="field-grid">
    <label>{t("담당자 이름")}<input value={name} onChange={e=>setName(e.target.value)} maxLength={80} autoComplete="name" required placeholder={t("이름")}/></label>
    <label>{t("안내받을 이메일")}<input type="email" value={mail} onChange={e=>setMail(e.target.value)} maxLength={160} autoComplete="email" required/></label>
   </div>
   <label className="full-field">{t("파트너 예약번호")} <small>{t("선택 입력")}</small><input value={ref} onChange={e=>setRef(e.target.value)} maxLength={80} placeholder={t("자사 참조번호")}/></label>
   <label className="full-field">{t("요청 사항")} <small>{t("선택 입력")}</small><textarea value={note} onChange={e=>setNote(e.target.value)} maxLength={1000} rows={3} placeholder={t("픽업 위치, 서비스 언어 등 필요한 조건을 남겨 주세요.")}/></label>
   <AgreementConsent controller={legal}/><label className="check-label"><input type="checkbox" checked={agreed} onChange={e=>setAgreed(e.target.checked)} disabled={!visibleQuote}/><span>{t("상품 조건을 확인했으며, 예약 접수와 확정이 별도임에 동의합니다.")}</span></label>
   <button className="button submit" type="submit" disabled={!visibleQuote||!agreed||busy||!legal.ready}>{busy?<Loader2 className="spin" size={18}/>:<ClipboardList size={18}/>}{t("예약 요청 접수")}</button></>}{error&&<div className="alert error" role="alert">{agreementProblem(locale,error)??t(error)}</div>}
  </fieldset></form><aside className="quote-summary">{p.media?.find(m=>m.kind==='image')?<img className="product-cover" src={p.media.find(m=>m.kind==='image')!.url} alt={p.media.find(m=>m.kind==='image')!.alt}/>:<Landscape tone={p.tone}/>}<div><span className="status">{p.demo?t("검토용 상품"):t("예약 요청 상품")}</span><h3>{t("선택 내용")}</h3>
   <dl><dt>{t("지역")}</dt><dd>{p.region}</dd><dt>{t("서비스 날짜")}</dt><dd>{date}</dd><dt>{t("여행자")}</dt><dd>{travelers}{t("명")}</dd>{p.unit!=='PERSON'&&<><dt>{p.unit==='VEHICLE'?t("차량"):t("그룹")}</dt><dd>{quantity}{p.unit==='VEHICLE'?t("대"):t("개")}</dd></>}</dl>
   {!productLoading&&!productError&&<CheckoutInclusions product={p}/>}
   {visibleQuote?.pricing&&<div className="cm-price-breakdown"><AgencyPricingSummary pricing={visibleQuote.pricing}/><p>{t("상품 합계")} <strong>{money(visibleQuote.pricing.gross,visibleQuote.pricing.sourceCurrency,locale)}</strong></p>{visibleQuote.pricing.discount>0&&<p>{t("할인 ·")} {visibleQuote.pricing.promotion?.name}<strong>−{money(visibleQuote.pricing.discount,visibleQuote.pricing.sourceCurrency,locale)}</strong></p>}{visibleQuote.pricing.sourceCurrency!=='KRW'&&<small>{t("적용환율: 1")} {visibleQuote.pricing.sourceCurrency} = {visibleQuote.pricing.fx.rate} KRW</small>}<small>{t("적용 가능한 할인 중 최대 할인 1개만 반영합니다.")}</small></div>}
   <TransferSummary snapshot={visibleQuote}/><AddonSummary snapshot={visibleQuote}/><CouponSummary snapshot={visibleQuote}/><div className="quote-total"><span>{t("요청 금액 (KRW)")}</span><strong>{visibleQuote?money(visibleQuote.total,undefined,locale):t("조건 확인 필요")}</strong>{visibleQuote&&<small>{t("견적 유효시간:")} {new Date(visibleQuote.expiresAt).toLocaleTimeString(locale,{hour:'2-digit',minute:'2-digit',timeZone:visibleQuote.timezone??p.timezone??'Asia/Seoul'})}{t("까지")} ({visibleQuote.timezone??p.timezone??'Asia/Seoul'})</small>}</div>
   {!productLoading&&!productError&&<p className="policy-text">{p.policy}</p>}</div></aside></div>
 </div></Modal>;
}
