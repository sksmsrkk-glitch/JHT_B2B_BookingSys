import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import React from 'react';
import ts from 'typescript';
const native=createRequire(import.meta.url),cache=new Map(),states=[],effects=[],calls=[];
let cursor=0,queued=[],passed=0,catalogChanges=0,user={id:'writer',permissions:['catalog.read','catalog.write','pricing.read','pricing.write','inventory.read','inventory.write']},handler;
const same=(a,b)=>a&&b&&a.length===b.length&&a.every((x,i)=>Object.is(x,b[i]));
const hooks={...React,useState(initial){const i=cursor++;if(!Object.hasOwn(states,i))states[i]=typeof initial==='function'?initial():initial;return[states[i],v=>{states[i]=typeof v==='function'?v(states[i]):v}]},useRef(initial){const i=cursor++;if(!Object.hasOwn(states,i))states[i]={current:initial};return states[i]},useEffect(fn,deps){const i=cursor++;if(!effects[i]||!same(effects[i].deps,deps))queued.push(()=>{effects[i]?.cleanup?.();effects[i]={deps,cleanup:fn()}})}};
const Nothing=()=>null,CalendarControls=()=>null;
function load(file){if(cache.has(file))return cache.get(file).exports;const m={exports:{}};cache.set(file,m);let code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
 if(file.endsWith('commerce-admin.tsx'))code+='\nexports.Operations=CommerceOperations;';
 if(file.endsWith('selling-admin.tsx'))code+='\nexports.Operations=typeof SellingOperations===\'function\'?SellingOperations:SellingAdmin;';
 const req=id=>{if(id==='react')return hooks;if(id.endsWith('.css'))return{};if(id==='./i18n')return{useI18n:()=>({locale:'en',t:v=>v})};if(id==='./admin-permissions')return{useAdminPermissions:()=>({user,can:p=>user?.permissions.includes(p),canAction:()=>!!user?.permissions.includes('pricing.write')})};if(id==='@/lib/client')return{request:async(...args)=>{calls.push(args);return handler(...args)},money:v=>String(v)};
  if(id==='./admin-sale-calendar')return{SaleCalendarControls:CalendarControls,SaleCalendarWeekdays:Nothing,SaleHolidayIndex:Nothing,SaleCalendarLegend:Nothing,useSaleHolidayCountry:()=>({country:'US',choose(){}}),saleWeekdays:()=>['Su','Mo','Tu','We','Th','Fr','Sa'],saleCalendarOffset:()=>0,saleDayAttributes:date=>({'data-date':date}),saleCalendarUsage:()=>''};
  if(id.startsWith('./')&&file.startsWith('components/')&&!id.includes('admin-read'))return new Proxy({__esModule:true,default:Nothing},{get:(o,k)=>o[k]??Nothing});
  if(!id.startsWith('.')&&!id.startsWith('@/'))return native(id);let target=id.startsWith('@/')?id.slice(2):path.posix.normalize(path.posix.join(path.posix.dirname(file),id));if(!path.extname(target))target+=fs.existsSync(target+'.tsx')?'.tsx':'.ts';return load(target)};
 vm.runInNewContext(code,{module:m,exports:m.exports,require:req,crypto,Intl,Date,URL,URLSearchParams,console,structuredClone,window:{location:{search:''}}},{filename:file});return m.exports;}
const Commerce=load('components/commerce-admin.tsx').Operations,Selling=load('components/selling-admin.tsx').Operations,defaults=load('lib/selling-defaults.ts');
const products=['a','b'].map(id=>({id,title:'Product '+id,price:10000,currency:'KRW',unit:'PERSON',maxPeople:20,status:'PUBLISHED',media:[]}));
const model=defaults.newModel(products[0],v=>v);model.enabled=true;
const response=(product='a',month='2026-12',revision=1)=>{const copy=structuredClone(model);copy.pools[0].name='Pool '+product;return{products,product:products.find(p=>p.id===product),model:copy,currency:'KRW',revision,currencies:{KRW:1},promotions:[],audit:[],calendar:[{date:month+'-15',price:revision,capacity:20,remaining:20,used:0,configured:true}],days:[{date:month+'-15',slotId:model.pools[0].slots[0].id,adultPrice:revision,configured:true,poolConfigured:true,remaining:20}],poolDays:[{date:month+'-15',configured:true,remaining:20}]}};
const nodes=(tree,p)=>{const out=[];function walk(n){if(!React.isValidElement(n))return;if(p(n))out.push(n);React.Children.forEach(n.props.children,walk)}walk(tree);return out};
const draw=(Component=Commerce,section='pricing')=>{cursor=0;return Component({section,onCatalogChange:()=>{catalogChanges++}})};
const flush=()=>{const q=queued;queued=[];q.forEach(f=>f())},settle=async()=>{for(let i=0;i<5;i++)await new Promise(r=>setImmediate(r))};
const check=(value,label)=>{assert.ok(value,label);passed++;console.log('PASS '+label)},defer=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return{promise,resolve,reject}};
const query=p=>{const q=new URL('https://qa.invalid'+p).searchParams;return{product:q.get('productId')||'a',month:(q.get('from')||'2026-12').slice(0,7)}};
function reset(){effects.forEach(e=>e?.cleanup?.());states.length=0;effects.length=0;calls.length=0;queued=[];catalogChanges=0;user={id:'writer',permissions:['catalog.read','catalog.write','pricing.read','pricing.write','inventory.read','inventory.write']};handler=p=>{const q=query(p);return Promise.resolve(response(q.product,q.month))};}
async function mounted(Component=Commerce,section='pricing'){let tree;for(let i=0;i<6;i++){tree=draw(Component,section);flush();await settle()}return draw(Component,section)}
const calendar=tree=>nodes(tree,n=>n.type===CalendarControls)[0],dates=tree=>nodes(tree,n=>n.type==='button'&&n.props['data-date']).map(n=>n.props['data-date']);
reset();let tree=await mounted();check(dates(tree).length===1,'initial current commerce data is visible');
const january=defer();handler=p=>query(p).month==='2027-01'?january.promise:Promise.resolve(response(query(p).product,query(p).month,2));
calendar(tree).props.onChange('2027-01');tree=draw();flush();await settle();
// Retain the current control tree before resolving the new month.
const pendingTree=tree;
if(calendar(tree)){calendar(tree).props.onChange('2027-02');tree=draw();flush();await settle();tree=draw();}
else{january.resolve(response('a','2027-01'));await settle();tree=draw();calendar(tree).props.onChange('2027-02');tree=draw();flush();await settle();tree=draw();}
january.resolve(response('a','2027-01',99));await settle();tree=draw();
check(dates(tree).every(d=>d.startsWith('2027-02'))&&dates(tree).length===1,'late January response cannot replace the selected February calendar');
check(dates(pendingTree).length===0,'changing month masks previous-month editable dates before effects');
const contents=n=>React.Children.toArray(n?.props?.children).map(c=>React.isValidElement(c)?contents(c):String(c??'')).join('');
const button=(tree,label)=>nodes(tree,n=>n.type==='button'&&contents(n).includes(label))[0];
async function openSelling(view){let tree=await mounted(Selling);button(tree,view==='options'?'옵션별 요금·판매일':'공유 재고 캘린더').props.onClick();return mounted(Selling)}
for(const [kind,Component,section] of [['legacy-price',Commerce,'pricing'],['legacy-stock',Commerce,'inventory'],['option',Selling,'options'],['shared-pool',Selling,'pools']]){
 reset();tree=Component===Selling?await openSelling(section):await mounted(Component,section);
 const old=defer();handler=p=>query(p).month==='2027-01'?old.promise:Promise.resolve(response(query(p).product,query(p).month,2));
 calendar(tree).props.onChange('2027-01');tree=draw(Component,Component===Selling?'pricing':section);
 check(dates(tree).length===0,kind+': old editable dates disappear synchronously');
 check(!calendar(tree).props.disabled,kind+': month remains selectable while reads are pending');
 flush();await settle();calendar(tree).props.onChange('2027-02');tree=draw(Component,Component===Selling?'pricing':section);flush();await settle();tree=draw(Component,Component===Selling?'pricing':section);
 old.resolve(response('a','2027-01',99));await settle();tree=draw(Component,Component===Selling?'pricing':section);
 check(dates(tree).length===1&&dates(tree)[0]==='2027-02-15',kind+': late January cannot replace February');
 check(calls.filter(c=>!c[1]).every(c=>c[3]==='writer'),kind+': every GET is bound to the requesting account');
 const staleFailure=defer();handler=p=>query(p).month==='2027-03'?staleFailure.promise:Promise.resolve(response(query(p).product,query(p).month,3));
 calendar(tree).props.onChange('2027-03');tree=draw(Component,Component===Selling?'pricing':section);flush();await settle();calendar(tree).props.onChange('2027-04');tree=draw(Component,Component===Selling?'pricing':section);flush();await settle();
 staleFailure.reject(Error('OLD_MONTH_ERROR'));await settle();tree=draw(Component,Component===Selling?'pricing':section);
 check(dates(tree)[0]==='2027-04-15'&&!contents(tree).includes('OLD_MONTH_ERROR'),kind+': old request failure cannot contaminate the current month');
}
for(const Component of [Commerce,Selling]){
 reset();tree=await mounted(Component);const old=defer();handler=p=>query(p).product==='a'?old.promise:Promise.resolve(response('b',query(p).month,2));
 const refresh=button(tree,'새로고침');refresh.props.onClick();await settle();
 const product=nodes(tree,n=>n.type==='select'&&n.props.value==='a')[0];product.props.onChange({target:{value:'b'}});tree=draw(Component);flush();await settle();tree=await mounted(Component);
 old.resolve(response('a','2026-12',99));await settle();tree=draw(Component);
 check(nodes(tree,n=>n.type==='select'&&n.props.value==='b').length===1,(Component===Commerce?'commerce':'selling')+': late previous product does not reset the selector');
 check(Component===Commerce?nodes(tree,n=>n.type==='strong'&&n.props.children==='2').length>0:nodes(tree,n=>n.type==='input'&&n.props.value==='Pool b').length===1,(Component===Commerce?'commerce':'selling')+': selected product values survive a late prior-product response');
}
reset();handler=()=>Promise.reject(Error('INITIAL_FAILED'));tree=await mounted();check(contents(tree).includes('INITIAL_FAILED')&&!button(tree,'새로고침').props.disabled,'initial read failure provides an enabled retry');handler=()=>Promise.resolve(response());button(tree,'새로고침').props.onClick();await settle();tree=await mounted();check(dates(tree).length===1&&!contents(tree).includes('INITIAL_FAILED'),'retry recovers without remounting or editing data');
for(const Component of [Commerce,Selling]){
 reset();tree=await mounted(Component);const before=calls.length,old=defer();handler=()=>old.promise;button(tree,'새로고침').props.onClick();await settle();effects.forEach(e=>e?.cleanup?.());const beforeState=JSON.stringify(states);old.resolve(response('a','2026-12',88));await settle();
 check(JSON.stringify(states)===beforeState&&calls.length===before+1,(Component===Commerce?'commerce':'selling')+': unmounted response cannot update state or trigger new requests');
}
// A real BulkEditor receives this actual mutation callback; exercise duplicate clicks and navigation during its POST.
reset();user.permissions.push('fx.write');tree=await mounted();button(tree,'기간·요일 일괄 변경').props.onClick();tree=draw();let bulk=nodes(tree,n=>n.props.act&&n.props.mode==='pricing')[0],post=defer();handler=(p,b)=>b?post.promise:Promise.resolve(response('a','2026-12',2));
const first=bulk.props.act({op:'calendar-apply',productId:'a',from:'2026-12-15',to:'2026-12-15',weekdays:[2],fields:['price'],price:18000}),second=bulk.props.act({op:'calendar-apply',productId:'a'});
check(calls.filter(c=>c[1]).length===1&&calls.find(c=>c[1])[3]==='writer','double apply sends one POST bound to the original account');
tree=draw(Commerce,'fx');flush();await settle();const afterNavigation=calls.length;post.resolve({ok:true});await Promise.all([first,second]);await settle();tree=draw(Commerce,'fx');
check(calls.length===afterNavigation&&catalogChanges===0&&!contents(tree).includes('변경 사항을 저장했습니다.'),'late save from a previous section cannot reload or announce success in the new section');
check(!nodes(tree,n=>n.props.act&&n.props.data)[0]?.props.busy,'new section is not left locked by the previous pending operation');
for(const file of ['components/commerce-admin.tsx','components/selling-admin.tsx']){
 reset();cursor=0;const wrapper=load(file).default,first=wrapper({section:'pricing',onCatalogChange(){}}),writerKey=first.key;user={...user,id:'other'};cursor=0;const other=wrapper({section:'pricing',onCatalogChange(){}});user={...user,permissions:['catalog.read']};cursor=0;const readonly=wrapper({section:'pricing',onCatalogChange(){}});
 check(writerKey!==other.key&&other.key!==readonly.key,file+': account and permission changes synchronously replace the editor instance');
}
reset();handler=()=>Promise.reject(Error('INDEX_FAILED'));tree=await mounted(Selling);check(contents(tree).includes('INDEX_FAILED')&&!button(tree,'새로고침').props.disabled,'selling product-index failure provides an enabled retry');handler=p=>Promise.resolve(response(query(p).product,query(p).month));button(tree,'새로고침').props.onClick();tree=await mounted(Selling);check(nodes(tree,n=>n.type==='input'&&n.props.value==='Pool a').length===1,'selling retry loads the selected product and its current configuration');
reset();tree=await mounted(Selling);nodes(tree,n=>n.type==='input'&&n.props.value==='Pool a')[0].props.onChange({target:{value:'Edited pool'}});tree=draw(Selling);post=defer();handler=(p,b)=>b?post.promise:Promise.resolve(response());const save=button(tree,'구성 저장');save.props.onClick();save.props.onClick();tree=draw(Selling);
check(calls.filter(c=>c[1]).length===1&&calls.find(c=>c[1])[3]==='writer','selling duplicate save freezes one account-bound POST');
check(nodes(tree,n=>n.type==='fieldset'&&n.props.className==='sv-config')[0].props.disabled,'selling draft inputs lock while their save is pending');
effects.forEach(e=>e?.cleanup?.());const afterUnmount=calls.length;post.resolve({ok:true});await settle();check(calls.length===afterUnmount&&catalogChanges===0,'selling save after unmount cannot issue a follow-up GET or refresh another editor');
for(const Component of [Commerce,Selling]){
 reset();tree=await mounted(Component);const slow=defer();let n=0;handler=p=>++n===1?slow.promise:Promise.resolve(response('a','2026-12',77));const refresh=button(tree,'새로고침');refresh.props.onClick();refresh.props.onClick();await settle();slow.reject(Error('STALE_REFRESH_ERROR'));await settle();tree=draw(Component);
 check(!contents(tree).includes('STALE_REFRESH_ERROR')&&(Component===Selling?nodes(tree,n=>n.type==='input'&&n.props.value==='Pool a').length===1:dates(tree).length===1),(Component===Commerce?'commerce':'selling')+': same-selection refresh takes only the latest success or error');
}
console.log(JSON.stringify({passed,scope:'Actual admin React handlers: four calendars, product/month races, stale errors/unmounts, account boundaries, duplicate apply and late save navigation. All requests mocked; browser and actual local HTTP are separate.'}));
