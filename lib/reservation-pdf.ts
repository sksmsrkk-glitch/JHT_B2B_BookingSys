import {packagePickupDocumentFacts} from './package-pickup';
import {fareDocumentFacts,fareDocumentSummary,farePriceLineLabel} from './fare-document';
import {packageServiceFacts} from './package-service-details';
import {productDocumentSections} from './product-sections';
import {productSectionBilingualLabel} from './product-section-messages';
import {freezeProductImages,productImageResources,productDocumentHtml,productSectionLeadHeight} from './product-section-assets';
import {renderDocumentHtml} from './voucher-template-render';
import {portalOrigin} from './portal-origin';
import {voucherDay} from './voucher-template-core';
import {freezeVoucherBranding,renderVoucherBrand,voucherBrandResources} from './voucher-template-render';
import {transferDocumentFields} from './transfer-rule-document';
import {packageOperationDocument} from './ticket-policy-document';
import {couponDocumentFields} from './coupon-document';
import {multilingualPdfText} from './multilingual-pdf-text';
import {richPlainText,richImages} from './rich-text';
import {PDFDocument,rgb,type PDFFont,type PDFPage} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import {embedDocumentFont} from './pdf-font-selection';
import type {Issuer} from './document-types';
const navy=rgb(.09,.22,.29),teal=rgb(.09,.43,.40),gray=rgb(.38,.44,.47),line=rgb(.82,.87,.88),pale=rgb(.94,.97,.97);
const W=595.28,H=841.89,M=46,CW=W-2*M;
const cash=(n:number,currency='KRW')=>{if(!Number.isFinite(n))throw new Error('PDF 생성에 필요한 요금 값이 누락되었거나 올바르지 않습니다.');return new Intl.NumberFormat('en-US',{style:'currency',currency,maximumFractionDigits:['KRW','JPY'].includes(currency)?0:2}).format(n)};
const date=(n:number)=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(n);
export async function renderReservationPdf(kind:'confirmation'|'invoice',booking:any,issuer:Issuer,issuedAt:number,number:string){
 const pdf=await PDFDocument.create();pdf.registerFontkit(fontkit);pdf.setTitle((kind==='invoice'?'Invoice ':'Reservation Confirmation ')+number);pdf.setAuthor(issuer.englishName||issuer.name);pdf.setCreator('Jung Ho Travel Partner Desk');pdf.setCreationDate(new Date(issuedAt));pdf.setModificationDate(new Date(issuedAt));
 const branding=booking.voucherTemplate?await freezeVoucherBranding(booking.voucherTemplate,booking.voucherTemplate.document.defaultLocale,booking.product_id??booking.snapshot.product.id):undefined,fontBooking={...booking,voucherTemplate:undefined};
 if(branding&&booking.voucherTemplate.document.showGuideQr)branding.guideUrl=new URL('/guide-info?'+new URLSearchParams({bookingId:booking.id,lang:booking.voucherTemplate.document.defaultLocale}),portalOrigin).href;
 const multilingual=!!branding||!!booking.snapshot.product.content?.richSections||/[\u0e00-\u0e7f]/.test(JSON.stringify([fontBooking,issuer,number,branding]))?await multilingualPdfText(pdf,[fontBooking,issuer,number,branding]):undefined,font=multilingual?.primary??await embedDocumentFont(pdf,[fontBooking,issuer,number,branding]),charset=new Set(font.getCharacterSet()),measure=(value:string,size:number)=>multilingual?multilingual.width(value,size):font.widthOfTextAtSize(value,size);
 const clean=(v:any)=>String(v??'').normalize('NFC').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').replace(/\t/g,' ');
 const text=(v:any)=>{const s=clean(v);if(multilingual)return multilingual.validate(s);for(const c of s)if(c!=='\n'&&c!=='\r'&&!charset.has(c.codePointAt(0)!))throw new Error('PDF 글꼴 미지원 문자: U+'+c.codePointAt(0)!.toString(16).toUpperCase());return s};
 let page!:PDFPage,y=H-M;
 const draw=(value:string,x:number,top:number,size=10,color=navy)=>multilingual?multilingual.draw(page,text(value),x,top-size,size,color):page.drawText(text(value),{x,y:top-size,size,font,color});
 const wrap=(value:any,width=CW,size=10)=>{if(multilingual)return multilingual.wrap(text(value),width,size);const out:string[]=[];for(const paragraph of text(value).replace(/\r/g,'').split('\n')){let row='';for(const c of paragraph){if(row&&measure(row+c,size)>width){out.push(row.trimEnd());row=c===' '?'':c}else row+=c}out.push(row)}return out};
 const newPage=()=>{page=pdf.addPage([W,H]);y=H-M;const label=text(issuer.englishName||issuer.name),size=Math.min(10,CW/measure(label,1));draw(label,M,y,size,teal);y-=28;page.drawLine({start:{x:M,y:y},end:{x:W-M,y:y},thickness:.7,color:line});y-=20};
 const room=(height:number)=>{if(y-height<62)newPage()};
 const paragraph=(value:any,size=10,color=navy,width=CW,x=M)=>{const rows=wrap(value,width,size);for(const row of rows){room(size*1.55);draw(row,x,y,size,color);y-=size*1.55}return rows.length};
 const richText=multilingual,brandResources=await voucherBrandResources(branding),brandFlow={page:()=>page,y:()=>y,setY:(n:number)=>{y=n},room,x:M,width:CW};
 const section=(label:string)=>{room(75);y-=15;draw(label,M,y,12,teal);y-=22};
 const field=(label:string,value:any)=>{const labels=wrap(label,132,9),rows=wrap(value,CW-146,10),count=Math.max(1,labels.length,rows.length),height=count*16+9;room(Math.min(height,64));for(let i=0;i<count;i++){room(16);if(i<labels.length)draw(labels[i],M,y,9,gray);if(i<rows.length)draw(rows[i],M+146,y,10);y-=16}y-=9};
 newPage();paragraph(issuer.name,15);y-=3;paragraph(issuer.address,8,gray);if(issuer.phone||issuer.email)paragraph([issuer.phone,issuer.email].filter(Boolean).join('  |  '),8,gray);if(issuer.businessNumber)paragraph('사업자등록번호: '+issuer.businessNumber,8,gray);y-=20;
 draw(kind==='invoice'?'INVOICE':'RESERVATION CONFIRMATION',M,y,22,navy);y-=34;paragraph(kind==='invoice'?'예약 금액 청구서':'예약 확정서',12,teal);y-=12;
 const s=booking.snapshot,sel=s.selection,pricing=s.pricing,template=booking.voucherTemplate?.document,includeGuests=template?.includeGuests!==false,showAmount=template?.showPrice!==false,showCancellation=template?template.showCancellation:true;
 if(s.amendment){section('예약 변경 / Amendment');field('변경 사유 / Reason',s.amendment.reason);field('기존 금액 / Previous total',cash(s.amendment.previousTotal,'KRW'));field('변경 차액 / Adjustment',cash(s.amendment.delta,'KRW'));paragraph('예약 변경 내역이 반영되었습니다. 현재 유효한 문서와 실제 입금·환급은 파트너 포털에서 확인해 주세요.',9,gray)}
 field('문서 번호 / Document',number);field('발행일 / Issued',date(issuedAt)+' (KST)');field('예약 번호 / Reservation',booking.reference);field('파트너 담당자 / Bill to',booking.contact_name);field('이메일 / Email',booking.contact_email);if(booking.partner_reference)field('파트너 예약번호',booking.partner_reference);if(s.partner){field('업체 / Agency',s.partner.agencyName);field('계정 / Agent ID',s.partner.accountCode)}
 await renderVoucherBrand(pdf,richText,brandFlow,branding,'header',brandResources);
 section('확정 예약 / Confirmed reservation');field('상품 / Product',booking.product_title);field('서비스 날짜 / Date',(template?voucherDay(booking.service_date,template.dateFormat):booking.service_date)+' ('+(s.timezone??'Asia/Seoul')+')');
 if(sel){field('패키지 / Package',sel.packageName);field('판매 옵션 / Option',sel.optionName);field('시간 / Service time',sel.slotName+' '+sel.start+' - '+sel.end+' '+(s.timezone??'Asia/Seoul'));field('인원 / Guests',fareDocumentSummary(s,booking.travelers,'en')??`성인 ${sel.adults} / 아동 ${sel.children} / 유아 ${sel.infants} (총 ${booking.travelers}명)`);for(const fact of fareDocumentFacts(s,booking.travelers,'en'))field(fact.label,fact.value);if(sel.pricingMode==='UNIT')field('예약 수량 / Units',sel.quantity);if(sel.language)field('서비스 언어 / Language',sel.language);if(sel.pickup)field('픽업 / Meeting',sel.pickup);for(const fact of [...packageServiceFacts(sel.serviceDetails,'en'),...packagePickupDocumentFacts(s,'en',includeGuests)])field(fact.label,fact.value)}else{field('인원 / Guests',booking.travelers+'명');field('예약 수량 / Units',s.quantity);if(s.luggage)field('수하물 / Luggage',s.luggage);if(s.product.meetingPoint)field('픽업 / Meeting',s.product.meetingPoint)}
 if(s.operations){section(['PRELOADED','PER_ORDER'].includes(s.operations.policy.voucherSource)?'Package operations / Supplier tickets':'Package operations / JHT service voucher');for(const [label,value]of packageOperationDocument(s.operations))field(label,value)}
 if(s.transfer||s.serviceArea){const fields=transferDocumentFields(s);room(Math.min(450,60+fields.length*36));section('Transfer service');for(const [label,value]of fields)field(label,value)}
 if(s.addOns?.length){section('추가 옵션 / Add-ons');for(const a of s.addOns)field(a.name,'× '+a.quantity)}
 if(kind==='confirmation')for(const [label,value]of couponDocumentFields(s))field(label,value);
 if(kind==='invoice'){
  section('요금 내역 / Price breakdown');const currency=pricing?.sourceCurrency??booking.currency;
  if(pricing?.lines?.length){for(const item of pricing.lines)field(farePriceLineLabel(item,s,booking.travelers,'en')+' '+item.count+' x '+cash(item.unitPrice,currency),cash(item.total,currency))}else field('기본 요금 '+s.quantity+' x '+cash(pricing?.unitPrice??s.product.price,currency),cash(pricing?.gross??booking.total,currency));
  if(pricing?.agencyPricing){field('기준 요금 / Base amount',cash(pricing.agencyPricing.baseGross,currency));field('요금 정책 조정 / Price plan',cash(pricing.agencyPricing.adjustment,currency))}
  if(pricing?.discount>0)field('할인 / '+pricing.promotion.name,'-'+cash(pricing.discount,currency));if(currency!=='KRW'){field('외화 합계 / Subtotal',cash(pricing.net,currency));field('예약 당시 환율 / FX','1 '+currency+' = KRW '+pricing.fx.rate)}
  if(s.priceAdjustment)field('합의 금액 조정 / Adjustment',cash(s.priceAdjustment.amount,'KRW')+' · '+s.priceAdjustment.reason);
  for(const [label,value]of couponDocumentFields(s))field(label,value);
  room(75);y-=12;page.drawRectangle({x:M,y:y-55,width:CW,height:55,color:pale});draw('청구 금액 / TOTAL DUE',M+15,y-13,12,teal);const total=text(cash(booking.total,'KRW'));draw(total,W-M-15-measure(total,19),y-17,19);y-=76;
  if(issuer.paymentInstructions){section('결제 안내 / Payment instructions');paragraph(issuer.paymentInstructions)}
  paragraph('본 문서는 예약 금액 청구서이며 결제 완료 증빙 또는 세금계산서가 아닙니다.',9,gray);paragraph('결제 조건은 담당자에게 안내받은 내용을 확인해 주세요.',9,gray);
 }else{
  if(includeGuests&&s.bookingAnswers?.travelers?.length){section('여행자 / Travelers');for(let i=0;i<s.bookingAnswers.travelers.length;i++){const guest=s.bookingAnswers.travelers[i],name=[guest.nameEn,guest.nameZh].filter(Boolean).join(' / ');if(name)field(String(i+1),name)}}
  if(includeGuests&&s.bookingAnswers?.contact){section('현장 연락 담당자 / Service contact');field('이름 / Name',s.bookingAnswers.contact.name);field('전화 / Phone',s.bookingAnswers.contact.phone);if(s.bookingAnswers.contact.email)field('이메일 / Email',s.bookingAnswers.contact.email)}
  if(s.product.description){section('상품 안내 / Tour details');paragraph(s.product.description)}
  if(s.product.content?.richSections){
   const entries=productDocumentSections(s.product),images=await freezeProductImages(s.product.id,entries.map(entry=>entry.html),true),resources=await productImageResources(images);
   const renderEntry=async(entry:typeof entries[number])=>{room(50+productSectionLeadHeight(entry.html,images,CW,(value,width,size)=>multilingual!.wrap(value,width,size)));section(productSectionBilingualLabel(entry.key));await renderDocumentHtml(pdf,multilingual,brandFlow,productDocumentHtml(entry.html,images),resources,{tables:true})};
   for(const entry of entries.filter(e=>e.key==='itinerary'))await renderEntry(entry);
   if(s.product.content.itinerary?.length){section('여행 일정 / Itinerary');for(const stop of s.product.content.itinerary){paragraph([stop.time,stop.title].filter(Boolean).join(' - '),11);paragraph(stop.description)}}
   for(const entry of entries.filter(e=>e.key!=='itinerary'))await renderEntry(entry);
  }else{
  if(s.product.content?.richHtml){section('상세 일정 / Detailed itinerary');paragraph(richPlainText(s.product.content.richHtml));if(richImages(s.product.content.richHtml).length)paragraph('본문 이미지 일정은 파트너 포털의 상품 상세에서 함께 확인해 주세요.',9,gray)}
  if(s.product.content?.itinerary?.length){section('여행 일정 / Itinerary');for(const stop of s.product.content.itinerary){paragraph([stop.time,stop.title].filter(Boolean).join(' - '),11);paragraph(stop.description)}}
  if(s.product.content?.instructions){section('이용 안내 / Instructions');paragraph(s.product.content.instructions)}
  if(s.product.content?.bookingInfo){section('예약 시 확인 사항 / Booking information');paragraph(s.product.content.bookingInfo)}
  if(s.product.includes?.length){section('포함 사항 / Included');for(const item of s.product.includes)paragraph('- '+item)}
  if(s.product.excludes?.length){section('불포함 사항 / Excluded');for(const item of s.product.excludes)paragraph('- '+item)}
  }
  if(showAmount){section('예약 금액 / Booking amount');field('확정 금액 / Total',cash(booking.total,'KRW'));}if(booking.note){section('파트너 요청 사항 / Requests');paragraph(booking.note);paragraph('요청 사항은 확정된 제공 조건과 다를 수 있으므로 담당자 안내를 확인해 주세요.',9,gray)}
 }
 if(s.bookingRules?.cutoff?.mode==='DAYS_BEFORE'){section('예약 마감 / Booking cutoff');paragraph('Service date - '+s.bookingRules.cutoff.days+' days, '+s.bookingRules.cutoff.time+' ('+(s.timezone??'Asia/Seoul')+')',9,gray)}
 if((kind==='invoice'||showCancellation)&&s.bookingRules?.cancellation?.mode==='TIERS'){section('취소료 / Cancellation policy');for(const tier of s.bookingRules.cancellation.tiers)paragraph('Before service date - '+tier.daysBefore+' days, '+tier.time+': '+tier.feePercent+'%',9,gray);paragraph('Afterwards: '+s.bookingRules.cancellation.lateFeePercent+'%. Operator review required.',9,gray)}
 if((kind==='invoice'||showCancellation)&&s.product.policy){section('예약 당시 정책 / Booking terms');paragraph(s.product.policy,9,gray)}
 y-=14;paragraph('예약 변경 또는 취소 시 파트너 예약 상세의 현재 상태를 확인해 주세요.',9,gray);paragraph('This document records the confirmed booking at issue. Check the current reservation status before use.',8,gray);
 await renderVoucherBrand(pdf,richText,brandFlow,branding,'footer',brandResources);const pages=pdf.getPages();for(let i=0;i<pages.length;i++){page=pages[i];page.drawLine({start:{x:M,y:44},end:{x:W-M,y:44},thickness:.6,color:line});draw(text(number),M,34,8,gray);const n=`${i+1} / ${pages.length}`;draw(n,W-M-measure(n,8),34,8,gray)}
 return pdf.save();
}
