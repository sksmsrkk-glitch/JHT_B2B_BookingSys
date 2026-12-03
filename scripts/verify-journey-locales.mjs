import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {contentTestEnvironment} from './test-product-content-environment.mjs';

let locale='en',branch='',state=0,record=null,problem=null,passed=0,e;
const hooks={...React,useState(initial){const n=state++;return React.useState(branch==='fulfillment'&&n===0?record:branch==='bulk'&&n===7?problem:initial)}};
const useI18n=()=>({locale,t:value=>e.load('lib/i18n-data.ts').translateText(value,locale)});
e=contentTestEnvironment({react:hooks,'./i18n':{useI18n},'@/components/i18n':{useI18n},'./admin-permissions':{useAdminPermissions:()=>({user:{id:'qa-admin'},can:()=>false})},'./shared':{Modal:({children})=>React.createElement(React.Fragment,null,children)}});
const dictionary=e.load('lib/i18n-data.ts'),formatter=e.load('lib/operations-locale.ts'),Fulfillment=e.load('components/booking-fulfillment.tsx').default;
const Bulk=e.load('components/selling-admin.tsx',fs.readFileSync('components/selling-admin.tsx','utf8')+'\nexport {SellingBulk as JourneyTestBulk};').JourneyTestBulk;
const support=e.load('lib/support-basic.ts');
const check=(name,fn)=>{fn();passed++;console.log('PASS '+name)},draw=(Component,props,mode)=>{branch=mode;state=0;return renderToStaticMarkup(React.createElement(Component,props))};
const booking={id:'owned',reference:'JHT-OWNED',status:'REQUESTED',statusVersion:0},pool={id:'owned-pool',name:'Owned resource',scope:'TIME',unitLabel:'people',slots:[]},bulkProps={initial:{mode:'pool',from:'2030-01-02',to:'2030-01-02'},productId:'owned',pool,currency:'KRW',revision:1,act(){},onClose(){}};
for(const {id}of dictionary.locales){
 locale=id;const t=value=>dictionary.translateText(value,locale);
 check(locale+' actual empty fulfillment values use translated system fallbacks',()=>{
  record={record:{state:'UNRECORDED',occurredAt:null,evidence:'',internalNote:'',revision:0},history:[],nextBeforeRevision:null};
  const html=draw(Fulfillment,{booking,onChanged(){}},'fulfillment');
  assert.ok(html.includes('<p>'+t('미기록')+'</p>'));assert.ok(html.includes('<p>'+t('없음')+'</p>'));
  if(locale!=='ko')assert.ok(!/[가-힣]/.test(html));
 });
 check(locale+' manually entered identical words remain literal business values',()=>{
  record={...record,record:{...record.record,evidence:'미기록',internalNote:'없음'}};
  const before=JSON.stringify(record),html=draw(Fulfillment,{booking,onChanged(){}},'fulfillment');
  assert.ok(html.includes('<p>미기록</p>'));assert.ok(html.includes('<p>없음</p>'));assert.equal(JSON.stringify(record),before);
 });
 check(locale+' partner projection without internal fields does not invent an internal section',()=>{
  record={...record,record:{state:'UNRECORDED',occurredAt:null,revision:0}};
  const html=draw(Fulfillment,{booking,onChanged(){}},'fulfillment');assert.ok(!html.includes(t('내부 확인 근거·메모')));
 });
 for(const unitLabel of ['people','2{$&}<script>名','없음'])check(locale+' structured inventory denial retains exact date, peak and literal unit '+unitLabel,()=>{
  problem={message:'Legacy text must not be parsed 999 units',details:{code:'STOCK_CAPACITY_BELOW_USED',date:'2030-01-02',used:13,unitLabel}};
  const before=JSON.stringify(problem),text=formatter.sellingErrorText(locale,problem),expected=formatter.formatOperationMessage(locale,'{0}: 이미 점유한 최대 {1}{2}보다 적게 설정할 수 없습니다.',['2030-01-02',13,unitLabel]);
  assert.equal(text,expected);assert.ok(text.includes('13'+unitLabel));assert.ok(!text.includes('999'));
  const html=draw(Bulk,bulkProps,'bulk');assert.ok(html.includes('role="alert"'));assert.ok(html.includes(renderToStaticMarkup(React.createElement('span',null,text)).replace(/^<span>|<\/span>$/g,'')));assert.ok(!html.includes('<script>'));
  assert.equal(JSON.stringify(problem),before);
 });
 check(locale+' malformed metadata and unrelated errors do not parse arbitrary business text',()=>{
  for(const details of [undefined,{code:'OTHER',date:'2030-01-02',used:3,unitLabel:'seats'},{code:'STOCK_CAPACITY_BELOW_USED',date:'2030-01-02',used:'3',unitLabel:'seats'}])assert.equal(formatter.sellingErrorText(locale,{message:'Original raw operator value {$&}',details}),'Original raw operator value {$&}');
 });
 check(locale+' basic support translates status and quantities without translating original business names',()=>{
  const data=[{reference:'JT-OWNED-123',product:'Original tour',date:'2030-01-02',status:'CONFIRMED',travelers:3}],before=JSON.stringify(data),text=support.supportBookingAnswer(data,locale),vehicle=support.supportVehicleAnswer({title:'Original car',maxPeople:6,maxLuggage:4},locale);
  assert.ok(text.includes('JT-OWNED-123')&&text.includes('Original tour')&&text.includes('2030-01-02')&&text.includes(t('예약 확정'))&&text.includes('3'));assert.ok(vehicle.includes('Original car')&&vehicle.includes('6')&&vehicle.includes('4'));assert.equal(JSON.stringify(data),before);
  if(locale!=='ko')assert.ok(!/[가-힣]/.test(text+vehicle+support.supportBookingAnswer([],locale)+support.supportVehicleAnswer(undefined,locale)));
  assert.ok(support.supportBookingAnswer([{...data[0],product:'예약 확정 {$&}'}],locale).includes('예약 확정 {$&}'));assert.ok(support.supportVehicleAnswer({title:'주소 {$&}',maxPeople:6,maxLuggage:4},locale).includes('주소 {$&}'));
 });
}
// Exercise the shared HTTP client, including its existing intake error fields, without any network/provider.
let calls=0;const details={code:'STOCK_CAPACITY_BELOW_USED',date:'2030-01-02',used:13,unitLabel:'2{$&}<script>名'},m={exports:{}};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/client.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module:m,exports:m.exports,require:()=>({captureReferralFromUrl:async()=>{throw Error('Unexpected referral mutation')}}),Intl,Date,fetch:async()=>{calls++;return Response.json({error:'Original compatibility message',details,issues:[{field:'contact'}],lineKey:'owned-line'},{status:409})}});
await assert.rejects(m.exports.request('/api/admin/selling',{op:'pool-preview'}),error=>{assert.equal(error.status,409);assert.equal(error.message,'Original compatibility message');assert.deepEqual(JSON.parse(JSON.stringify(error.details)),details);assert.equal(error.issues[0].field,'contact');assert.equal(error.lineKey,'owned-line');return true});passed++;
assert.equal(calls,1);assert.equal(e.counts.providerCalls,0);e.close();
console.log(JSON.stringify({passed,scope:'Actual React rendering for empty versus literal fulfillment values and dynamic inventory denial in six languages; shared HTTP error field forwarding with a pure response mock. Native current Worker and actual inventory guards are verified separately.'}));
