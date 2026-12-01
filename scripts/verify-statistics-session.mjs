import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import React from 'react';
import ts from 'typescript';

// Execute the actual component bodies and effect cleanups. The transport and
// hook scheduler are deterministic; actual browser/HTTP checks are separate.
const native=createRequire(import.meta.url),cache=new Map();
let states=[],effects=[],queue=[],cursor=0,calls=[],passed=0,handler,fetchHandler;
let user,opens=[],downloads=[],urls=[],updatesAfterUnmount=0,unmounted=false;
const same=(a,b)=>a&&b&&a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]));
const hooks={...React,useState(initial){const i=cursor++;if(!Object.hasOwn(states,i))states[i]=typeof initial==='function'?initial():initial;const owned=states;return[owned[i],value=>{if(unmounted)updatesAfterUnmount++;owned[i]=typeof value==='function'?value(owned[i]):value}]},useRef(initial){const i=cursor++;return states[i]??(states[i]={current:initial})},useEffect(fn,deps){const i=cursor++;if(!effects[i]||!same(effects[i].deps,deps))queue.push(()=>{effects[i]?.cleanup?.();effects[i]={deps,cleanup:fn()}})}};
const Nothing=()=>null,Denied=()=>null;
function load(file){
 if(cache.has(file))return cache.get(file).exports;
 const m={exports:{}};cache.set(file,m);
 const require=id=>{
  if(id==='react')return hooks;
  if(id.endsWith('.css'))return{};
  if(id==='./i18n')return{useI18n:()=>({locale:'en',t:s=>s})};
  if(id==='./admin-permissions')return{useAdminPermissions:()=>({user,can:p=>user?.permissions?.includes(p)??false})};
  if(id==='./admin-access-denied')return{AdminAccessMessage:Denied};
  if(id==='@/lib/client')return{request:async(...args)=>{calls.push(args);return handler(...args)}};
  if(id==='@/lib/statistics-locale')return{statisticsText:(_,s)=>s,statisticsMessage:(_,s,args)=>args.reduce((v,a,i)=>v.replace('{'+i+'}',a),s),statisticsNumber:(_,n)=>String(n),statisticsMoney:(_,n)=>String(n),statisticsPercent:(_,n)=>String(n),statisticsStamp:()=>''};
  if(['./date-input','./statistics-calendar'].includes(id))return{__esModule:true,default:Nothing};
  if(id==='./booking-tag-filter')return{__esModule:true,default:Nothing,blankTagSelection:()=>({tagGroupId:'',tagPath:'[]',tagCoverage:'ANY'})};
  if(!id.startsWith('.')&&!id.startsWith('@/'))return native(id);
  const base=id.startsWith('@/')?id.slice(2):path.posix.normalize(path.posix.join(path.posix.dirname(file),id));
  return load(base+(path.extname(base)?'':fs.existsSync(base+'.tsx')?'.tsx':'.ts'));
 };
 let code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
 if(file.endsWith('financial-statistics.tsx'))code+='\nexports.View=FinancialStatisticsView;';
 if(file.endsWith('traveler-statistics.tsx'))code+='\nexports.View=TravelerStatisticsView;';
 class TestURL extends URL{static createObjectURL(blob){urls.push(blob);return'blob:synthetic'}static revokeObjectURL(){}}
 vm.runInNewContext(code,{module:m,exports:m.exports,require,Intl,Date,URL:TestURL,URLSearchParams,console,structuredClone,fetch:async(...args)=>{calls.push(args);return fetchHandler(...args)},setTimeout:fn=>fn(),document:{createElement:()=>({click(){downloads.push(this.download)}})}},{filename:file});
 return m.exports;
}
const Financial=load('components/financial-statistics.tsx'),Traveler=load('components/traveler-statistics.tsx'),core=load('lib/financial-statistics-core.ts'),period=load('lib/statistics-period.ts');
const choices={products:[{id:'private',title:'PRIVATE-UNBOOKED',status:'DRAFT'},{id:'public',title:'PUBLIC',status:'PUBLISHED'}],agencies:[],accounts:[],suppliers:[],operators:[],bookers:[]};
const filters=core.parseFinancialFilters(new URLSearchParams({from:'2026-12-01',to:'2026-12-31'}));
const raw={id:'booking-a',reference:'JT-OLD-REPORT',product_id:'public',product_title:'PUBLIC',service_date:'2026-12-14',created_at:1,status:'CONFIRMED',currency:'KRW',travelers:1,agency_id:'a',agency_name:'A',account_code:'MASTER',operator_id:'',operator_name:'',order_key:'JT:a',order_reference:'',category:'',region:'',quantity:1,unknown_quantity:0,unknown_classification:0,charge:1000,adjustment:0,receipts:0,refunds:0,supplier_cost:200,projected_cost:200,supplier_cash:0,operating_income:0,operating_cost:0,other_cash_in:0,other_cash_out:0,finance_review:0,cost_ready:1,purchase_count:0,pending_count:0,unknown_payment_time:0,unsupported_ledger_currency:0,billing_json:null};
const financial=core.buildFinancialStatistics([raw],filters,1).report;
const zero={bookings:1,orders:1,quantity:1,travelers:1,adults:1,children:0,infants:0,unclassifiedTravelers:0,unknownQuantityBookings:0,unknownClassificationBookings:0},p=period.countPeriod('2026-12-14','WEEK'),days=p.days.map(date=>({date,...zero}));
const traveler={asOf:1,period:p,totals:zero,statuses:['CONFIRMED'],products:[{id:'public',title:'OLD-TRAVELER-REPORT',totals:zero,days}],days,definitions:{}};
const defer=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return{promise,resolve,reject}};
const check=(value,label)=>{assert.ok(value,label);passed++;console.log('PASS '+label)};
const contents=n=>React.isValidElement(n)?React.Children.toArray(n.props.children).map(contents).join(''):String(n??'');
const nodes=(tree,predicate)=>{const out=[];function visit(n){if(!React.isValidElement(n))return;if(predicate(n))out.push(n);React.Children.forEach(n.props.children,visit)}visit(tree);return out};
const button=(tree,label)=>nodes(tree,n=>n.type==='button'&&contents(n).includes(label))[0];
function cleanup(){for(const e of effects)e?.cleanup?.();unmounted=true;}
function reset(){cleanup();states=[];effects=[];queue=[];cursor=0;calls=[];opens=[];downloads=[];urls=[];updatesAfterUnmount=0;unmounted=false;user={id:'statistics-reader',permissions:['statistics.read','statistics.financial.read','catalog.read']};handler=url=>Promise.resolve(url.includes('mode=choices')?structuredClone(choices):url.includes('/detail?')?{booking:{id:'booking-a'}}:url.includes('/financial?')?structuredClone(financial):structuredClone(traveler));fetchHandler=()=>Promise.resolve({ok:true,headers:new Headers(),blob:async()=>new Blob(['CSV'])});}
function draw(module){cursor=0;return module.View({subject:user.id,onOpen:booking=>opens.push(booking)})}
function flush(){const q=queue;queue=[];q.forEach(fn=>fn())}
const settle=async()=>{for(let i=0;i<4;i++)await new Promise(r=>setImmediate(r))};
async function mounted(module){let tree;for(let i=0;i<3;i++){tree=draw(module);flush();await settle()}return draw(module)}
async function report(module){let tree=await mounted(module);await nodes(tree,n=>n.type==='form')[0].props.onSubmit({preventDefault(){}});await settle();return draw(module)}

for(const [name,module,permission]of[['financial',Financial,'statistics.financial.read'],['traveler',Traveler,'statistics.read']]){
 reset();let first=module.default({onOpen(){}}),key=first.key;
 user={...user,permissions:[...user.permissions].reverse()};let reordered=module.default({onOpen(){}});
 check(key===reordered.key,name+': equivalent permission order retains the current report');
 user={...user,permissions:user.permissions.filter(p=>p!=='catalog.read')};let narrowed=module.default({onOpen(){}});
 check(narrowed.key!==key&&narrowed.type===first.type,name+': same-account permission change replaces all report state');
 user={...user,id:'other-reader'};check(module.default({onOpen(){}}).key!==narrowed.key,name+': another account replaces the report');
 user={...user,permissions:user.permissions.filter(p=>p!==permission)};check(module.default({onOpen(){}}).type===Denied,name+': revoked report permission renders no private report');
 user=null;check(module.default({onOpen(){}}).type===Denied,name+': signed-out identity renders no private report');

 reset();let tree=await report(module);
 check(contents(tree).includes(name==='financial'?'JT-OLD-REPORT':'OLD-TRAVELER-REPORT'),name+': authorized report renders before testing cleanup');
 check(calls.every(c=>c[3]==='statistics-reader'),name+': choices and report GETs pin the requesting subject');
 const held=defer();handler=()=>held.promise;
 const submit=nodes(tree,n=>n.type==='form')[0].props.onSubmit;const pending=submit({preventDefault(){}});
 cleanup();held.resolve(name==='financial'?financial:traveler);await pending;await settle();
 check(updatesAfterUnmount===0,name+': old successful report cannot update an unmounted permission scope');

 reset();tree=await mounted(module);const failed=defer();handler=()=>failed.promise;const rejection=nodes(tree,n=>n.type==='form')[0].props.onSubmit({preventDefault(){}});cleanup();failed.reject(Error('OLD_SCOPE_ERROR'));await rejection;await settle();
 check(updatesAfterUnmount===0,name+': old report failure cannot update errors or loading in a new scope');

 for(const outcome of ['success','error']){
  reset();const pendingChoices=defer();handler=()=>pendingChoices.promise;draw(module);flush();cleanup();if(outcome==='success')pendingChoices.resolve(choices);else pendingChoices.reject(Error('OLD_CHOICES_ERROR'));await settle();check(updatesAfterUnmount===0,name+': late choices '+outcome+' cannot repopulate private products or tags');
 }
 // A component key change creates a fresh hook state, as React reconciliation
 // does. The old instance is cleaned before mounting the narrower instance.
 reset();await report(module);cleanup();states=[];effects=[];queue=[];unmounted=false;user={...user,permissions:user.permissions.filter(p=>p!=='catalog.read')};handler=url=>Promise.resolve(url.includes('mode=choices')?{...choices,products:choices.products.filter(p=>p.id==='public')}:name==='financial'?financial:traveler);
 tree=await mounted(module);check(!contents(tree).includes('PRIVATE-UNBOOKED')&&!contents(tree).includes('JT-OLD-REPORT')&&!contents(tree).includes('OLD-TRAVELER-REPORT'),name+': new permission scope starts without old choices, selections or report');
}

for(const format of ['예약별 CSV','그룹별 CSV','일자별 CSV']){
 reset();let tree=await report(Financial),held=defer();fetchHandler=()=>held.promise;const event=button(tree,format);check(!!event,format+': actual export action exists');const pending=event.props.onClick();cleanup();held.resolve({ok:true,headers:new Headers(),blob:async()=>new Blob(['OLD_CSV'])});await pending;await settle();check(downloads.length===0&&urls.length===0&&updatesAfterUnmount===0,format+': response after scope cleanup cannot create or download a file');check(calls.at(-1)[1].headers['X-JHT-Subject']==='statistics-reader',format+': export pins the requesting subject');
}
reset();let tree=await report(Financial),blob=defer();fetchHandler=()=>Promise.resolve({ok:true,headers:new Headers(),blob:()=>blob.promise});let pending=button(tree,'예약별 CSV').props.onClick();await settle();cleanup();blob.resolve(new Blob(['LATE_BODY']));await pending;await settle();check(downloads.length===0&&urls.length===0&&updatesAfterUnmount===0,'CSV response headers before scope change and body after cannot trigger a download');
reset();tree=await report(Financial);await button(tree,'예약별 CSV').props.onClick();check(downloads.length===1&&urls.length===1,'current authorized CSV still creates exactly one download');

for(const outcome of ['success','error']){
 reset();tree=await report(Financial);const detail=defer();handler=()=>detail.promise;pending=button(tree,'JT-OLD-REPORT').props.onClick();cleanup();if(outcome==='success')detail.resolve({booking:{id:'old-booking'}});else detail.reject(Error('OLD_DETAIL_ERROR'));await pending;await settle();check(opens.length===0&&updatesAfterUnmount===0,'booking detail '+outcome+' after scope cleanup cannot open another parent modal or error');check(calls.at(-1)[3]==='statistics-reader','booking detail '+outcome+' pins the requesting subject');
}
reset();tree=await report(Financial);await button(tree,'JT-OLD-REPORT').props.onClick();check(opens.length===1&&opens[0].id==='booking-a','current authorized booking detail still opens');
cleanup();console.log(JSON.stringify({passed,scope:'Actual keyed statistics wrappers, hook lifecycle and async choices/report/error/CSV/detail handlers with deterministic transport; same-account permission downgrade, actor change, revocation, late response headers/body and subject pinning. Browser and actual HTTP remain separate.'}));
