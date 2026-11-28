// Read-only local synthetic measurements. Never load-test the hosted Site or BookingMeta.
import fs from 'node:fs/promises';
const origin=process.env.TEST_ORIGIN||'http://127.0.0.1:8787';
if(!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin))throw Error('Benchmark is restricted to local synthetic fixtures.');
const results=[],auth={'oai-authenticated-user-id':'qa-admin','oai-authenticated-user-email':'admin@example.test'};
const percentile=(values,p)=>[...values].sort((a,b)=>a-b)[Math.ceil(values.length*p)-1];
for(const path of ['/api/bootstrap?locale=en','/api/admin/commerce','/api/admin/bookings?page=1']){
 const samples=[],sizes=[];let rows=0;const sample=async()=>{const start=performance.now(),r=await fetch(origin+path,{headers:path.includes('/admin/')?auth:{},signal:AbortSignal.timeout(15000)}),text=await r.text(),ms=performance.now()-start;if(!r.ok)throw Error(path+' status '+r.status);samples.push(ms);sizes.push(Buffer.byteLength(text));const d=JSON.parse(text);rows=Array.isArray(d.catalog)?d.catalog.length:Array.isArray(d.products)?d.products.length:d.total;};
 await sample();const firstRequestMs=samples[0];for(let i=0;i<20;i++)await sample();const sequential=samples.slice(1);for(let i=0;i<4;i++)await Promise.all(Array.from({length:5},sample));const concurrent=samples.slice(21);
 results.push({path,records:rows,uncompressedResponseBytes:Math.max(...sizes),firstRequestMs:Number(firstRequestMs.toFixed(2)),sequential:{samples:sequential.length,p50Ms:Number(percentile(sequential,.5).toFixed(2)),p95Ms:Number(percentile(sequential,.95).toFixed(2))},concurrency5:{samples:concurrent.length,p50Ms:Number(percentile(concurrent,.5).toFixed(2)),p95Ms:Number(percentile(concurrent,.95).toFixed(2))}});
}
const report={version:'0.11.0',dateKST:new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(Date.now()),scope:'Read-only localhost Worker + synthetic D1/R2 after regression tests; warmed process; not a production SLA or source equivalence test.',coldStart:'not isolated',sourceProductionLoad:'not performed',results};
await fs.mkdir('outputs/qa',{recursive:true});await fs.writeFile('outputs/qa/performance-v011.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
