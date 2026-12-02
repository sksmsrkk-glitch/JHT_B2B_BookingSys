import assert from 'node:assert/strict';
import {reservationDisplayFixture} from './test-reservation-display.mjs';

let actor={userId:'master',email:'master@example.test'},passed=0;
const e=await reservationDisplayFixture({'@/app/chatgpt-auth':{getChatGPTUser:async()=>actor}}),{load,sql}=e,service=load('lib/service.ts');
const check=async(label,fn)=>{await fn();passed++;console.log('PASS '+label);};
const call=async(action,params,who='master')=>{
 actor=who?{userId:who,email:who+'@example.test'}:null;
 const response=await service.api(new Request('http://owned.test/api/owned?'+new URLSearchParams(params),{headers:{'X-JHT-Subject':actor?.userId??''}}),action);
 return {status:response.status,data:await response.json()};
};
const legacyContent={richHtml:'<p>'+('한字 booking content '.repeat(1600))+'</p>',itinerary:[{title:'Frozen stop',time:'09:00',description:'Immutable itinerary'}]};
const shapes=[legacyContent,{...legacyContent,richSections:{description:'Frozen section'}},null,undefined];
for(const [index,id] of ['own','sub-booking','outside'].entries()){
 const snapshot=structuredClone(e.snapshot);snapshot.product.content=shapes[index];
 sql.prepare('UPDATE bookings SET snapshot=? WHERE id=?').run(JSON.stringify(snapshot),id);
}
const base=sql.prepare("SELECT * FROM bookings WHERE id='own'").get();
for(let i=0;i<55;i++){
 const snapshot=structuredClone(e.snapshot);snapshot.product.content=shapes[i%shapes.length];
 e.insert('bookings',{...base,id:'page-'+i,reference:'JT-page-'+i,quote_id:'q-page-'+i,idempotency_key:'key-page-'+i,fingerprint:'fp-page-'+i,snapshot:JSON.stringify(snapshot),created_at:100+i});
}
const storedBefore=sql.prepare('SELECT * FROM bookings ORDER BY id').all();
const expectedSummary=(data,who)=>({...structuredClone(data),listView:'summary-v1',viewerSubject:who,bookings:data.bookings.map(b=>{const copy=structuredClone(b);delete copy.snapshot.product.content;copy.snapshotSummary=true;return copy;})});

for(const locale of ['ko','en','zh-CN','ja','id','es'])await check(locale+' real handlers preserve every row, selected fare, display overlay and scope in summary-v1',async()=>{
 for(const [who,action,total] of [['master','bookings-get',57],['sub','bookings-get',1],['outsider','bookings-get',1],['qa-admin','admin',58]]){
  for(const page of [1,2]){
   const params={page:String(page),locale},legacy=await call(action,params,who),summary=await call(action,{...params,view:'summary-v1'},who);
   assert.equal(legacy.status,200,JSON.stringify(legacy));assert.equal(summary.status,200,JSON.stringify(summary));
   assert.equal(summary.data.total,total);assert.deepEqual(summary.data,expectedSummary(legacy.data,who));
   assert.ok(summary.data.bookings.every(b=>b.snapshot.product.content===undefined&&b.snapshotSummary===true));
  }
 }
});
await check('all content shapes shrink before actual SQLite result serialization, not after a full D1 response',async()=>{
 const {bookingListSummaryProjectionSql}=load('lib/booking-list-projection.ts'),rows=(await e.env.DB.prepare('SELECT '+bookingListSummaryProjectionSql+' FROM bookings b ORDER BY b.id LIMIT 50').all()).results;
 const rawBytes=sql.prepare('SELECT SUM(length(CAST(snapshot AS BLOB))) bytes FROM (SELECT snapshot FROM bookings ORDER BY id LIMIT 50)').get().bytes;
 assert.equal(rows.length,50);assert.ok(rows.every(r=>r.snapshot_summary===1&&JSON.parse(r.snapshot).product.content===undefined));
 const summaryBytes=Buffer.byteLength(JSON.stringify(rows));assert.ok(summaryBytes<rawBytes/2);console.log(JSON.stringify({storedSnapshotBytes:rawBytes,sqlSummaryBytes:summaryBytes}));
});
await check('unlocalized summary adds its caller and final access fence while retaining literal source labels',async()=>{
 const legacy=await call('bookings-get',{}),summary=await call('bookings-get',{view:'summary-v1'});
 assert.equal(summary.status,200);assert.deepEqual(summary.data,expectedSummary(legacy.data,'master'));assert.equal(summary.data.bookings[0].snapshot.displayText,undefined);
});
await check('search/status/page conditions, empty results and totals use the same summary source',async()=>{
 for(const params of [{q:'JT-page-2'},{status:'CONFIRMED'},{q:'JT-outside'},{page:'3'}]){
  const legacy=await call('bookings-get',{...params,locale:'ja'}),summary=await call('bookings-get',{...params,locale:'ja',view:'summary-v1'});
  assert.equal(summary.status,200);assert.deepEqual(summary.data,expectedSummary(legacy.data,'master'));
 }
});
await check('an unknown or SQL-shaped view remains the original compatible view, never an SQL fragment',async()=>{
 const before=await call('bookings-get',{locale:'en'}),unknown=await call('bookings-get',{locale:'en',view:"summary-v1'; DROP TABLE bookings;--"});
 assert.deepEqual(unknown,before);assert.equal(sql.prepare('SELECT COUNT(*) n FROM bookings').get().n,58);
});
await check('anonymous, wrong optional subject and unauthorized staff cannot read summary data',async()=>{
 assert.equal((await call('bookings-get',{view:'summary-v1'},null)).status,401);
 actor={userId:'master',email:'master@example.test'};
 const response=await service.api(new Request('http://owned.test/api/owned?view=summary-v1&locale=ja',{headers:{'X-JHT-Subject':'outsider'}}),'bookings-get');assert.equal(response.status,401);
 assert.equal((await call('admin',{view:'summary-v1'},'master')).status,403);
});
for(const view of ['', 'summary-v1'])for(const locale of ['', 'ja'])for(const page of ['1','3'])await check((view||'legacy')+' '+(locale||'unlocalized')+' page '+page+' Master-to-Sub downgrade during the actual list read rejects old rows and total',async()=>{
 let changed=false;e.hooks.beforeBatch=statements=>{if(!changed&&statements.some(s=>s.query.includes('SELECT COUNT(*) AS total FROM bookings b'))){changed=true;sql.prepare("UPDATE partner_accounts SET role='SUB' WHERE id='master'").run();}};
 const response=await call('bookings-get',{page,...(view?{view}:{}),...(locale?{locale}:{})});e.hooks.beforeBatch=null;sql.prepare("UPDATE partner_accounts SET role='MASTER' WHERE id='master'").run();
 assert.equal(changed,true);assert.equal(response.status,403);assert.equal(response.data.bookings,undefined);assert.equal(response.data.total,undefined);
});
await check('company suspension during translated display I/O returns no previous summary',async()=>{
 let changed=false;e.hooks.beforeBatch=statements=>{if(!changed&&statements.some(s=>s.query.includes('FROM product_translations'))){changed=true;sql.prepare("UPDATE partner_agencies SET status='SUSPENDED' WHERE id='agency'").run();}};
 const response=await call('bookings-get',{view:'summary-v1',locale:'ja'});e.hooks.beforeBatch=null;sql.prepare("UPDATE partner_agencies SET status='APPROVED' WHERE id='agency'").run();
 assert.equal(changed,true);assert.equal(response.status,403);assert.equal(response.data.bookings,undefined);
});
e.insert('staff_roles',{id:'summary-reader',name:'Owned reader',description:'Owned fixture',permissions:JSON.stringify(['bookings.read']),status:'ACTIVE',revision:1,created_at:1,updated_at:1});
e.insert('staff_accounts',{id:'summary-staff',user_id:'reader',email:'reader@example.test',name:'Reader',invite_hash:'',invite_expires_at:0,request_key:'summary-reader',request_fingerprint:'owned',role_id:'summary-reader',status:'ACTIVE',revision:1,created_at:1,updated_at:1});
await check('staff role revision changes invalidate a summary after its SQL selection',async()=>{
 let changed=false;e.hooks.beforeBatch=statements=>{if(!changed&&statements.some(s=>s.query.includes('SELECT COUNT(*) AS total FROM bookings b'))){changed=true;sql.prepare("UPDATE staff_roles SET revision=revision+1,permissions='[]' WHERE id='summary-reader'").run();}};
 const response=await call('admin',{view:'summary-v1'},'reader');e.hooks.beforeBatch=null;
 assert.equal(changed,true);assert.equal(response.status,403);assert.equal(response.data.bookings,undefined);assert.equal(response.data.total,undefined);
});
await check('full original snapshot bytes and all booking columns remain unchanged after every summary read',()=>{
 assert.deepEqual(sql.prepare('SELECT * FROM bookings ORDER BY id').all(),storedBefore);
 const full=load('lib/reservation-workflow.ts').serializeBooking(sql.prepare("SELECT * FROM bookings WHERE id='own'").get());assert.deepEqual(full.snapshot.product.content,legacyContent);assert.equal(full.snapshotSummary,undefined);
});
await check('historical minimal or null product snapshots retain their exact shape in the SQL view',async()=>{
 const {bookingListSummaryProjectionSql}=load('lib/booking-list-projection.ts'),{serializeBooking}=load('lib/reservation-workflow.ts');
 for(const [index,snapshot]of [{},{product:null},null,{product:{id:'old-product'}}].entries()){
  const id='historical-shape-'+index;e.insert('bookings',{...base,id,reference:'JT-'+id,quote_id:'q-'+id,idempotency_key:'key-'+id,fingerprint:'fp-'+id,snapshot:JSON.stringify(snapshot)});
  const row=await e.env.DB.prepare('SELECT '+bookingListSummaryProjectionSql+' FROM bookings b WHERE b.id=?').bind(id).first();
  assert.deepEqual(serializeBooking(row).snapshot,snapshot);assert.equal(serializeBooking(row).snapshotSummary,true);sql.prepare('DELETE FROM bookings WHERE id=?').run(id);
 }
 assert.deepEqual(sql.prepare('SELECT * FROM bookings ORDER BY id').all(),storedBefore);
});
assert.equal(e.counts.providerCalls,0);assert.equal(e.counts.r2Writes,0);e.close();
console.log(JSON.stringify({passed,scope:'Actual SQLite/service reads; all six locales, canonical content/money/selection compatibility, pagination, Master/Sub/company/staff fences and no stored booking writes. Browser, full Worker HTTP and deployment evidence are separate.'}));
