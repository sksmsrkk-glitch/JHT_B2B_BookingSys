import {reviewedCancellationBody} from './test-cancellation-review.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {ensureTestPartner} from './test-partners.mjs';

const origin=process.env.TEST_ORIGIN??'http://127.0.0.1:8787';
if(!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin))throw Error('Owned LOCAL fixture required');
const worker=JSON.parse(fs.readFileSync('.sites-runtime/coupon-worker-current.json'));
const fixture=JSON.parse(fs.readFileSync('.sites-runtime/regression-current.json'));
if(!worker.sanitized||worker.mailAndAIConfigured||worker.runtimeMode!=='api-off'||path.resolve(worker.persistTo)!==path.resolve(fixture.persistTo))throw Error('Sanitized api-off Worker required');
const files=fs.readdirSync(path.join(fixture.persistTo,'v3','d1'),{recursive:true});
const databases=files.filter(f=>f.endsWith('.sqlite')&&!f.includes('metadata'));
assert.equal(databases.length,1,'one isolated D1 database');
const database=new DatabaseSync(path.join(fixture.persistTo,'v3','d1',databases[0]),{readOnly:true});
const sql=(q,...args)=>database.prepare(q).all(...args);
const run=crypto.randomUUID().slice(0,8),root={id:'qa-admin',email:'admin@example.test'};
const user=label=>({id:'reference-'+label+'-'+run,email:label+'-'+run+'@example.test'});
const partner=user('partner'),other=user('other'),reader=user('reader'),writer=user('writer'),settingsOnly=user('settings');
const endpoint='/api/admin/reference-numbers';
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(Date.now());
const day=new Date(Date.now()+46*86400000).toISOString().slice(0,10),day2=new Date(Date.parse(day)+86400000).toISOString().slice(0,10);
const auth=u=>u?{'oai-authenticated-user-id':u.id,'oai-authenticated-user-email':u.email,'X-JHT-Subject':u.id}:{};
let passed=0;
function check(value,label){assert.ok(value,label);passed++;console.log('PASS '+label);}
function ok(r,status=200){assert.equal(r.status,status,JSON.stringify(r.data));return r.data;}
async function api(route,body,u=root,extra={}){
 const r=await fetch(origin+route,{signal:AbortSignal.timeout(60000),method:body===undefined?'GET':'POST',headers:{...auth(u),...(body===undefined?{}:{Origin:origin,'Content-Type':'application/json'}),...extra},body:body===undefined?undefined:JSON.stringify(body)});
 return {status:r.status,headers:r.headers,data:r.headers.get('content-type')?.includes('application/json')?await r.json():Buffer.from(await r.arrayBuffer())};
}
const read=(params={},u=root)=>api(endpoint+'?'+new URLSearchParams(params),undefined,u);
const current=async()=>ok(await read()).current;
const revision=async()=>ok(await api('/api/admin/catalog-search')).revision;
const edit=async body=>ok(await api('/api/admin/commerce',{...body,revision:await revision()}));
const saveIntent=async policy=>({op:'SAVE',requestKey:crypto.randomUUID(),revision:(await current()).revision,reviewed:true,policy});
async function staff(u,permissions){
 const role=ok(await api('/api/admin/staff',{op:'save-role',name:u.id,description:'Synthetic numbering role',permissions,status:'ACTIVE',revision:0})).role;
 const invite=ok(await api('/api/admin/staff',{op:'invite',name:u.id,email:u.email,roleId:role.id,requestKey:crypto.randomUUID()}));
 ok(await api('/api/staff/invitations/accept',{token:new URLSearchParams(new URL(invite.inviteUrl).hash.slice(1)).get('invite')},u));return role;
}
const contact={contactName:'Synthetic reference operator',contactEmail:partner.email,partnerReference:'REFERENCE-HTTP-'+run,note:'Synthetic reference tests'};
const selection=(productId,serviceDate=day)=>({productId,serviceDate,travelers:1,quantity:1,luggage:0});
const quote=async(productId,serviceDate=day)=>ok(await api('/api/quotes',selection(productId,serviceDate),partner)).quote;
const payload=q=>({quoteId:q.id,...contact});
const submit=(q,key=crypto.randomUUID(),u=partner)=>api('/api/bookings',payload(q),u,{'Idempotency-Key':key});
const detail=(b,u=partner)=>api('/api/bookings/detail?bookingId='+b.id,undefined,u);
const remaining=async(productId,serviceDate=day)=>ok(await api('/api/availability?'+new URLSearchParams({productId,from:serviceDate,to:serviceDate}))).days[0].remaining;
const status=async(b,targetStatus)=>ok(await api('/api/admin/bookings/status',(targetStatus==='CANCELLED'?await reviewedCancellationBody(origin,{bookingId:b.id,targetStatus,expectedVersion:b.statusVersion,reason:'Synthetic numbering test',requestKey:crypto.randomUUID()},root):{bookingId:b.id,targetStatus,expectedVersion:b.statusVersion,reason:'Synthetic numbering test',requestKey:crypto.randomUUID()}))).booking;
async function allHistory(){let cursor,rows=[];do{const p=ok(await read({mode:'history',...(cursor?{cursor}:{})}));rows.push(...p.rows);cursor=p.nextCursor;}while(cursor);return rows;}

try{
 check((await read({},null)).status===401,'anonymous numbering settings are protected');
 await ensureTestPartner(origin,partner);await ensureTestPartner(origin,other);contact.contactEmail=partner.email;
 check((await read({},partner)).status===403,'approved agency cannot read internal numbering rules');
 await staff(settingsOnly,['settings.read']);await staff(reader,['settings.read','references.read']);await staff(writer,['settings.read','references.read','references.manage']);
 check((await read({},settingsOnly)).status===403,'existing settings permission does not grant new numbering permission');
 check((await read({},reader)).status===200,'explicit numbering reader can read rules');
 check((await api(endpoint,undefined,root,{'X-JHT-Subject':''})).status===401&&(await api(endpoint,undefined,root,{'X-JHT-Subject':'another'})).status===401,'GET binds the current signed-in subject');
 const initial=await current();check(initial.revision===0&&initial.policy.enabled===false&&initial.policy.dateBasis==='BOOKED_AT','fresh migration preserves the documented disabled default');
 const off=await saveIntent({enabled:false,dateBasis:'BOOKED_AT'});
 check((await api(endpoint,off,reader)).status===403,'read-only staff cannot save numbering rules');
 check((await api(endpoint,off,root,{'X-JHT-Subject':''})).status===401,'POST requires the signed-in subject header');
 check((await api(endpoint,{...off,reviewed:false})).status===400&&(await api(endpoint,{...off,policy:{enabled:true,dateBasis:'UTC'}})).status===400,'unreviewed and unsupported policies are rejected');
 check((await read({unknown:'x'})).status===400&&(await api(endpoint+'?mode=history&cursor=x&cursor=y')).status===400&&(await read({mode:'events',before:'0'})).status===400,'unsupported filters, duplicate keys and invalid event cursors are rejected');

 const productId='reference-tour-'+run,transferId='reference-transfer-'+run,hotelId='reference-hotel-'+run,unknownId='reference-unknown-'+run,scarceId='reference-scarce-'+run;
 const base={sourceLocale:'en',title:'Synthetic reference '+run,subtitle:'',region:'QA',category:'Tour',description:'Synthetic numbering test',policy:'Synthetic reviewed policy',includes:[],excludes:[],duration:'1h',unit:'PERSON',currency:'KRW',price:12345,status:'PUBLISHED',maxPeople:20,maxLuggage:0,tone:'navy',tag:'',demo:true,timezone:'Asia/Seoul'};
 for(const [id,productType] of [[productId,'FULL_DAY'],[transferId,'PRIVATE_TRANSFER'],[hotelId,'HOTEL'],[unknownId,null],[scarceId,'FULL_DAY']]){
  await edit({op:'save-product',product:{...base,id,productType}});
  await edit({op:'calendar-apply',productId:id,from:day,to:day2,patch:{capacity:id===scarceId?1:100,blackout:false}});
 }
 const nativeQuote=await quote(productId),nativeKey=crypto.randomUUID(),native=ok(await submit(nativeQuote,nativeKey),201).booking;
 check(new RegExp('^JT-'+today().replaceAll('-','')+'-\\d{12}$').test(native.reference),'disabled scheme issues a native reference with Korea issue date and twelve-digit sequence');
 check(ok(await submit(nativeQuote,nativeKey)).booking.id===native.id,'native reference and entity survive same-key replay');
 const saleRevision=await revision(),on=await saveIntent({enabled:true,dateBasis:'SERVICE_DATE'}),saved=ok(await api(endpoint,on,writer));
 check(saved.operation.state==='COMMITTED'&&saved.current.revision===1&&saved.viewerSubject===writer.id&&await revision()===saleRevision,'reviewed rule change is journaled without changing sale revision');
 check(ok(await api(endpoint,on,writer)).replayed===true,'same rule key replays the committed revision');
 check((await api(endpoint,{...on,policy:{enabled:false,dateBasis:'BOOKED_AT'}},writer)).status===409,'same rule key rejects a different policy');
 check(ok(await read({mode:'operation',requestKey:on.requestKey},writer)).operation.state==='COMMITTED'&&ok(await read({mode:'operation',requestKey:on.requestKey},reader)).operation.state==='NOT_FOUND','operation recovery is scoped to the original actor');
 check((await api(endpoint,{...on,requestKey:crypto.randomUUID()},writer)).status===409,'a stale rule revision cannot overwrite the latest setting');
 check(ok(await detail(native)).booking.reference===native.reference&&ok(await detail(native)).booking.total===native.total,'rule activation does not rewrite an existing reference or amount');

 const q=await quote(productId),key=crypto.randomUUID();
 const duplicates=await Promise.all(Array.from({length:20},()=>submit(q,key)));
 // Keep the first replies, especially if a future runtime exposes an initial-response race.
 console.log('REFERENCE_PARALLEL_INITIAL '+JSON.stringify(duplicates.map(r=>({status:r.status,data:r.data}))));
 check(duplicates.every(r=>[200,201].includes(r.status))&&duplicates.filter(r=>r.status===201).length===1,'twenty same-key submissions have exactly one creation response');
 const b=duplicates[0].data.booking;
 check(new Set(duplicates.map(r=>r.data.booking.id)).size===1&&new Set(duplicates.map(r=>r.data.booking.reference)).size===1&&new RegExp('^D'+day.replaceAll('-','')+'\\d{3,12}$').test(b.reference),'duplicate submissions resolve one category/service-date reference');
 check(await remaining(productId)===98&&sql('SELECT COUNT(*) n FROM bookings WHERE quote_id=?',q.id)[0].n===1,'duplicate submissions consume inventory once');
 check(ok(await submit(q,crypto.randomUUID())).booking.id===b.id,'a new key for the same quote keeps the original assigned number');
 check((await api('/api/bookings',{...payload(q),note:'Different'},partner,{'Idempotency-Key':key})).status===409,'an altered intake cannot reuse the original key');
 check((await detail(b,other)).status===404,'new number format does not change cross-company isolation');
 const front=ok(await detail(b)),admin=ok(await detail(b,root));
 check(front.booking.reference===admin.booking.reference&&front.booking.id===admin.booking.id&&front.booking.total===admin.booking.total&&JSON.stringify(front.booking.snapshot)===JSON.stringify(admin.booking.snapshot),'front and admin expose the same reference, entity, amount and frozen selection');
 const distinctQuotes=await Promise.all(Array.from({length:22},()=>quote(productId)));
 const distinct=await Promise.all(distinctQuotes.map(x=>submit(x)));
 check(distinct.every(r=>r.status===201)&&new Set(distinct.map(r=>r.data.booking.reference)).size===22&&await remaining(productId)===76,'parallel distinct quotes get unique numbers and exact inventory consumption');
 const special=[];for(const [id,prefix] of [[transferId,'TC'],[hotelId,'H'],[unknownId,'B']]){const r=ok(await submit(await quote(id)),201).booking;special.push(r);check(new RegExp('^'+prefix+day.replaceAll('-','')+'\\d{3,12}$').test(r.reference),'explicit '+prefix+' category policy is used by real intake');}

 const scarceA=await quote(scarceId),scarceB=await quote(scarceId),scarceKey=crypto.randomUUID();
 let first=ok(await submit(scarceA),201).booking;
 check((await submit(scarceB,scarceKey)).status===409,'stock exhausted after quotation rejects business intake');
 const unused=sql('SELECT a.entity_id,a.reference FROM reference_assignments a JOIN reference_operations o ON o.id=a.operation_id WHERE o.actor=? AND o.quote_id=?',partner.id,scarceB.id);
 check(unused.length===1&&sql('SELECT COUNT(*) n FROM bookings WHERE id=?',unused[0].entity_id)[0].n===0&&(await allHistory()).some(x=>x.reference===unused[0].reference&&x.status==='UNUSED'),'failed intake retains one auditable unused number without a booking');
 check((await submit(scarceB,scarceKey)).status===409&&sql('SELECT COUNT(*) n FROM reference_operations WHERE actor=? AND quote_id=?',partner.id,scarceB.id)[0].n===1,'failed-stock retry does not allocate a second group');
 first=await status(first,'CANCELLED');check(await remaining(scarceId)===1,'cancelling the occupying reservation restores stock');
 const recovered=ok(await submit(scarceB,scarceKey),201).booking;
 check(recovered.id===unused[0].entity_id&&recovered.reference===unused[0].reference&&(await allHistory()).some(x=>x.reference===recovered.reference&&x.status==='REQUESTED'),'retry after restored stock uses the exact previously reserved identity and number');

 const bookingTime=await saveIntent({enabled:true,dateBasis:'BOOKED_AT'});ok(await api(endpoint,bookingTime,writer));
 const timed=ok(await submit(await quote(productId,day2)),201).booking;
 check(new RegExp('^D'+today().replaceAll('-','')+'\\d{3,12}$').test(timed.reference)&&timed.service_date===day2,'booking-time rule uses Korea issue date while keeping the service date');
 const serviceTime=await saveIntent({enabled:true,dateBasis:'SERVICE_DATE'});ok(await api(endpoint,serviceTime,writer));
 const orderQuote=ok(await api('/api/orders/quote',{lines:[{key:'tour',selection:selection(productId)},{key:'transfer',selection:selection(transferId,day2)}]},partner)).quote;
 const orderBody={quoteId:orderQuote.id,items:orderQuote.items.map(i=>({key:i.key})),...contact,requestKey:crypto.randomUUID()};
 const created=ok(await api('/api/orders',orderBody,partner),201),order=created.order;
 check(new RegExp('^JO-'+today().replaceAll('-','')+'-\\d{12}$').test(order.reference)&&created.items[0].booking.reference.startsWith('D'+day.replaceAll('-',''))&&created.items[1].booking.reference.startsWith('TC'+day2.replaceAll('-','')),'parent order and children retain distinct documented date/category formats');
 check(ok(await api('/api/orders',orderBody,partner)).order.id===order.id,'order retry preserves parent and child identities');
 const orderFront=ok(await api('/api/orders/detail?orderId='+order.id,undefined,partner)),orderAdmin=ok(await api('/api/orders/detail?orderId='+order.id));
 check(orderFront.order.reference===orderAdmin.order.reference&&orderFront.order.total===orderAdmin.order.total&&JSON.stringify(orderFront.items.map(i=>i.booking.reference))===JSON.stringify(orderAdmin.items.map(i=>i.booking.reference)),'front and admin order detail share the same parent/child numbers and total');
 const confirmed=await status(b,'CONFIRMED'),issued=ok(await detail(confirmed)),issuedAdmin=ok(await detail(confirmed,root));
 check(issued.documents.status==='READY'&&issued.documents.files.length===2&&JSON.stringify(issued.documents.files)===JSON.stringify(issuedAdmin.documents.files),'confirmation issues the same two downloadable document records to partner and admin');
 for(const file of issued.documents.files){
  const a=await api(file.url,undefined,partner),c=await api(file.url);
  check(a.status===200&&c.status===200&&a.data.subarray(0,5).toString()==='%PDF-'&&a.data.equals(c.data)&&createHash('sha256').update(a.data).digest('hex')===file.sha256&&a.headers.get('content-disposition').includes(confirmed.reference)&&file.number.includes(confirmed.reference),'new-format '+file.kind+' PDF has the same bytes, number, filename and verified hash for both roles');
 }

 async function loseCompletedResponse(route,body,u,extra={}){
  let count=0,completedStatus;
  const server=http.createServer(async(req,res)=>{try{
   assert.equal(req.url,route);assert.equal(req.method,'POST');let raw='';for await(const part of req)raw+=part;assert.deepEqual(JSON.parse(raw),body);count++;
   const r=await fetch(origin+route,{method:'POST',headers:{...auth(u),Origin:origin,'Content-Type':'application/json',...extra},body:raw});await r.arrayBuffer();completedStatus=r.status;res.destroy();
  }catch(error){res.destroy(error);}});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{await assert.rejects(fetch('http://127.0.0.1:'+server.address().port+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(60000)}));assert.equal(count,1);return completedStatus;}
  finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
 }
 const lost=await saveIntent({enabled:true,dateBasis:'SERVICE_DATE'});
 check(await loseCompletedResponse(endpoint,lost,writer)===200,'local proxy drops a completed rule save response after the actual Worker commit');
 const resolution=ok(await read({mode:'operation',requestKey:lost.requestKey},writer));
 check(resolution.operation.state==='COMMITTED'&&resolution.operation.result.revision===lost.revision+1&&ok(await api(endpoint,lost,writer)).replayed===true&&sql('SELECT COUNT(*) n FROM reference_rule_events WHERE actor=? AND request_key=?',writer.id,lost.requestKey)[0].n===1,'actor/key recovery and explicit retry resolve one committed rule event');
 const lostQuote=await quote(productId),lostKey=crypto.randomUUID();
 check(await loseCompletedResponse('/api/bookings',payload(lostQuote),partner,{'Idempotency-Key':lostKey})===201,'local proxy drops an actual completed booking creation response');
 const lostBooking=ok(await submit(lostQuote,lostKey)).booking;
 check(sql('SELECT COUNT(*) n FROM bookings WHERE quote_id=?',lostQuote.id)[0].n===1&&sql('SELECT COUNT(*) n FROM reference_operations WHERE actor=? AND quote_id=?',partner.id,lostQuote.id)[0].n===1&&sql('SELECT reference FROM reference_assignments WHERE entity_id=?',lostBooking.id)[0].reference===lostBooking.reference,'lost booking response retry preserves one booking and one allocation group');

 const exportTemplate=ok(await api('/api/admin/exports',{op:'save-template',revision:0,template:{name:'Numbering '+run,locale:'en',columns:[{field:'reference',heading:''},{field:'product',heading:''},{field:'date',heading:''}],roleIds:[],status:'ACTIVE'},reason:'Synthetic reference export',requestKey:crypto.randomUUID()}));
 const job=ok(await api('/api/admin/exports',{op:'create',templateId:exportTemplate.templateId,templateRevision:1,format:'csv',filters:{q:contact.partnerReference,status:'',fulfillment:'',from:'',to:'',basis:'SERVICE'},requestKey:crypto.randomUUID()})).job;
 ok(await api('/api/admin/exports',{op:'run',jobId:job.id}));const csv=ok(await api('/api/admin/exports?mode=download&jobId='+job.id)).toString();
 check(csv.includes(confirmed.reference)&&csv.includes(native.reference)&&csv.includes(created.items[1].booking.reference),'actual CSV export retains old/native and new category references together');
 const history=await allHistory(),ours=sql('SELECT a.reference FROM reference_assignments a JOIN reference_operations o ON o.id=a.operation_id WHERE o.actor=?',partner.id);
 check(ours.length>30&&ours.every(x=>history.some(y=>y.reference===x.reference))&&new Set(history.map(x=>x.reference)).size===history.length,'keyset pagination covers all assigned numbers without duplicates across page boundaries');
 check(history.every(x=>Object.keys(x).sort().join(',')==='createdAt,kind,reference,revision,status'),'number history excludes actors, quotes, fingerprints and private entity IDs');
 const lastBefore=await revision();ok(await api(endpoint,await saveIntent({enabled:false,dateBasis:'BOOKED_AT'}),writer));
 check(await revision()===lastBefore&&ok(await detail(confirmed)).booking.reference===confirmed.reference&&ok(await detail(native)).booking.reference===native.reference,'disabling the scheme does not alter existing references or sale revision');
 check(sql('SELECT COUNT(*) n FROM mutation_guards')[0].n===0,'success, replay and stock failure leave no transaction assertion markers');
 fs.writeFileSync('.sites-runtime/reference-number-api-latest.json',JSON.stringify({at:new Date().toISOString(),origin,persistTo:fixture.persistTo,passed,root,reader,writer,partner,productId,day,day2,confirmed,native,order,current:await current()},null,2));
 console.log('Reference number HTTP verification: '+passed+' passed');
}finally{database.close();}
