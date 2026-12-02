import assert from 'node:assert/strict';
const origin=process.env.TEST_ORIGIN||'http://127.0.0.1:8787';
if(!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin))throw Error('Only a local synthetic booking fixture is allowed.');
const actor={'oai-authenticated-user-id':'qa-admin','oai-authenticated-user-email':'admin@example.test','X-JHT-Subject':'qa-admin'};
let passed=0;const check=async(label,fn)=>{await fn();passed++;console.log('PASS '+label);};
const get=async(path,headers=actor)=>{const response=await fetch(origin+path,{headers,signal:AbortSignal.timeout(60000)});return {status:response.status,data:await response.json()};};
const list=async(params)=>{const response=await get('/api/admin/bookings?'+new URLSearchParams(params));assert.equal(response.status,200,JSON.stringify(response));return response.data;};
const expectedSummary=data=>({...structuredClone(data),listView:'summary-v1',viewerSubject:'qa-admin',bookings:data.bookings.map(b=>{const copy=structuredClone(b);if(copy.snapshot?.product&&typeof copy.snapshot.product==='object')delete copy.snapshot.product.content;copy.snapshotSummary=true;return copy;})});
const initial=await list({});assert.ok(initial.total>0,'Prior integration suites must provide actual bookings');
for(const locale of ['ko','en','zh-CN','ja','id','es'])await check(locale+' Worker/D1 first and last summary pages preserve all data except omitted product content',async()=>{
 for(const page of [...new Set([1,Math.ceil(initial.total/50)])]){
  const params={locale,page:String(page)},legacy=await list(params),summary=await list({...params,view:'summary-v1'});assert.deepEqual(summary,expectedSummary(legacy));
 }
});
await check('unlocalized default output and unknown views remain compatible with the new full list fence',async()=>{
 const legacy=await list({}),summary=await list({view:'summary-v1'});assert.deepEqual(summary,expectedSummary(legacy));assert.deepEqual(await list({view:'unknown-future-view'}),legacy);assert.equal(legacy.viewerSubject,undefined);
});
await check('real search, state, empty and final-page counts use the same filtered booking rows',async()=>{
 for(const params of [{q:initial.bookings[0].reference},{status:'CONFIRMED'},{q:'NO-SUCH-SYNTHETIC-SUMMARY-REFERENCE'},{page:String(Math.ceil(initial.total/50)+1)}]){
  const legacy=await list({...params,locale:'ja'}),summary=await list({...params,locale:'ja',view:'summary-v1'});assert.deepEqual(summary,expectedSummary(legacy));
 }
});
await check('opening a summary still retrieves the independently authorized complete frozen detail',async()=>{
 const id=initial.bookings[0].id,path='/api/bookings/detail?'+new URLSearchParams({bookingId:id,locale:'en'}),before=await get(path);assert.equal(before.status,200,JSON.stringify(before));
 const summary=await list({q:before.data.booking.reference,locale:'en',view:'summary-v1'}),b=summary.bookings.find(b=>b.id===id);assert.ok(b);assert.equal(b.snapshotSummary,true);assert.equal(b.snapshot.product.content,undefined);
 const after=await get(path);assert.equal(after.status,200);assert.deepEqual(after.data.booking.snapshot,before.data.booking.snapshot);assert.equal(after.data.booking.snapshotSummary,undefined);
 const expected=structuredClone(after.data.booking.snapshot);delete expected.product.content;assert.deepEqual(b.snapshot,expected);
});
await check('anonymous and mismatched caller summary requests return no list or count',async()=>{
 for(const headers of [{},{...actor,'X-JHT-Subject':'other-synthetic-user'}]){
  const response=await get('/api/admin/bookings?view=summary-v1&locale=ja',headers);assert.equal(response.status,401);assert.equal(response.data.bookings,undefined);assert.equal(response.data.total,undefined);
 }
});
console.log(JSON.stringify({passed,scope:'GET-only actual local Worker/D1; legacy/default and summary compatibility, six languages, filters/counts, full-detail retention and caller rejection. Mid-read role races are separately exercised in actual SQLite service tests. No mail/AI/provider or production calls.'}));
