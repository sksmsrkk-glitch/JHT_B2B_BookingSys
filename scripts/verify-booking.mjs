import assert from 'node:assert/strict';
const origin=process.env.TEST_ORIGIN??'http://127.0.0.1:8787';
if(!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin))throw Error('Only a local test Worker is allowed');
const run=crypto.randomUUID().slice(0,8),a={id:'qa-a-'+run,email:'a@example.test'},b={id:'qa-b-'+run,email:'b@example.test'},admin={id:'qa-admin',email:'admin@example.test'};
const date=new Date(Date.now()+86400000*10).toISOString().slice(0,10);
let passed=0;
async function check(name,fn){await fn();passed++;console.log('PASS '+name)}
async function call(path,user,body,key,extra={}){
 const headers={...(user?{'oai-authenticated-user-id':user.id,'oai-authenticated-user-email':user.email}:{}),...(body!==undefined?{'Content-Type':'application/json',Origin:origin}:{}),...(key?{'Idempotency-Key':key}:{}),...extra};
 const r=await fetch(origin+path,{method:body===undefined?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body)});const data=await r.json();return {status:r.status,data};
}
const select={productId:'seoul-airport',serviceDate:date,quantity:1,travelers:2,luggage:2};
const detail={contactName:'QA partner '+run,contactEmail:'qa@example.test',partnerReference:'TEST-'+run,note:'Synthetic integration test'};
let quote,booking,other;
await check('anonymous cannot list bookings',async()=>assert.equal((await call('/api/bookings')).status,401));
await check('partner cannot access admin bookings',async()=>assert.equal((await call('/api/admin/bookings',a)).status,403));
await check('partner cannot access admin inquiries',async()=>assert.equal((await call('/api/admin/inquiries',a)).status,403));
await check('cross-origin writes rejected',async()=>assert.equal((await call('/api/quotes',a,select,null,{Origin:'https://example.invalid'})).status,403));
await check('non-object JSON rejected',async()=>assert.equal((await call('/api/quotes',a,null)).status,400));
await check('invalid date rejected',async()=>assert.equal((await call('/api/quotes',a,{...select,serviceDate:'2027-02-30'})).status,400));
await check('passenger capacity enforced',async()=>assert.equal((await call('/api/quotes',a,{...select,travelers:7})).status,400));
await check('luggage capacity enforced',async()=>assert.equal((await call('/api/quotes',a,{...select,luggage:7})).status,400));
await check('unpriced product is inquiry only',async()=>assert.equal((await call('/api/quotes',a,{...select,productId:'jeju-custom'})).status,400));
await check('person quantity must match travelers',async()=>assert.equal((await call('/api/quotes',a,{...select,productId:'seoul-city',quantity:1,travelers:2})).status,400));
const adminState=await call('/api/admin/commerce',admin);const setup=await call('/api/admin/commerce',admin,{op:'calendar-apply',revision:adminState.data.revision,productId:'seoul-airport',from:date,to:date,patch:{capacity:100,blackout:false,price:120000}});assert.equal(setup.status,200);
await check('server ignores client price tampering',async()=>{const r=await call('/api/quotes',a,{...select,total:1,price:0});assert.equal(r.status,200);quote=r.data.quote;assert.equal(quote.total,120000)});
await check('quote cannot be used by another account',async()=>assert.equal((await call('/api/bookings',b,{...detail,quoteId:quote.id},crypto.randomUUID())).status,404));
await check('invalid contact rejected',async()=>assert.equal((await call('/api/bookings',a,{...detail,contactEmail:'invalid',quoteId:quote.id},crypto.randomUUID())).status,400));
const key=crypto.randomUUID(),body={...detail,quoteId:quote.id,total:1};
await check('concurrent duplicate requests create one booking',async()=>{const rs=await Promise.all(Array.from({length:5},()=>call('/api/bookings',a,body,key)));assert.ok(rs.every(r=>[200,201].includes(r.status)));assert.equal(rs.filter(r=>r.status===201).length,1);assert.equal(new Set(rs.map(r=>r.data.booking.id)).size,1);booking=rs[0].data.booking;assert.equal(booking.total,120000);assert.equal(booking.status,'REQUESTED')});
await check('same key with altered contact conflicts',async()=>assert.equal((await call('/api/bookings',a,{...body,contactName:'Altered'},key)).status,409));
await check('quote reused with new key returns original booking',async()=>assert.equal((await call('/api/bookings',a,body,crypto.randomUUID())).data.booking.id,booking.id));
await check('booking response omits internal owner and fingerprint',async()=>{assert.equal(booking.owner_id,undefined);assert.equal(booking.fingerprint,undefined);assert.equal(booking.idempotency_key,undefined)});
await check('same-key different quote cannot create another request',async()=>{const q=(await call('/api/quotes',a,select)).data.quote;assert.equal((await call('/api/bookings',a,{...detail,quoteId:q.id},key)).status,409)});
await check('second partner can create its own booking',async()=>{const q=(await call('/api/quotes',b,select)).data.quote;const r=await call('/api/bookings',b,{...detail,quoteId:q.id},crypto.randomUUID());assert.equal(r.status,201);other=r.data.booking});
await check('partner booking list is owner-scoped',async()=>{const r=await call('/api/bookings',a);assert.equal(r.data.bookings.length,1);assert.equal(r.data.bookings[0].id,booking.id);assert.ok(!JSON.stringify(r.data).includes(other.reference))});
await check('admin sees same booking ID, amount, snapshot and reference',async()=>{const r=await call('/api/admin/bookings?q='+encodeURIComponent(booking.reference),admin);assert.equal(r.status,200);assert.equal(r.data.bookings.length,1);assert.deepEqual(r.data.bookings[0],booking)});
await check('OP handoff is idempotent and reaches admin queue',async()=>{const handoff={message:'QA inquiry '+run,requestKey:crypto.randomUUID()};const first=await call('/api/handoff',a,handoff),replay=await call('/api/handoff',a,handoff);assert.equal(first.status,200);assert.equal(first.data.id,replay.data.id);assert.equal((await call('/api/handoff',a,{...handoff,message:'changed contents'})).status,409);const list=await call('/api/admin/inquiries',admin);assert.ok(list.data.inquiries.some(x=>x.id===first.data.id&&x.message===handoff.message))});
await check('chat truthfully reports AI not connected',async()=>{const r=await call('/api/chat',a,{message:'예약 확정은 언제인가요?'});assert.equal(r.status,200);assert.equal(r.data.mode,'basic');assert.match(r.data.answer,/OP가 공급사/);assert.doesNotMatch(r.data.answer,/JT-/)});
await check('chat cannot retrieve another partner reference',async()=>{const r=await call('/api/chat',a,{message:'예약번호 '+other.reference});assert.equal(r.status,200);assert.ok(!r.data.answer.includes(other.reference));assert.ok(!r.data.answer.includes(booking.reference))});
await check('admin settings exposes configuration flags only',async()=>{const r=await call('/api/admin/settings',admin);assert.equal(r.status,200);assert.equal(r.data.aiConnected,false);assert.ok(!JSON.stringify(r.data).includes('sk-'))});
if(process.env.DEV_ORIGIN)await check('local dev strips forged identity headers',async()=>{const r=await fetch(process.env.DEV_ORIGIN+'/api/bookings',{headers:{'oai-authenticated-user-id':a.id,'oai-authenticated-user-email':a.email}});assert.equal(r.status,401)});
console.log(JSON.stringify({passed,reference:booking.reference,date,total:booking.total,scope:'local production Worker; synthetic identities and local D1; no provider API calls'}));

