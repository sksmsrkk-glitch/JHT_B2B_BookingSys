import fs from 'node:fs';
import assert from 'node:assert/strict';
import {ensureTestPartner} from './test-partners.mjs';
import {contentTestEnvironment} from './test-product-content-environment.mjs';
import {packageServiceInput} from './test-package-service.mjs';

const origin=process.env.TEST_ORIGIN||'http://127.0.0.1:8787';
assert.match(origin,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const runtime=JSON.parse(fs.readFileSync('.sites-runtime/local-worker-runtime-current.json')),fixture=JSON.parse(fs.readFileSync('.sites-runtime/regression-current.json'));
assert.equal(runtime.persistTo,fixture.persistTo);assert.equal(runtime.mode,'api-off');assert.equal(runtime.inspectorUrl,null);assert.equal(runtime.mailAndAIConfigured,false);assert.equal(runtime.reloadEvents,1);process.kill(runtime.pid,0);
const run=crypto.randomUUID().slice(0,8),root={id:'qa-admin',email:'admin@example.test'},partner={id:'literal-partner-'+run,email:'literal-'+run+'@example.test'},ids={legacy:'literal-legacy-'+run,package:'literal-package-'+run},day=new Date(Date.now()+86400000).toISOString().slice(0,10),headers=u=>u?{'oai-authenticated-user-id':u.id,'oai-authenticated-user-email':u.email,'X-JHT-Subject':u.id}:{};
const api=async(route,body,user=root,extra={})=>{const r=await fetch(origin+route,{method:body===undefined?'GET':'POST',headers:{...headers(user),...(body===undefined?{}:{Origin:origin,'Content-Type':'application/json'}),...extra},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(60000)});return{status:r.status,data:await r.json()}},ok=(r,status=200)=>{assert.equal(r.status,status,JSON.stringify(r.data));return r.data};
const state=async()=>ok(await api('/api/admin/commerce')),revision=async()=>(await state()).revision,save=async product=>ok(await api('/api/admin/commerce',{op:'save-product',product,revision:await revision()})),readProduct=async id=>(await state()).products.find(p=>p.id===id),detail=async(id,locale)=>ok(await api('/api/products/detail?'+new URLSearchParams({productId:id,locale}),undefined,null)).product,editor=async(id,locale)=>ok(await api('/api/admin/translations?'+new URLSearchParams({productId:id,locale}))),publish=async(id,locale,op='publish')=>{const row=await editor(id,locale);return ok(await api('/api/admin/translations',{productId:id,locale,op,revision:row.revision,sourceHash:row.sourceHash,fields:{...row.fields,...reviewed},reviewed:true}))};
let passed=0;const check=async(label,fn)=>{await fn();passed++;console.log('PASS '+label)},reviewed={title:'주소',subtitle:'도시',description:'도시',policy:'예약 정책',meetingPoint:'예약 정책','includes.0':'예약 정책'};
await ensureTestPartner(origin,partner);
for(const id of Object.values(ids))await save({id,title:'도시',subtitle:'주소',description:'예약 정책',policy:'도시',meetingPoint:'주소',region:'서울',category:'Tour',sourceLocale:'ko',productType:'FULL_DAY',unit:'PERSON',currency:'KRW',price:1200,maxPeople:20,maxLuggage:0,duration:'1d',includes:['도시'],excludes:['주소'],tone:'navy',demo:true,status:'PUBLISHED'});
await check('actual legacy daily capacity and package shared capacity are independently configured',async()=>{
 ok(await api('/api/admin/commerce',{op:'calendar-apply',productId:ids.legacy,from:day,to:day,patch:{capacity:20,price:1200,blackout:false},revision:await revision()}));
 ok(await api('/api/admin/selling',{op:'save-model',productId:ids.package,model:packageServiceInput(),revision:await revision()}));
 ok(await api('/api/admin/selling',{op:'pool-apply',productId:ids.package,poolId:'shared',from:day,to:day,patch:{capacity:20,blackout:false},revision:await revision()}));
 for(const optionId of ['option-0','option-1'])ok(await api('/api/admin/selling',{op:'option-apply',productId:ids.package,optionId,from:day,to:day,slotIds:['morning'],patch:{blackout:false},revision:await revision()}));
});
for(const locale of ['ko','en','zh-CN','ja','id','es'])await check(locale+' missing review leaves literal source in real public full detail and cards',async()=>{
 const cards=ok(await api('/api/bootstrap?locale='+locale+'&catalogView=cards&catalogSchema=2',undefined,null)).catalog;
 for(const id of Object.values(ids)){const p=await detail(id,locale),card=cards.find(c=>c.id===id);assert.equal(p.title,'도시');assert.equal(p.description,'예약 정책');assert.equal(p.policy,'도시');assert.equal(card.title,p.title);assert.equal(card.subtitle,p.subtitle);if(locale!=='ko')assert.equal(p.translation.status,'MISSING');}
});
const bookings={};
await check('real legacy and package bookings freeze canonical source titles and their own quantities and prices',async()=>{
 for(const [kind,id]of Object.entries(ids)){const selection=kind==='legacy'?{productId:id,serviceDate:day,quantity:2,travelers:2,luggage:0}:{productId:id,packageId:'standard',optionId:'option-0',slotId:'morning',serviceDate:day,adults:2,children:0,infants:0,quantity:1},q=ok(await api('/api/quotes',{...selection,locale:'en'},partner)).quote,b=ok(await api('/api/bookings',{quoteId:q.id,contactName:'Owned literal partner',contactEmail:partner.email,partnerReference:'LITERAL-'+run},partner,{'Idempotency-Key':crypto.randomUUID()}),201).booking;assert.equal(b.snapshot.product.title,'도시');assert.equal(b.snapshot.product.policy,'도시');assert.equal(b.total,kind==='legacy'?2400:2000);bookings[kind]=b;}
});
await check('a manually saved draft does not become public business text',async()=>{await publish(ids.package,'en','save');assert.equal((await detail(ids.package,'en')).title,'도시');assert.equal((await detail(ids.package,'en')).translation.status,'MISSING');});
for(const locale of ['en','zh-CN','ja','id','es'])await check(locale+' manual review publishes exact operator text while prices and source product stay unchanged',async()=>{
 for(const id of Object.values(ids)){await publish(id,locale);const p=await detail(id,locale);assert.equal(p.title,reviewed.title);assert.equal(p.policy,reviewed.policy);assert.equal(p.description,reviewed.description);assert.equal(p.translation.status,'REVIEWED');const source=await readProduct(id);assert.equal(source.title,'도시');assert.equal(source.policy,'도시');assert.equal(source.price,1200);}
});
const e=contentTestEnvironment(),display=e.load('lib/reservation-display.ts').reservationDisplaySnapshot;
const canonical=s=>{const copy=structuredClone(s);delete copy.displayText;return copy};
const expectedSnapshots=Object.fromEntries(Object.entries(bookings).map(([kind,b])=>[kind,canonical(b.snapshot)]));
for(const locale of ['ko','en','zh-CN','ja','id','es'])await check(locale+' admin and owning partner read the same frozen booking with a separate literal display projection',async()=>{
 for(const [kind,b]of Object.entries(bookings)){const route='/api/bookings/detail?'+new URLSearchParams({bookingId:b.id,locale}),admin=ok(await api(route)),own=ok(await api(route,undefined,partner));assert.deepEqual(admin.booking.snapshot,own.booking.snapshot);assert.deepEqual(canonical(own.booking.snapshot),expectedSnapshots[kind]);const shown=display(own.booking.snapshot,locale);assert.equal(shown.product.title,locale==='ko'?'도시':'주소');assert.equal(shown.product.policy,locale==='ko'?'도시':'예약 정책');assert.equal(own.booking.total,b.total);}
});
await check('changing the legacy source invalidates reviews and preserves historical booking source values',async()=>{
 const p=await readProduct(ids.legacy);await save({...p,description:'주소'});
 for(const locale of ['en','zh-CN','ja','id','es']){const current=await detail(ids.legacy,locale);assert.equal(current.translation.status,'STALE');assert.equal(current.title,'도시');assert.equal(current.description,'주소');const old=ok(await api('/api/bookings/detail?'+new URLSearchParams({bookingId:bookings.legacy.id,locale}),undefined,partner)).booking;assert.deepEqual(canonical(old.snapshot),expectedSnapshots.legacy);}
});
await check('text review and source edits consume no further legacy or shared package capacity',async()=>{
 for(const [kind,id]of Object.entries(ids)){const query=new URLSearchParams({productId:id,from:day,to:day,...(kind==='package'?{optionId:'option-1',slotId:'morning'}:{})}),data=ok(await api('/api/availability?'+query,undefined,partner));assert.equal(data.days[0].remaining,18);}
});
let automatic;
await check('real automatic confirmation exposes its matching event operation without translating the stored reason',async()=>{
 const automaticId='literal-auto-'+run,source=await readProduct(ids.package);await save({...source,id:automaticId,title:'Owned automatic confirmation '+run});
 const model=packageServiceInput();model.packages[0].operations={voucherSource:'SYSTEM',confirmation:'AUTOMATIC',redeemMethod:'ORDER',validity:{mode:'SERVICE_DATE',fromMinute:0,untilMinute:1440},transfer:'NONE',transferInstructions:''};
 ok(await api('/api/admin/selling',{op:'save-model',productId:automaticId,model,revision:await revision()}));ok(await api('/api/admin/selling',{op:'pool-apply',productId:automaticId,poolId:'shared',from:day,to:day,patch:{capacity:20,blackout:false},revision:await revision()}));ok(await api('/api/admin/selling',{op:'option-apply',productId:automaticId,optionId:'option-0',from:day,to:day,slotIds:['morning'],patch:{blackout:false},revision:await revision()}));
 const q=ok(await api('/api/quotes',{productId:automaticId,packageId:'standard',optionId:'option-0',slotId:'morning',serviceDate:day,adults:1,children:0,infants:0,quantity:1,locale:'en'},partner)).quote,b=ok(await api('/api/bookings',{quoteId:q.id,contactName:'Owned automatic partner',contactEmail:partner.email},partner,{'Idempotency-Key':crypto.randomUUID()}),201).booking;assert.equal(b.status,'CONFIRMED');
 const reason=e.load('lib/reservation-status.ts').packageAutomaticReason,listed=ok(await api('/api/bookings?view=summary&locale=en',undefined,partner)).bookings.find(row=>row.id===b.id);assert.equal(listed.statusReason,reason);assert.equal(listed.statusReasonOperation,'PACKAGE_AUTO');const historical=ok(await api('/api/bookings/detail?bookingId='+b.id+'&locale=en',undefined,partner));assert.equal(historical.booking.statusReasonOperation,'PACKAGE_AUTO');assert.ok(historical.history.some(event=>event.operation==='PACKAGE_AUTO'&&event.reason===reason));automatic={id:b.id,reference:b.reference,total:b.total,reason};
});
assert.equal(e.counts.providerCalls,0);e.close();
fs.writeFileSync('.sites-runtime/business-text-browser.json',JSON.stringify({at:new Date().toISOString(),runtimeId:runtime.runtimeId,root,partner,ids,day,bookings:Object.fromEntries(Object.entries(bookings).map(([k,b])=>[k,{id:b.id,reference:b.reference,total:b.total,snapshot:expectedSnapshots[k]}])),automatic,reviewed,scope:'Owned local synthetic data only. Legacy current source is stale; package current text is reviewed in five target languages. Separate real automatic booking binds its system reason to the actual event operation.'},null,2));
console.log(JSON.stringify({passed,runtimeId:runtime.runtimeId,scope:'Actual sanitized local HTTP product/daily/shared-stock save, manual draft/review, six-language public card/detail, quote/booking and partner/admin historical read; no original-site mutation, real data migration, provider or email.'}));
