import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {contentTestEnvironment} from './test-product-content-environment.mjs';

let locale='en',e,passed=0;
const useI18n=()=>({locale,t:v=>e.load('lib/i18n-data.ts').translateText(v,locale)});
e=contentTestEnvironment({'./i18n':{useI18n},'@/components/i18n':{useI18n}});
const {load,sql}=e,translations=load('lib/translations.ts'),fields=load('lib/translation-fields.ts'),{digest}=load('lib/booking-logic.ts'),Details=load('components/product-details.tsx').default,commerce=load('lib/commerce.ts'),{productCard}=load('lib/catalog-public.ts');
const p={...load('lib/new-product.ts').newProductDraft('ko','FULL_DAY'),id:'owned-literal-source',title:'도시',subtitle:'주소',description:'예약 정책',policy:'도시',meetingPoint:'주소',includes:['도시'],excludes:['주소'],status:'PUBLISHED',price:1200,currency:'KRW',demo:false};
sql.prepare('INSERT INTO products(id,document,revision,updated_at) VALUES(?,?,1,1)').run(p.id,JSON.stringify(p));
const check=async(label,fn)=>{await fn();passed++;console.log('PASS '+label)};
const storedBefore=sql.prepare('SELECT document FROM products WHERE id=?').get(p.id).document;
const source=await commerce.findProduct(p.id,true),hash=await digest(fields.productTranslationSource(source));
const expected={title:'주소',subtitle:'도시',description:'도시',policy:'주소',meetingPoint:'예약 정책','includes.0':'예약 정책','excludes.0':'도시'};
for(locale of ['ko','en','zh-CN','ja','id','es']){
 for(const scenario of ['missing','draft','reviewed','stale'])await check(locale+' '+scenario+' server-to-detail keeps exact source or reviewed values without a second UI lookup',async()=>{
  sql.prepare('DELETE FROM product_translations WHERE product_id=?').run(p.id);
  if(scenario!=='missing')sql.prepare('INSERT INTO product_translations(product_id,locale,source_hash,fields,status,revision,created_at,updated_at,updated_by,model) VALUES(?,?,?,?,?,1,1,1,?,?)').run(p.id,locale,scenario==='stale'?'old-source-hash':hash,JSON.stringify({...fields.productTextFields(source),...expected}),scenario==='draft'?'DRAFT':'REVIEWED','owned','MANUAL');
  const full=(await translations.translatedCatalog(locale,p.id)).catalog[0],cards=(await translations.translatedCatalogCards(locale,[p.id])).catalog.map(productCard),useReviewed=locale!=='ko'&&scenario==='reviewed';
  assert.equal(full.title,useReviewed?expected.title:source.title);assert.equal(full.description,useReviewed?expected.description:source.description);assert.equal(full.policy,useReviewed?expected.policy:source.policy);assert.equal(full.meetingPoint,useReviewed?expected.meetingPoint:source.meetingPoint);
  assert.deepEqual(cards,[productCard(full)]);assert.equal(full.price,1200);assert.deepEqual(full.bookingRules,source.bookingRules);
  if(locale!=='ko')assert.equal(full.translation.status,scenario==='reviewed'?'REVIEWED':scenario==='stale'?'STALE':'MISSING');
  const html=renderToStaticMarkup(React.createElement(Details,{product:full,expanded:true}));for(const value of [full.description,full.policy,full.meetingPoint])assert.ok(html.includes('<p>'+value+'</p>'));
  assert.equal(sql.prepare('SELECT document FROM products WHERE id=?').get(p.id).document,storedBefore);
 });
}
sql.prepare('DELETE FROM product_translations WHERE product_id=?').run(p.id);
for(locale of ['ko','en','zh-CN','ja','id','es'])await check(locale+' unchanged seeded demo still uses the reviewed builtin server translation',async()=>{
 const demo=load('lib/catalog.ts').catalog[0],full=(await translations.translatedCatalog(locale,demo.id)).catalog[0],cards=(await translations.translatedCatalogCards(locale,[demo.id])).catalog.map(productCard);
 assert.deepEqual(cards,[productCard(full)]);assert.equal(full.title,load('lib/i18n-data.ts').translateText(demo.title,locale));if(locale!=='ko'){assert.equal(full.translation.status,'REVIEWED');assert.equal(full.translation.method,'BUILTIN');}assert.equal(full.price,demo.price);
});
await check('actual legacy and summary SQL bind the latest reason to its exact status event before serializing its public operation',()=>{
 const {packageAutomaticReason,reservationReasonText}=load('lib/reservation-status.ts'),{serializeBooking}=load('lib/reservation-workflow.ts'),projections=load('lib/booking-list-projection.ts'),snapshot=JSON.stringify({product:p,quantity:1,total:1200});
 for(const [id,operation,eventReason,version]of [['automatic','PACKAGE_AUTO',packageAutomaticReason,1],['manual','STATUS',packageAutomaticReason,1],['old-event','PACKAGE_AUTO',packageAutomaticReason,0],['different-reason','PACKAGE_AUTO','Other source reason',1]]){
  sql.prepare('INSERT INTO bookings(id,reference,owner_id,quote_id,idempotency_key,fingerprint,status,product_id,product_title,service_date,travelers,currency,total,contact_name,contact_email,partner_reference,note,snapshot,created_at,status_version,status_reason) VALUES(?,?,?,?,?,?,\'CONFIRMED\',?,?,\'2030-01-02\',1,\'KRW\',1200,\'Owned\',\'owned@example.test\',\'\',\'\',?,1,1,?)').run(id,'JT-'+id,'owned','q-'+id,'key-'+id,'fp-'+id,p.id,p.title,snapshot,packageAutomaticReason);
  sql.prepare('INSERT INTO booking_status_events(id,booking_id,request_key,from_status,to_status,operation,reason,actor,created_at,version) VALUES(?,?,?,\'REQUESTED\',\'CONFIRMED\',?,?,\'owned\',1,?)').run('event-'+id,id,'event-key-'+id,operation,eventReason,version);
 }
 const stored=sql.prepare('SELECT id,snapshot,status_reason FROM bookings ORDER BY id').all();
 for(const projection of [projections.bookingListProjectionSql,projections.bookingListSummaryProjectionSql]){
  const rows=sql.prepare('SELECT '+projection+' FROM bookings b ORDER BY b.id').all().map(serializeBooking);
  for(const row of rows){assert.equal(row.statusReason,packageAutomaticReason);assert.equal(row.status_reason_operation,undefined);assert.equal(row.statusReasonOperation,row.id==='automatic'?'PACKAGE_AUTO':row.id==='manual'?'STATUS':undefined);for(const language of ['ko','en','zh-CN','ja','id','es']){const t=v=>load('lib/i18n-data.ts').translateText(v,language);assert.equal(reservationReasonText(row.statusReason,row.statusReasonOperation,t),row.id==='automatic'?t(packageAutomaticReason):packageAutomaticReason);}}
 }
 assert.deepEqual(sql.prepare('SELECT id,snapshot,status_reason FROM bookings ORDER BY id').all(),stored);
});
assert.equal(e.counts.providerCalls,0);assert.equal(e.counts.r2Writes,0);e.close();
console.log(JSON.stringify({passed,scope:'Actual SQLite/current translation, full-detail/card projection and React detail rendering for six locales, missing/draft/reviewed/stale states and builtin demo compatibility. No stored product mutation, provider or production access.'}));
