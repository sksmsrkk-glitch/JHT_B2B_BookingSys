import assert from 'node:assert/strict';
import {channelClient} from './test-channel-sku-client.mjs';
const h=channelClient({componentFile:'components/cash-movements.tsx'});let checks=0;
const check=(v,label)=>{assert.ok(v,label);checks++;console.log('PASS '+label)},defer=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve}};
const sample={rows:[{source:'settlement:test',bookingId:'b',reference:'JT-TEST',product:'Owned product',counterparty:'Owned agency',effect:'RECEIPT',currency:'KRW',sourceMinor:1200,amountKrw:1200,occurredOn:'2030-01-02',occurredAt:1893510000000,createdAt:1893510000000,timezone:'Asia/Seoul',voidedAt:0,channel:'OFFLINE'}],summary:{inflow:1200,outflow:0,net:1200,balance:0,voided:0},diagnostics:{unknownActual:1,undated:2},total:1,page:1,pages:1,asOf:1893510000000};
const draw=subject=>h.draw('CashMovementsView',{subject:subject??'writer'}),buttons=t=>h.walk(t,n=>n.type==='button'),search=t=>buttons(t)[0],csv=t=>buttons(t)[1];
try{
 for(const locale of ['ko','en','zh-CN','ja','id','es']){
  h.reset();h.setLocale(locale);h.setHandler(async()=>sample);let tree=draw();h.flush();tree=draw();await search(tree).props.onClick();await h.settle();tree=draw();
  check(h.text(tree).includes('JT-TEST')&&(locale==='ko'||!/[가-힣]/.test(h.text(tree)))&&h.calls().at(-1)[3]==='writer','actual hook render and actor-bound request in '+locale);
  const date=h.walk(tree,n=>typeof n.type==='function'&&n.props.onValueChange)[0];check(date&&date.props['aria-label']&&!/[가-힣]/.test(locale==='ko'?'':date.props['aria-label']),'localized calendar control label '+locale);
  const q=h.walk(tree,n=>n.type==='input')[0];q.props.onChange({target:{value:'changed'}});tree=draw();check(csv(tree).props.disabled&&h.walk(tree,n=>n.props.role==='status').length===1,'edited filters prevent exporting prior results '+locale);
 }
 h.reset();h.setLocale('en');let tree=draw();h.flush();const old=defer(),latest=defer();let call=0;h.setHandler(()=>++call===1?old.promise:latest.promise);
 const first=search(tree).props.onClick();tree=draw();const input=h.walk(tree,n=>n.type==='input')[0];input.props.onChange({target:{value:'new'}});tree=draw();const second=search(tree).props.onClick();latest.resolve({...sample,rows:sample.rows.map(r=>({...r,reference:'NEW'}))});await second;old.resolve({...sample,rows:sample.rows.map(r=>({...r,reference:'OLD'}))});await first;tree=draw();check(h.text(tree).includes('NEW')&&!h.text(tree).includes('OLD'),'late earlier search cannot overwrite latest filter results');
 const pending=defer();h.setFetchHandler(()=>pending.promise);const exporting=csv(tree).props.onClick();h.setLocale('ja');tree=draw();check(!h.text(tree).includes('NEW'),'language switch immediately hides old report before effect cleanup');h.flush();pending.resolve({ok:true,blob:async()=>{throw Error('Stale CSV must not read blob')}});await exporting;check(!h.text(draw()).includes('NEW'),'late CSV response after language change is ignored');check(!search(draw()).props.disabled,'language switch during CSV releases busy state for another search');
 h.reset();h.setLocale('en');tree=draw('actor-A');h.flush();const a=defer();h.setHandler(()=>a.promise);const loading=search(tree).props.onClick();draw('actor-B');h.flush();draw('actor-A');h.flush();a.resolve(sample);await loading;check(!h.text(draw('actor-A')).includes('JT-TEST'),'A-B-A actor switch rejects stale response by epoch');
 h.reset();h.setUser({id:'partner',permissions:[]});check(h.draw('default').type.name==='AdminAccessMessage','partner cannot mount finance reader');
 console.log('CASH_MOVEMENTS_CLIENT_PASS '+checks);
}finally{h.cleanup()}
