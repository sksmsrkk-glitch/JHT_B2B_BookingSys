import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
import {createRequire} from 'node:module';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';

const native=createRequire(import.meta.url),cache=new Map(),storage=new Map(),calls=[];
let locale='en',dictionary,states=[],cursor=0,refs=[],refCursor=0,response,passed=0;
const check=(label,fn)=>{fn();passed++;console.log('PASS '+label)},noop=()=>{};
const hooks={...React,useState(initial){const i=cursor++;if(!Object.hasOwn(states,i))states[i]=typeof initial==='function'?initial():initial;return[states[i],value=>{states[i]=typeof value==='function'?value(states[i]):value}]},useRef(initial){const i=refCursor++;return refs[i]??(refs[i]={current:initial})},useEffect:noop};
function load(file){
 if(cache.has(file))return cache.get(file).exports;
 const module={exports:{}};cache.set(file,module);
 if(file.endsWith('.json')){module.exports={__esModule:true,default:JSON.parse(fs.readFileSync(file,'utf8'))};return module.exports;}
 const require=id=>{
  if(id==='react')return hooks;
  if(id==='./admin-permissions')return{useAdminPermissions:()=>({user:{id:'locale-reader',permissions:['statistics.read','statistics.financial.read']},can:()=>true})};
  if(id==='./admin-access-denied')return{AdminAccessMessage:()=>null};
  if(id.endsWith('.css'))return{};
  if(['./i18n','@/components/i18n'].includes(id))return{useI18n:()=>({locale,t:key=>dictionary.translateText(key,locale)})};
  if(id==='@/lib/client')return{request:async(url,body)=>{assert.equal(body,undefined,'statistics remain read-only');calls.push(url);return structuredClone(response)}};
  // DateInput's own calendar is covered separately. Keep this renderer focused
  // on the real statistics forms, report calendar and classification controls.
  if(id==='./date-input')return{__esModule:true,default:props=>React.createElement('input',{'aria-label':props['aria-label'],value:props.value,readOnly:true})};
  if(!id.startsWith('.')&&!id.startsWith('@/'))return native(id);
  const base=id.startsWith('@/')?id.slice(2):path.posix.normalize(path.posix.join(path.posix.dirname(file),id));
  return load(base+(path.extname(base)?'':fs.existsSync(base+'.tsx')?'.tsx':'.ts'));
 };
 const source=fs.readFileSync(file,'utf8');
 const instrument=file.endsWith('financial-statistics.tsx')?'\nexports.default=FinancialStatisticsView;':file.endsWith('traveler-statistics.tsx')?'\nexports.default=TravelerStatisticsView;':'';
 vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText+instrument,{module,exports:module.exports,require,Intl,Date,BigInt,TextEncoder,URL,URLSearchParams,crypto,structuredClone,console,Event,window:{addEventListener:noop,removeEventListener:noop,dispatchEvent:noop},localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)}},{filename:file});
 return module.exports;
}
dictionary=load('lib/i18n-data.ts');
const format=load('lib/statistics-locale.ts'),period=load('lib/statistics-period.ts'),core=load('lib/financial-statistics-core.ts'),Traveler=load('components/traveler-statistics.tsx').default,Financial=load('components/financial-statistics.tsx').default,Calendar=load('components/statistics-calendar.tsx').default;
const nodes=(tree,predicate)=>{const result=[];function visit(node){if(!React.isValidElement(node))return;if(predicate(node))result.push(node);React.Children.forEach(node.props.children,visit)}visit(tree);return result};
const text=node=>React.isValidElement(node)?React.Children.toArray(node.props.children).map(text).join(''):String(node??'');
function reset(seed){states=structuredClone(seed);refs=[];cursor=refCursor=0;}
function draw(Component,props={}){cursor=refCursor=0;const tree=Component(props);return{tree,html:renderToStaticMarkup(tree)}}
const rows=load('lib/statistics-messages.ts').statisticsRows.trim().split('\n').map(row=>row.split('|'));
check('translation rows have six nonempty values and unique canonical keys',()=>{assert.ok(rows.length>300);assert.ok(rows.every(row=>row.length===6&&row.every(value=>value.trim())));assert.equal(new Set(rows.map(row=>row[0])).size,rows.length);for(const row of rows){const placeholders=[...row[0].matchAll(/\{\d+\}/g)].map(m=>m[0]).sort();for(const value of row)assert.deepEqual([...value.matchAll(/\{\d+\}/g)].map(m=>m[0]).sort(),placeholders)}});
const canonical={bookings:3,orders:2,quantity:4,travelers:9,adults:5,children:3,infants:1,pax:0,seniors:0,youths:0,students:0,unclassifiedTravelers:0,unknownQuantityBookings:0,unknownClassificationBookings:0};
const days=period.countPeriod('2026-12-14','MONTH').days.map(date=>({date,...Object.fromEntries(Object.keys(canonical).map(key=>[key,0])),...(date==='2026-12-14'?{bookings:2,orders:1,quantity:2,travelers:6}:date==='2026-12-20'?{bookings:1,orders:1,quantity:2,travelers:3}:{})}));
const report={period:period.countPeriod('2026-12-14','MONTH'),statuses:['REQUESTED','CONFIRMED'],asOf:Date.parse('2026-12-01T16:00:00Z'),days,totals:canonical,products:[{id:'product-a',title:'Original product',days,totals:canonical}],definitions:{bookings:'JT 예약1건을1회 집계',orders:'같은 JO는 기간 내1회, JO 없는 JT는 각각1회. 날짜/상품별 고유 주문 수는 서로 합산하지 않음',quantity:'예약 당시 수량. 재고 점유량·고유 여행자 수와 별개',travelers:'각 예약의 기록 인원 합계. 동일 사람이 여러 서비스를 예약하면 서비스별로 다시 합산. 참석/검표 여부 아님',ages:'예약 당시 고정한 요금 분류의 합계가 기록 인원과 일치할 때만 7종별 집계. 기존 예약은 기록된 성인/아동/유아만 사용하며 불명확한 인원은 미분류',classification:'현재 예약 버전에 고정한 분류 경로. 현재 상품 분류 편집으로 소급 변경하지 않음'}};
const choices={products:[{id:'product-a',title:'Original product',status:'PUBLISHED'}],tagChoices:{groups:[{id:'group',name:'Original group',aliases:['Original alias']}],paths:[{groupId:'group',ids:['tag'],names:['Original tag']},{groupId:'group',ids:['tag'],names:['Original former tag']}]},operators:[{userId:'operator',name:'Original operator'}],agencies:[{id:'agency',name:'Original agency'}],accounts:[],suppliers:[{id:'supplier',name:'Original supplier'}],bookers:[],categories:[],regions:[]};
const form={view:'MONTH',anchor:'2026-12-14',productIds:['product-a'],statuses:'REQUESTED,CONFIRMED',tagGroupId:'group',tagPath:'["tag"]',tagCoverage:'ANY'};
const raw={id:'a',reference:'JT-ORIGINAL',product_id:'product-a',product_title:'Original product',service_date:'2026-12-14',created_at:Date.parse('2026-11-28T16:00:00Z'),status:'CONFIRMED',currency:'KRW',travelers:5,agency_id:'agency',agency_name:'Original agency',account_code:'SUB-A',operator_id:'',operator_name:'',order_key:'JO:one',order_reference:'JO-ORIGINAL',category:'Original category',region:'Original region',quantity:2,unknown_quantity:0,unknown_classification:0,charge:1234567,adjustment:0,receipts:60000,refunds:10000,supplier_cost:60000,projected_cost:60000,supplier_cash:30000,operating_income:1000,operating_cost:4000,other_cash_in:200,other_cash_out:500,finance_review:0,cost_ready:1,purchase_count:1,pending_count:0,unknown_payment_time:0,unsupported_ledger_currency:0,billing_json:null};
const filters=core.parseFinancialFilters(new URLSearchParams({basis:'SERVICE',from:'2026-12-01',to:'2026-12-31',groupBy:'OP',tagGroupId:'group',tagPath:'["tag"]'})),financial=core.buildFinancialStatistics([raw,{...raw,id:'b',reference:'JT-UNREVIEWED',operator_id:'other',operator_name:'Original other operator',cost_ready:0}],filters,report.asOf).report;
const original=JSON.stringify({report,financial,choices,form});
for(const {id}of dictionary.locales){
 locale=id;
 check(id+' every statistics translation and placeholder is resolved',()=>{for(const row of rows)if(id!=='ko')assert.doesNotMatch(format.statisticsText(id,row[0]),/[가-힣]/);assert.ok(format.statisticsMessage(id,'{0}단계 태그',['Original $& <script>']).includes('Original $& <script>'));assert.equal(format.statisticsText(id,'  '),'  ')});
 for(const value of ['0.00','-0.25','25.00','1234.56','-1234.56'])check(id+' exact percentage '+value,()=>assert.equal(format.statisticsPercent(id,value),new Intl.NumberFormat(id,{style:'percent',minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(value)/100)));
 check(id+' large percentages preserve final decimal digits without Number conversion',()=>{const expected={ko:'900,719,925,474,099,100.25%',en:'900,719,925,474,099,100.25%','zh-CN':'900,719,925,474,099,100.25%',ja:'900,719,925,474,099,100.25%',id:'900.719.925.474.099.100,25%',es:'900.719.925.474.099.100,25 %'};assert.equal(format.statisticsPercent(id,'900719925474099100.25'),expected[id]);assert.equal(format.statisticsPercent(id,null),'—');assert.equal(format.statisticsMoney(id,null),format.statisticsText(id,'미확정'))});
 check(id+' weekly Monday periods and locale month alignment preserve date identities',()=>{assert.equal(format.statisticsWeekdays(id,'WEEK')[0].day,1);assert.equal(format.statisticsWeekdays(id,'MONTH')[0].day,['es','zh-CN'].includes(id)?1:0);assert.equal(format.statisticsOffset(id,'MONTH','2026-12-01'),['es','zh-CN'].includes(id)?1:2);assert.equal(format.statisticsOffset(id,'WEEK','2026-12-14'),0)});
 reset([form,form,choices,'product-a',report,false,'','travelers','']);response=report;
 let view=draw(Traveler);
 check(id+' traveler report exposes seven localized frozen categories in cards, table and calendar choices',()=>{const f=load('lib/fare-presentation.ts'),m=load('lib/fare-statistics.ts').fareCountMetrics,selector=nodes(view.tree,n=>n.type==='select'&&nodes(n,c=>c.type==='option'&&c.props.value==='students').length)[0];assert.ok(selector);for(const [metric,kind]of Object.entries(m)){const label=f.fareKindLabel(kind,id);assert.ok(view.html.includes(label));assert.equal(text(nodes(selector,n=>n.type==='option'&&n.props.value===metric)[0]),label)}});
 check(id+' traveler heading follows the interface language',()=>assert.equal(text(nodes(view.tree,n=>n.type==='span'&&n.props.className==='eyebrow')[0]),format.statisticsText(id,'이용일 통계')));
 check(id+' populated traveler form, six-level tags, calendar and definitions use the active language',()=>{assert.ok(view.html.includes('Original product')&&view.html.includes('Original tag')&&view.html.includes('Original alias'));assert.ok(view.html.includes('data-date="2026-12-25"'));assert.ok(view.html.includes(format.statisticsNumber(id,9)));if(id!=='ko')assert.doesNotMatch(view.html,/[가-힣]/)});
 await nodes(view.tree,n=>n.type==='form')[0].props.onSubmit({preventDefault:noop});await new Promise(resolve=>setImmediate(resolve));
 check(id+' traveler submit retains canonical filter and ISO date values',()=>{const url=new URL(calls.at(-1),'http://local.test');assert.equal(url.searchParams.get('anchor'),'2026-12-14');assert.equal(url.searchParams.get('view'),'MONTH');assert.equal(url.searchParams.get('productIds'),'["product-a"]');assert.equal(url.searchParams.get('tagPath'),'["tag"]')});
 reset([filters.filters,filters.filters,choices,'product-a',financial,false,false,'',1]);response=financial;view=draw(Financial,{onOpen:noop});
 check(id+' financial heading follows the interface language',()=>assert.equal(text(nodes(view.tree,n=>n.type==='span'&&n.props.className==='eyebrow')[0]),format.statisticsText(id,'재무 통계')));
 check(id+' full financial filters, unreviewed totals, groups, rows and definitions translate',()=>{assert.ok(view.html.includes('JT-ORIGINAL')&&view.html.includes('JT-UNREVIEWED')&&view.html.includes('Original supplier'));assert.ok(view.html.includes(format.statisticsNumber(id,1234567)));assert.ok(view.html.includes(format.statisticsText(id,'미확정')));if(id!=='ko')assert.doesNotMatch(view.html,/[가-힣]/)});
 await nodes(view.tree,n=>n.type==='form')[0].props.onSubmit({preventDefault:noop});await new Promise(resolve=>setImmediate(resolve));
 check(id+' financial submit keeps exact original basis, grouping and thresholds',()=>{const url=new URL(calls.at(-1),'http://local.test');assert.equal(url.searchParams.get('from'),'2026-12-01');assert.equal(url.searchParams.get('to'),'2026-12-31');assert.equal(url.searchParams.get('basis'),'SERVICE');assert.equal(url.searchParams.get('groupBy'),'OP');assert.equal(url.searchParams.get('tagPath'),'["tag"]')});
 for(const [Component,seed]of [[Traveler,[form,null,choices,'product-a',null,false,'예약 수량 값을 확인해 주세요.','travelers','']],[Financial,[filters.filters,null,choices,'product-a',null,false,false,'이익률 값을 확인해 주세요.',1]]]){reset(seed);const empty=draw(Component,{onOpen:noop});check(id+' empty/error statistics '+Component.name+' translate canonical errors without data',()=>{assert.ok(!empty.html.includes('JT-ORIGINAL'));if(id!=='ko')assert.doesNotMatch(empty.html,/[가-힣]/)})}
 const business=core.buildFinancialStatistics([{...raw,product_title:'예약',agency_name:'전체',operator_id:'original-user',operator_name:'담당 OP 미배정'}],filters,report.asOf).report;reset([filters.filters,filters.filters,choices,'product-a',business,false,false,'',1]);const literal=draw(Financial,{onOpen:noop});check(id+' original Korean business names remain literal even when they match interface labels',()=>{assert.ok(literal.html.includes('<td>예약<small>전체</small>'));assert.ok(literal.html.includes('담당 OP 미배정'))});
 // Call the real calendar and real holiday-country event handler. Only the
 // synthetic localStorage/event surface is substituted; report values are fixed.
 const january=period.countPeriod('2026-01-14','MONTH').days.map(date=>({date,bookings:1,quantity:2,travelers:3}));reset([]);view=draw(Calendar,{days:january,metric:'travelers',label:'Original metric',view:'MONTH',from:'2026-01-01'});
 check(id+' calendar starts with the agreed default holiday country',()=>{const country=nodes(view.tree,n=>n.type==='select')[0];assert.equal(country.props.value,{ko:'KR',en:'US','zh-CN':'CN',ja:'JP',id:'ID',es:'ES'}[id])});
 for(const country of ['KR','US','CN','JP','ID','ES']){nodes(view.tree,n=>n.type==='select')[0].props.onChange({target:{value:country}});view=draw(Calendar,{days:january,metric:'travelers',label:'Original metric',view:'MONTH',from:'2026-01-01'});check(id+' '+country+' holiday selection marks New Year and weekends without changing report dates or values',()=>{assert.equal(nodes(view.tree,n=>n.type==='select')[0].props.value,country);const first=nodes(view.tree,n=>n.type==='article'&&n.props['data-date']==='2026-01-01')[0],sat=nodes(view.tree,n=>n.type==='article'&&n.props['data-date']==='2026-01-03')[0];assert.equal(first.props['data-holiday'],true);assert.equal(sat.props['data-weekend'],true);assert.equal(text(nodes(first,n=>n.type==='strong')[0]),format.statisticsNumber(id,3));assert.equal(nodes(view.tree,n=>n.type==='article').length,31)})}
}
check('all renders and actions preserve frozen source reports, values and business names',()=>assert.equal(JSON.stringify({report,financial,choices,form}),original));
console.log(JSON.stringify({passed,translationRows:rows.length,scope:'Actual React statistics forms/calendar/definitions and submit/holiday handlers with deterministic hook and transport surfaces; exact string ratios and locale date alignment. DateInput internals, real endpoints, browser pixels and native-language UAT are separate.'}));
