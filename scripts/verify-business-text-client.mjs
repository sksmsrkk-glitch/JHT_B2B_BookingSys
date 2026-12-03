import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {contentTestEnvironment} from './test-product-content-environment.mjs';
import {packageServiceInput} from './test-package-service.mjs';

let locale='en',mode='',stateIndex=0,passed=0,e;
const hooks={...React,useState(initial){const index=stateIndex++;return React.useState(mode==='catalog'&&index===1?true:initial)}};
const useI18n=()=>({locale,t:value=>e.load('lib/i18n-data.ts').translateText(value,locale)});
e=contentTestEnvironment({react:hooks,'./i18n':{useI18n},'@/components/i18n':{useI18n}});
const {load}=e,dictionary=load('lib/i18n-data.ts'),Details=load('components/product-details.tsx').default,Catalog=load('components/catalog-browser.tsx').default,Checkout=load('components/checkout.tsx').default,Selling=load('components/selling-checkout.tsx').default;
const render=(Component,props,branch='')=>{mode=branch;stateIndex=0;return renderToStaticMarkup(React.createElement(Component,props))};
const check=(label,fn)=>{fn();passed++;console.log('PASS '+label)};
const product={...load('lib/new-product.ts').newProductDraft('ko','FULL_DAY'),id:'literal-business',title:'도시',subtitle:'주소',region:'서울',category:'예약 정책',duration:'주소',tag:'도시',unit:'PERSON',currency:'KRW',price:10000,maxPeople:20,description:'예약 정책',policy:'도시',meetingPoint:'주소',includes:['도시','주소'],excludes:['예약 정책'],sourceLocale:'ko',status:'PUBLISHED',demo:false,content:load('lib/product-content.ts').normalizeProductContent({country:'도시',city:'주소',instructions:'도시',bookingInfo:'주소',pois:[{id:'own-place',name:'도시',address:'주소',latitude:null,longitude:null}],itinerary:[{id:'own-stop',time:'09:00',title:'도시',description:'주소'}]}),media:[{id:'own-image',kind:'image',url:'/owned-image.png',alt:'주소'}]};
const original=JSON.stringify(product),asCard=load('lib/catalog-public.ts').productCard;
const props=p=>({product:p,email:'owned@example.test',subject:'owned',onClose(){},onSuccess(){}});
const Selection=load('components/reservation-selection.tsx').SelectionDetail,Release=load('components/stock-release-summary.tsx').default,Cancellation=load('components/cancellation-panel.tsx').default,Cart=load('components/order-cart.tsx').default;
const snapshot={product,serviceDate:'2030-01-02',timezone:'Asia/Seoul',travelers:1,quantity:1,luggage:0,total:1200,selection:{packageId:'own',optionId:'own',slotId:'am',packageName:'도시',optionName:'주소',slotName:'예약 정책',start:'09:00',end:'10:00',adults:1,children:0,infants:0,pricingMode:'PAX'},stock:{poolId:'owned',slotId:'am',poolName:'도시',unitLabel:'주소',quantity:1},pricing:{sourceCurrency:'KRW',discount:0,lines:[{type:'CUSTOM',label:'예약 정책',count:1,unitPrice:1200,total:1200}]}};
for(locale of ['ko','en','zh-CN','ja','id','es']){
 const t=value=>dictionary.translateText(value,locale);
 for(const status of ['MISSING','STALE','REVIEWED'])check(locale+' '+status+' actual detail renders supplied business values literally',()=>{
  const p={...product,translation:{status,locale}},html=render(Details,{product:p,expanded:true});
  assert.ok(html.includes('<p>예약 정책</p>'));assert.ok(html.includes('<p>도시</p>'));assert.ok(html.includes('<p>주소</p>'));assert.ok(html.includes('alt="주소"'));assert.ok(html.includes('<strong>도시</strong>'));
  assert.ok(html.includes(t('상품 설명·일정·미디어 보기')));if(locale!=='ko')assert.ok(html.includes(t(status==='REVIEWED'?'검토된 번역':'번역 미등록 · 원문을 표시합니다.')));
  assert.equal(JSON.stringify(product),original);
 });
 check(locale+' hydrated catalog branch preserves supplied card and destination/facet values',()=>{
  const html=render(Catalog,{products:[asCard(product)],ready:true,error:'',onProduct(){}},'catalog');
  assert.ok(html.includes('<h3>도시</h3>'));assert.ok(html.includes('<p>주소</p>'));assert.ok(html.includes('aria-label="도시"'));assert.ok(html.includes('aria-label="주소"'));assert.ok(html.includes('>예약 정책</span>'));assert.ok(html.includes(t('파트너 추천 여행')));assert.ok(!html.includes('aria-busy="true"'));
 });
 check(locale+' actual legacy checkout retains literal title, subtitle, inclusion and policy with translated interface',()=>{
  const html=render(Checkout,props(product));assert.ok(html.includes('<h2>도시</h2>'));assert.ok(html.includes('<p>주소</p>'));assert.ok(html.includes('>도시</li>'));assert.ok(html.includes('>주소</li>'));assert.ok(html.includes('<p class="policy-text">도시</p>'));assert.ok(html.includes(t('담당자 이름')));
 });
 check(locale+' actual package checkout retains literal title, subtitle, inclusion and policy',()=>{
  const raw=packageServiceInput(),p={...product,sellingModel:load('lib/selling.ts').normalizeModel(raw,'KRW')},html=render(Selling,props(p));
  assert.ok(html.includes('<h2>도시</h2>'));assert.ok(html.includes('<p>주소</p>'));assert.ok(html.includes('>도시</li>'));assert.ok(html.includes('<p class="policy-text">도시</p>'));assert.ok(html.includes(t('담당자 이름')));
 });
 check(locale+' only legacy quote-line enums localize; fare/add-on/custom names remain literal',()=>{
  const {quoteLineText}=load('lib/quote-line-text.ts');
  for(const [type,label]of Object.entries({ADULT:'성인',CHILD:'아동',INFANT:'유아',UNIT:'예약 수량'}))assert.equal(quoteLineText({type,label:'도시'},t),t(label));
  for(const line of [{type:'ADULT',fareId:'own',label:'도시'},{type:'UNIT',addonId:'own',label:'주소'},{type:'FARE',label:'예약 정책'},{type:'ADDON',label:'도시'},{type:'CUSTOM',label:'주소'},{label:'도시'}]){const before=JSON.stringify(line);assert.equal(quoteLineText(line,t),line.label);assert.equal(JSON.stringify(line),before);}
  assert.equal(quoteLineText({type:'CUSTOM'},t),'');
 });
 check(locale+' actual selection and release summary preserve configured inventory units and custom charge names',()=>{
  const before=JSON.stringify(snapshot),html=render(Selection,{snapshot}),release=render(Release,{snapshot,release:true});
  assert.ok(html.includes('1 주소'));assert.ok(html.includes('예약 정책 1 ×'));assert.ok(release.includes('도시'));assert.ok(release.includes('주소'));assert.equal(JSON.stringify(snapshot),before);
 });
 check(locale+' actual order cart title preserves the supplied frozen business title',()=>{
  const controller={owner:'owned',loaded:true,cart:{lines:[{key:'one',snapshot}],contact:{contactName:'Owned',contactEmail:'owned@example.test',partnerReference:'',note:''},expiresAt:0}},html=render(Cart,{controller,email:'owned@example.test',onClose:async()=>{},onEdit:async()=>{},onSuccess(){},onOpenOrder(){}});
  assert.ok(html.includes('<h3>1. 도시</h3>'));assert.ok(html.includes(t('주문함')));
 });
 check(locale+' actual cancellation history preserves operator-entered reason matching a UI key',()=>{
  const html=render(Cancellation,{booking:{id:'own',statusVersion:1,status:'REQUESTED'},requests:[{id:'own-request',status:'DECLINED',reason:'Original request',createdAt:1,fee:0,history:[{id:'own-event',toStatus:'DECLINED',createdAt:1,actorKind:'OP',reason:'도시',fee:null}]}],capabilities:{},onResult(){},subject:'owned'});
  assert.ok(html.includes('<p>도시</p>'));assert.ok(html.includes(t('요청 처리 이력')));
 });
 check(locale+' actual cancellation history localizes only operation-bound system reasons and retains identical manual text',()=>{
  const phrases={ACCEPT:'제안된 취소료에 동의했습니다.',WITHDRAW:'파트너가 취소 요청을 철회했습니다.'};
  for(const [operation,reason]of Object.entries(phrases))for(const actualOperation of [operation,'CREATE','PROPOSE']){
   const html=render(Cancellation,{booking:{id:'own',statusVersion:1,status:'REQUESTED'},requests:[{id:'own-r',status:'WITHDRAWN',reason:'Original request',createdAt:1,fee:0,history:[{id:'own-event',operation:actualOperation,toStatus:'WITHDRAWN',createdAt:1,actorKind:'PARTNER',reason,fee:null}]}],capabilities:{},onResult(){},subject:'owned'});
   const expected=actualOperation===operation?t(reason):reason;assert.ok(html.includes('<p>'+expected+'</p>'));
  }
  const historyReason=load('lib/cancellation-types.ts').cancellationHistoryReason;assert.equal(historyReason({operation:'ACCEPT',reason:'도시'},t),'도시');assert.equal(historyReason({operation:'UNKNOWN',reason:'주소'},t),'주소');
 });
 check(locale+' automatic booking reason requires the actual event type while identical human text stays literal',()=>{
  const {reservationReasonText,packageAutomaticReason}=load('lib/reservation-status.ts');
  assert.equal(reservationReasonText(packageAutomaticReason,'PACKAGE_AUTO',t),t(packageAutomaticReason));
  for(const operation of ['STATUS','AMENDMENT','ORDER_STATUS',undefined])assert.equal(reservationReasonText(packageAutomaticReason,operation,t),packageAutomaticReason);
  assert.equal(reservationReasonText('도시','PACKAGE_AUTO',t),'도시');assert.equal(reservationReasonText(null,'PACKAGE_AUTO',t),'');
 });
}
check('literal source text remains escaped as text in actual detail and checkout rather than interpreted as markup',()=>{
 locale='en';const unsafe='<img src=x onerror=alert(1)>',p={...product,title:unsafe,description:unsafe,policy:unsafe,meetingPoint:unsafe};
 for(const [Component,properties]of [[Details,{product:p,expanded:true}],[Checkout,props(p)]]){const html=render(Component,properties);assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'));assert.ok(!html.includes(unsafe));}
});
assert.equal(JSON.stringify(product),original);assert.equal(e.counts.providerCalls,0);e.close();
console.log(JSON.stringify({passed,scope:'Actual React SSR for detail and both checkouts; catalog SSR explicitly supplies its hydrated state. Real UI dictionaries and business-data values, escaping and quote-line labels in six locales. No effects, browser interaction, storage write, network or complete-platform acceptance claimed.'}));
