import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {ensureTestPartner} from './test-partners.mjs';

const origin=process.env.TEST_ORIGIN??'http://127.0.0.1:8787';
if(!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin))throw Error('Coupon lifecycle tests require an isolated local Worker.');
const fixture=JSON.parse(await fs.readFile('.sites-runtime/regression-current.json','utf8'));
if(!path.resolve(fixture.persistTo).startsWith(path.resolve('.sites-runtime')+path.sep))throw Error('Isolated local fixture required.');
const run=crypto.randomUUID().slice(0,8),root={id:'qa-admin',email:'admin@example.test'},master={id:'coupon-life-'+run},other={id:'coupon-life-other-'+run},exporter={id:'coupon-life-export-'+run,email:'coupon-life-export-'+run+'@example.test'};
await ensureTestPartner(origin,master);await ensureTestPartner(origin,other);
let passed=0;const check=(v,label)=>{assert.ok(v,label);passed++;console.log('PASS '+label);};
const headers=user=>user?{'oai-authenticated-user-id':user.id,'oai-authenticated-user-email':user.email,'X-JHT-Subject':user.id}:{};
async function api(route,body,user=root,extra={}){
 const response=await fetch(origin+route,{signal:AbortSignal.timeout(90000),method:body===undefined?'GET':'POST',headers:{...headers(user),...(body===undefined?{}:{Origin:origin,'Content-Type':'application/json'}),...extra},body:body===undefined?undefined:JSON.stringify(body)});
 return {status:response.status,headers:response.headers,data:response.headers.get('content-type')?.includes('application/json')?await response.json():new Uint8Array(await response.arrayBuffer())};
}
const ok=(r,status=200)=>{assert.equal(r.status,status,JSON.stringify(r.data));return r.data;};
const commerce=async()=>ok(await api('/api/admin/commerce')),couponOverview=async()=>ok(await api('/api/admin/coupons'));
async function couponChange(values){const body={...values,revision:(await commerce()).revision},preview=ok(await api('/api/admin/coupons',{...body,phase:'PREVIEW'})).preview;return ok(await api('/api/admin/coupons',{...body,phase:'APPLY',previewHash:preview.previewHash,reason:'Synthetic coupon lifecycle review',reviewed:true,requestKey:crypto.randomUUID()}));}
const day=new Date(Date.now()+30*86400000).toISOString().slice(0,10),next=new Date(Date.parse(day)+86400000).toISOString().slice(0,10),productId='coupon-life-'+run,code='L'+run.slice(0,7),reference='COUPON-LIFECYCLE-'+run;
const product={id:productId,title:'Synthetic coupon lifecycle '+run,region:'QA',category:'Tour',unit:'PERSON',currency:'KRW',price:10000,status:'PUBLISHED',maxPeople:50,maxLuggage:0,duration:'2h',description:'Synthetic coupon integration only',includes:[],excludes:[],policy:'Synthetic',tone:'navy',demo:true};
const coupon={id:productId+'-coupon',code,name:'Lifecycle coupon',names:{en:'Lifecycle coupon',ko:'연결 검증 쿠폰'},memo:'PRIVATE_LIFECYCLE_MEMO',status:'ACTIVE',currency:'KRW',type:'FIXED',value:3000,minimumMinor:0,maximumMinor:null,usageLimit:10,bookingPeriods:[],travelPeriods:[{from:day,to:next}],weekdays:[0,1,2,3,4,5,6],scope:'ALL',targets:[]};
const contact={contactName:'Synthetic coupon lifecycle guest',contactEmail:master.email,partnerReference:reference,note:'Local integration verification only'},selection=(quantity=2,date=day)=>({productId,serviceDate:date,quantity,travelers:quantity,locale:'en'});
const detail=async(id,user=master)=>ok(await api('/api/bookings/detail?bookingId='+id,undefined,user));
const count=async()=>((await couponOverview()).coupons.find(c=>c.id===coupon.id)).used;
const stock=async date=>ok(await api('/api/availability?'+new URLSearchParams({productId,from:date,to:date}),undefined,null)).days[0].remaining;
const out='.sites-runtime/coupon-lifecycle-'+run;await fs.mkdir(out,{recursive:true});const artifacts=[];
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
async function sharedDocuments(documents,label){
 check(documents.status==='READY'&&documents.files.length===2,label+' creates both confirmed documents');
 for(const file of documents.files){
  const customer=await api(file.url,undefined,master),admin=await api(file.url);
  ok(customer);ok(admin);const hash=sha(customer.data);
  check(Buffer.from(customer.data).subarray(0,5).toString()==='%PDF-'&&hash===sha(admin.data)&&file.sha256===hash&&customer.headers.get('etag')==='"'+hash+'"',label+' '+file.kind+' shares identical stored bytes between partner and admin');
  check(customer.headers.get('cache-control')==='private, no-store'&&(await api(file.url,undefined,other)).status===404&&(await api(file.url,undefined,null)).status===401,label+' '+file.kind+' remains private and tenant scoped');
  const filename=out+'/'+label+'-'+file.kind+'.pdf';await fs.writeFile(filename,customer.data);artifacts.push({path:filename,kind:file.kind,label,sha256:hash});
 }
}
const initialEnabled=(await couponOverview()).settings.enabled;
try{
 await api('/api/admin/commerce',{op:'save-product',product,revision:(await commerce()).revision}).then(ok);
 await api('/api/admin/commerce',{op:'calendar-apply',productId,from:day,to:next,patch:{capacity:100,blackout:false},revision:(await commerce()).revision}).then(ok);
 await couponChange({op:'DEFINITION',coupon});if(!initialEnabled)await couponChange({op:'SETTINGS',enabled:true});
 const quote=ok(await api('/api/quotes',{...selection(),couponCode:code},master)).quote;
 const created=ok(await api('/api/bookings',{quoteId:quote.id,...contact},master,{'Idempotency-Key':crypto.randomUUID()}),201);let booking=created.booking;
 check(booking.total===17000&&booking.snapshot.coupon.beforeKrw===20000&&await count()===1,'single booking consumes one use and freezes 20000 minus3000');
 const confirmed=ok(await api('/api/admin/bookings/status',{bookingId:booking.id,targetStatus:'CONFIRMED',expectedVersion:0,reason:'Synthetic confirmed coupon booking',requestKey:crypto.randomUUID()}));booking=confirmed.booking;
 await sharedDocuments(confirmed.documents,'single');
 const ledger=ok(await api('/api/settlements/detail?bookingId='+booking.id,undefined,master));
 check(ledger.charge===17000,'settlement charge uses discounted final amount');
 const voucherPath='/api/bookings/vouchers?bookingId='+booking.id;
 async function voucher(showPrice){const state=ok(await api(voucherPath));return ok(await api('/api/admin/bookings/vouchers',{bookingId:booking.id,token:state.token,locale:'en',includeGuests:false,showPrice,guestFields:[],externalId:'',dropoff:'',instructions:'',reason:'Synthetic coupon visibility review',reviewed:true,requestKey:crypto.randomUUID()})).voucher;}
 const priced=await voucher(true),pricedCopy=ok(await api(priced.url+'&format=copy',undefined,master));
 check(priced.status==='READY'&&pricedCopy.text.includes(code)&&pricedCopy.text.includes('KRW 20,000')&&pricedCopy.text.includes('-KRW 3,000')&&pricedCopy.text.includes('KRW 17,000'),'actual Agent voucher presentation includes exact coupon and final price');
 check(!pricedCopy.text.includes('PRIVATE_LIFECYCLE_MEMO'),'Agent voucher never exposes internal coupon memo');
 const hidden=await voucher(false),hiddenCopy=ok(await api(hidden.url+'&format=copy',undefined,master));
 check(hidden.status==='READY'&&!hiddenCopy.text.includes(code)&&!hiddenCopy.text.includes('Before coupon')&&!hiddenCopy.text.includes('Coupon discount')&&!hiddenCopy.text.includes('KRW 17,000'),'hide-price voucher removes coupon and all selling amounts');
 const pricedFile=await api(priced.url,undefined,master);ok(pricedFile);await fs.writeFile(out+'/agent-priced.pdf',pricedFile.data);artifacts.push({path:out+'/agent-priced.pdf',label:'agent-priced',sha256:sha(pricedFile.data)});

 const role=ok(await api('/api/admin/staff',{op:'save-role',name:'Coupon exporter '+run,description:'Synthetic money permission boundary',permissions:['bookings.read','bookings.export'],status:'ACTIVE',revision:0})).role;
 const invite=ok(await api('/api/admin/staff',{op:'invite',name:'Synthetic exporter',email:exporter.email,roleId:role.id,requestKey:crypto.randomUUID()}));
 ok(await api('/api/staff/invitations/accept',{token:new URLSearchParams(new URL(invite.inviteUrl).hash.slice(1)).get('invite')},exporter));
 const template={name:'Coupon export '+run,locale:'en',columns:['reference','couponCode','couponName','couponDiscount','beforeCoupon','total'].map(field=>({field,heading:''})),roleIds:[],status:'ACTIVE'};
 const templateId=ok(await api('/api/admin/exports',{op:'save-template',revision:0,template,reason:'Synthetic coupon export review',requestKey:crypto.randomUUID()})).templateId;
 const exportBody={op:'create',templateId,templateRevision:1,format:'csv',filters:{q:reference,status:'CONFIRMED',fulfillment:'',from:'',to:'',basis:'SERVICE'},requestKey:crypto.randomUUID()};
 check((await api('/api/admin/exports',exportBody,exporter)).status===403,'export permission alone cannot obtain coupon money fields');
 for(const format of ['csv','xlsx']){
  const job=ok(await api('/api/admin/exports',{...exportBody,format,requestKey:crypto.randomUUID()})).job;
  check(job.rowCount===1,'coupon '+format+' export freezes exactly the filtered booking');
  const generated=ok(await api('/api/admin/exports',{op:'run',jobId:job.id})).job;check(generated.status==='READY','coupon '+format+' export generates a real stored file');
  const file=await api('/api/admin/exports?mode=download&jobId='+job.id);ok(file);const text=new TextDecoder().decode(file.data);
  check(text.includes(code)&&text.includes('Lifecycle coupon')&&!text.includes('PRIVATE_LIFECYCLE_MEMO')&&sha(file.data)===file.headers.get('x-jht-file-sha256'),'coupon '+format+' export retains public names/code and exact file hash without internal memo');
  check(format==='csv'?text.includes('"3000","20000","17000"'):file.data[0]===0x50&&file.data[1]===0x4b&&['3000','20000','17000'].every(n=>text.includes('<v>'+n+'</v>')),'coupon '+format+' stores discount, before amount and total as exact numeric values');
  await fs.writeFile(out+'/coupon-export.'+format,file.data);
 }

 const requestedSelection=selection(3,next),changePath='/api/admin/changes';
 let changed=ok(await api('/api/bookings/changes',{op:'create',bookingId:booking.id,expectedVersion:booking.statusVersion,selection:requestedSelection,contact,reason:'Synthetic coupon date and quantity change',requestKey:crypto.randomUUID()},master));
 let request=changed.changeRequests[0];
 async function review(op,extra={}){return ok(await api(changePath,{op,requestId:request.id,revision:request.revision,reason:'Synthetic coupon proposal review',reviewed:true,requestKey:crypto.randomUUID(),...extra}));}
 const proposal=await review('preview',{selection:requestedSelection,contact});
 check(proposal.quote.snapshot.total===27000&&proposal.quote.snapshot.coupon.discountKrw===3000,'partner change proposal retains original allocated coupon after quantity change');
 changed=await review('propose',{quoteId:proposal.quote.id});request=changed.changeRequests[0];
 check(request.proposal.snapshot.total===27000&&request.status==='AWAITING_CONSENT'&&await count()===1,'coupon change awaits explicit consent without consuming another use');
 changed=ok(await api('/api/bookings/changes',{op:'accept',requestId:request.id,revision:request.revision,agreed:true,requestKey:crypto.randomUUID()},master));request=changed.changeRequests[0];
 changed=await review('approve');booking=changed.booking;
 check(booking.total===27000&&booking.snapshot.coupon.beforeKrw===30000&&booking.snapshot.coupon.discountKrw===3000&&await count()===1,'approved change preserves coupon and one immutable usage');
 check(await stock(day)===100&&await stock(next)===97,'approved coupon amendment moves exact original and replacement stock');
 await sharedDocuments(changed.documents,'changed');
 check((await api(priced.url,undefined,master)).status===409,'old Agent voucher is superseded when coupon booking changes');

 const lines=[{key:'first',selection:selection(1)},{key:'second',selection:selection(2)}];
 const orderQuote=ok(await api('/api/orders/quote',{lines,couponCode:code,locale:'en'},master)).quote;
 let order=ok(await api('/api/orders',{quoteId:orderQuote.id,items:orderQuote.items.map(i=>({key:i.key})),...contact,requestKey:crypto.randomUUID()},master),201);
 check(order.order.originalTotal===27000&&order.items.map(i=>i.booking.snapshot.coupon.discountKrw).join(',')==='1000,2000'&&await count()===2,'two-item order allocates one3000 discount and consumes only one additional use');
 order=ok(await api('/api/admin/orders/status',{orderId:order.order.id,versionToken:order.versionToken,targetStatus:'CONFIRMED',reason:'Synthetic whole coupon order review',reviewed:true,requestKey:crypto.randomUUID()}));
 await sharedDocuments(order.documents,'order');
 const siblingBefore=structuredClone(order.items[1].booking),first=order.items[0].booking;
 const amend=ok(await api('/api/admin/amendments',{op:'preview',bookingId:first.id,expectedVersion:first.statusVersion,selection:selection(2),contact})).quote;
 check(amend.snapshot.total===19000&&amend.snapshot.coupon.discountKrw===1000,'one child amendment preserves its original coupon allocation');
 const applied=ok(await api('/api/admin/amendments',{op:'apply',bookingId:first.id,quoteId:amend.id,reason:'Synthetic child coupon amendment',reviewed:true,requestKey:crypto.randomUUID()}));
 const afterOrder=ok(await api('/api/orders/detail?orderId='+order.order.id,undefined,master));
 const siblingAfter=afterOrder.items.find(i=>i.booking.id===siblingBefore.id).booking;
 check(siblingAfter.total===siblingBefore.total&&JSON.stringify(siblingAfter.snapshot.coupon)===JSON.stringify(siblingBefore.snapshot.coupon)&&afterOrder.order.originalTotal===27000&&afterOrder.order.total===37000&&await count()===2,'child amendment keeps sibling discount, original order amount and current sum consistent without new usage');
 const history=ok(await api('/api/admin/coupons?'+new URLSearchParams({mode:'history',couponId:coupon.id,customer:master.id})));
 check(history.total===2&&history.discountKrw===6000&&history.records.every(r=>r.customerName&&r.accountCode),'coupon history resolves customer and account names for both transactions');
 check(history.records.some(r=>r.orderId===order.order.id&&r.document.bookings.length===2),'multi-item coupon history links to its actual parent order');
 check(history.records.some(r=>!r.orderId&&r.document.bookings.some(b=>b.bookingId===booking.id)&&r.document.reference===booking.reference),'standalone coupon history links to its actual booking without inventing a parent order');

 ok(await api('/api/admin/settlements',{bookingId:booking.id,amount:27000,type:'RECEIPT',method:'BANK',reference:'LOCAL-COUPON-RECEIPT',note:'Synthetic ledger only',occurredOn:new Date().toISOString().slice(0,10),requestKey:crypto.randomUUID()}));
 let cancellation=ok(await api('/api/bookings/cancellation',{op:'create',bookingId:booking.id,expectedVersion:booking.statusVersion,reason:'Synthetic confirmed coupon cancellation',requestKey:crypto.randomUUID()},master)).cancellations[0];
 async function cancelReview(op,extra={}){return ok(await api('/api/admin/cancellations',{op,requestId:cancellation.id,revision:cancellation.revision,reason:'Synthetic accepted coupon cancellation',reviewed:true,requestKey:crypto.randomUUID(),...extra}));}
 cancellation=(await cancelReview('propose',{fee:2000,supplierResult:'Synthetic supplier acceptance'})).cancellations[0];
 cancellation=ok(await api('/api/bookings/cancellation',{op:'accept',requestId:cancellation.id,revision:cancellation.revision,agreed:true,requestKey:crypto.randomUUID()},master)).cancellations[0];
 const canceled=await cancelReview('approve');
 const refund=ok(await api('/api/settlements/detail?bookingId='+booking.id,undefined,master));
 check(canceled.booking.status==='CANCELLED'&&canceled.documents.status==='VOID'&&await stock(next)===100,'consented cancellation restores inventory and voids confirmed coupon documents');
 check(refund.charge===2000&&refund.netReceived===27000&&refund.refundDue===25000&&await count()===2,'refund due uses actual discounted receipts and accepted fee while coupon use stays consumed');
 ok(await api('/api/admin/settlements',{bookingId:booking.id,amount:25000,type:'REFUND',method:'BANK',reference:'LOCAL-COUPON-REFUND',note:'Synthetic refund ledger only',occurredOn:new Date().toISOString().slice(0,10),requestKey:crypto.randomUUID()}));
 const refunded=ok(await api('/api/settlements/detail?bookingId='+booking.id,undefined,master));
 check(refunded.netReceived===2000&&refunded.refundDue===0&&await count()===2,'recorded refund reconciles exactly without reissuing coupon use');
 check((await detail(booking.id)).booking.snapshot.coupon.discountKrw===3000,'cancel/refund preserves the original coupon snapshot for audit');
 await fs.writeFile(out+'/manifest.json',JSON.stringify({passed,run,productId,couponId:coupon.id,code,master,bookingId:booking.id,orderId:order.order.id,artifacts,scope:'Isolated local D1/R2 only; no mail, supplier, payment or refund provider called.'},null,2));
 console.log(JSON.stringify({passed,output:out,scope:'Actual coupon PDFs, Agent voucher visibility, CSV/XLSX, consented amendment, sibling allocation, cancellation and refund ledger; local synthetic only.'}));
}finally{if((await couponOverview()).settings.enabled!==initialEnabled)await couponChange({op:'SETTINGS',enabled:initialEnabled});}
