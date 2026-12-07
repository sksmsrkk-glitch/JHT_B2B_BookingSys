import assert from 'node:assert/strict';
import {cashFixture} from './test-cash-movements.mjs';
const e=await cashFixture(),{sql,load,params,api}=e;let checks=0;
const check=(value,label)=>{assert.ok(value,label);checks++;console.log('PASS '+label)};
const report=async(extra={})=>{const r=await api(extra);assert.equal(r.status,200,await r.clone().text());return r.json()};
try{
 const before=sql.prepare('SELECT total_changes() n').get().n,data=await report();
 check(data.total===8&&data.summary.inflow===3120&&data.summary.outflow===420&&data.summary.net===2700&&data.summary.balance===-80,'signed cash totals exclude supplier account balance, accrual and duplicate linked journal');
 check(data.rows.some(r=>r.source==='settlement:receipt')&&!data.rows.some(r=>/before|after/.test(r.source)),'half-open KST boundary includes midnight and excludes previous/next day');
 check(data.rows.some(r=>r.source==='supplier:payment')&&data.rows.every(r=>r.bookingId==='own'),'cancelled booking and current draft purchase order retain recorded cash');
 check(data.rows.find(r=>r.source==='settlement:foreign').sourceMinor===150&&data.rows.find(r=>r.source==='supplier:payment').timezone==='America/New_York','original currency minor units and entered time zone retained');
 check(data.diagnostics.unknownActual===1&&data.diagnostics.undated===1,'unknown actual times are counted without invented date allocation');
 check((await report({basis:'RECORDED'})).total===9&&(await report({basis:'UNDATED'})).rows[0].source==='settlement:undated','recorded-time and wholly undated views use separate contracts');
 const all=await report({state:'ALL'}),voided=await report({state:'VOIDED'});
 check(all.total===9&&all.summary.net===2700&&all.summary.voided===1&&voided.summary.net===0&&voided.summary.voided===1,'voided records visible on request but never affect totals');
 check((await report({party:'CUSTOMER'})).summary.net===2900&&(await report({party:'SUPPLIER'})).summary.net===-250&&(await report({party:'OTHER'})).summary.net===50,'party filters and totals agree');
 check((await report({q:'%'})).total===0&&(await report({q:'_'})).total===0&&(await report({q:'Cash supplier'})).total===3,'literal wildcard search and supplier counterparty matching');
 const body=JSON.stringify(data);check(!/internalMemo|contactEmail|actor|attachment|bank|Original literal guest note/.test(body),'response exposes no actor, guest notes, bank references or evidence attachments');
 for(const locale of ['ko','en','zh-CN','ja','id','es']){const r=await api({locale,format:'csv'}),text=await r.text();check(r.status===200&&r.headers.get('Cache-Control').includes('no-store')&&text.includes("'=Cash product")&&(locale==='ko'||!/[가-힣]/.test(text)),'localized formula-safe private CSV '+locale)}
 check(sql.prepare('SELECT total_changes() n').get().n===before,'report, search, pagination and CSV reads perform no SQL writes');
 const parser=load('lib/cash-movements-core.ts').parseCashFilters;
 for(const extra of [{from:'2030-02-30'},{from:'2029-01-01',to:'2030-01-02'},{basis:'SERVICE'},{page:'0'},{page:'01'},{locale:'xx'},{format:'xlsx'},{unknown:'x'},{q:'\n'}])assert.throws(()=>parser(params(extra)),/CASH_INPUT/);
 assert.throws(()=>parser(new URLSearchParams(params()+'&party=ALL&party=OTHER')),/CASH_INPUT/);check(true,'strict dates, maximum period, duplicate/unknown keys and enum validation');
 check((await api({page:'2'})).status===400,'out-of-range page rejected instead of silently clamped');
 check((await api({},'wrong')).status===401&&(await api({},null)).status===401,'actor header mismatch and omission rejected');
 for(const id of ['master','sub','outsider','nobody']){e.setUser({userId:id,email:id+'@example.test'});check((await api({},id)).status===403,'partner/non-staff cannot view cross-agency cash '+id)}
 e.setUser({userId:'cash-reader',email:'reader@example.test'});check((await api({},'cash-reader')).status===200,'read-only financial statistics role can view cash');
 e.hooks.beforeBatch=()=>{sql.exec("UPDATE staff_roles SET revision=revision+1 WHERE id='cash-role'");e.hooks.beforeBatch=null};check((await api({format:'csv',q:'no-result'},'cash-reader')).status===403,'role change before batch suppresses even empty CSV');
 e.setUser({userId:'qa-admin',email:'admin@example.test'});
 sql.exec("UPDATE settlement_entries SET journal_id='missing' WHERE id='foreign'");check((await api()).status===409,'broken linked journal fails review without a partial total');sql.exec("UPDATE settlement_entries SET journal_id='linked' WHERE id='foreign'");
 sql.exec("UPDATE supplier_payments SET actual_krw=1.25 WHERE id='payment'");check((await api()).status===409,'fractional KRW cash rejects instead of rounding');sql.exec("UPDATE supplier_payments SET actual_krw=300 WHERE id='payment'");
 assert.throws(()=>load('lib/cash-movements-core.ts').cashSummary([{amountKrw:Number.MAX_SAFE_INTEGER,voidedAt:0,channel:'OFFLINE'},{amountKrw:1,voidedAt:0,channel:'OFFLINE'}]),/CASH_OVERFLOW/);check(true,'BigInt total detects safe integer overflow');
 const queries=load('lib/cash-movements.ts');for(const basis of ['OCCURRED','RECORDED']){const query=queries.cashQuery(parser(params({basis}))),plan=sql.prepare('EXPLAIN QUERY PLAN '+query.sql).all(...query.args).map(r=>r.detail).join(' ');check(['settlement','supplier','agent'].every(prefix=>plan.includes(prefix+'_cash_'+(basis==='OCCURRED'?'actual':'recorded'))),'event-date indexes used on all three sources '+basis)}
 // Independent records across many bookings must not inherit a booking-list limit.
 const fields=sql.prepare('PRAGMA table_info(settlement_entries)').all().map(c=>c.name),source=sql.prepare("SELECT * FROM settlement_entries WHERE id='receipt'").get();
 sql.exec('BEGIN');const add=sql.prepare('INSERT INTO settlement_entries('+fields.join(',')+') VALUES('+fields.map(()=>'?').join(',')+')');for(let i=0;i<10001;i++)add.run(...fields.map(k=>k==='id'||k==='request_key'?'limit-'+i:source[k]));sql.exec('COMMIT');
 check((await api({format:'csv'})).status===413,'over 10,000 events fails explicitly without truncating CSV');
 sql.exec("DELETE FROM settlement_entries WHERE id LIKE 'limit-%'");
 const post=await load('app/api/admin/statistics/cash/route.ts').POST(new Request('http://localhost/api/admin/statistics/cash',{method:'POST',body:'{}'}));check(post.status===405&&post.headers.get('Allow')==='GET','HTTP route is read-only');
 // Reads themselves made no business changes before the intentional role/corruption fixtures.
 check(e.counts.providerCalls===0&&e.counts.r2Reads===0&&e.counts.r2Writes===0,'no provider, attachment, storage or payment calls');
 console.log('CASH_MOVEMENTS_PASS '+checks+'; initial total_changes='+before);
}finally{e.close()}
