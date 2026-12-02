import assert from 'node:assert/strict';
const origin=process.env.TEST_ORIGIN||'http://127.0.0.1:8787';
if(!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin))throw Error('Only a local synthetic upload fixture is allowed.');
const actor={'oai-authenticated-user-id':'qa-admin','oai-authenticated-user-email':'admin@example.test','X-JHT-Subject':'qa-admin'};
let passed=0;const check=(value,label)=>{assert.ok(value,label);passed++;console.log('PASS '+label)};
async function get(path){const response=await fetch(origin+path,{headers:actor,signal:AbortSignal.timeout(10000)});assert.equal(response.status,200,path);return response.json();}
const selection='/api/admin/commerce?view=operations-v1&section=variants',before=await get(selection),product=before.products[0];assert.ok(product);
const mediaPath='/api/admin/media?'+new URLSearchParams({productId:product.id,revision:String(before.revision),name:'synthetic-rejected-limit.png'}),sitePath=purpose=>'/api/admin/site-assets?'+new URLSearchParams({purpose,name:'synthetic-rejected-limit.png'});
const oldMedia=await get('/api/admin/media?productId='+encodeURIComponent(product.id)),oldSite=await get('/api/admin/site-content?mode=assets&status=ALL');
async function rejected(path,mime,length,expected,{stream=false,anonymous=false,foreign=false,user=actor,subject=user['X-JHT-Subject'],payload}={}){
 let sent=0;const body=stream?new ReadableStream({pull(controller){if(sent===length){controller.close();return}const size=Math.min(65536,length-sent),start=sent;sent+=size;controller.enqueue(payload?payload.subarray(start,sent):new Uint8Array(size));}}):payload??new Uint8Array(length);
 const response=await fetch(origin+path,{method:'POST',headers:{...(anonymous?{}:user),...(anonymous?{}:{'X-JHT-Subject':subject}),Origin:foreign?'https://untrusted.example.test':origin,'Content-Type':mime,'Idempotency-Key':crypto.randomUUID()},body,...(stream?{duplex:'half'}:{}),signal:AbortSignal.timeout(10000)});
 const data=await response.json();assert.equal(response.status,expected,JSON.stringify(data));assert.equal(typeof data.error,'string');
}
for(const [name,path,mime,limit]of [
 ['product image',mediaPath,'image/png',10*1024*1024],
 ['product video',mediaPath,'video/mp4',24*1024*1024],
 ['site image',sitePath('IMAGE'),'image/png',1024*1024],
 ['site logo',sitePath('LOGO'),'image/png',204800]
])for(const stream of [false,true]){await rejected(path,mime,limit+1,413,{stream});check(true,name+' '+(stream?'unknown-length':'declared-length')+' rejection returns complete413JSON without retry');}
for(const [name,path,mime]of [['product',mediaPath,'image/png'],['site',sitePath('IMAGE'),'image/png']]){
 await rejected(path,mime,1024*1024+1,401,{anonymous:true});check(true,name+' large anonymous rejection retains401JSON');
 await rejected(path,mime,1024*1024+1,403,{foreign:true});check(true,name+' large foreign-origin rejection retains403JSON');
 await rejected(path,mime,1024*1024+1,401,{subject:'previous-subject'});check(true,name+' large previous-subject rejection retains401JSON');
}
const rejectedProductId='rejected-json-'+crypto.randomUUID(),jsonPayload=text=>new TextEncoder().encode(JSON.stringify({op:'save-product',revision:before.revision,product:{id:rejectedProductId,title:'Rejected synthetic body',content:{richHtml:text}}})),richPayload=jsonPayload('한'.repeat(499990)),nonWriter={'oai-authenticated-user-id':'qa-json-nonwriter','oai-authenticated-user-email':'nonwriter@example.test','X-JHT-Subject':'qa-json-nonwriter'};
for(const stream of [false,true]){
 for(const [name,mode]of [['non-writer',{user:nonWriter}],['anonymous',{anonymous:true}],['foreign origin',{foreign:true}]]){await rejected('/api/admin/commerce','application/json',richPayload.length,413,{...mode,stream,payload:richPayload});check(true,name+' '+(stream?'unknown-length':'declared-length')+' rich JSON retains the ordinary limit and complete413 response');}
 for(const [name,payload]of [['writer character limit',jsonPayload('x'.repeat(1200001))],['writer byte limit',jsonPayload('한'.repeat(1000001))]]){await rejected('/api/admin/commerce','application/json',payload.length,413,{stream,payload});check(true,name+' '+(stream?'unknown-length':'declared-length')+' remains bounded and returns complete413JSON');}
}
assert.deepEqual((await get(selection)).products,before.products);check(true,'rejected JSON does not create or alter any product');
assert.deepEqual(await get('/api/admin/media?productId='+encodeURIComponent(product.id)),oldMedia);check(true,'rejected product files leave the exact media list unchanged');
assert.deepEqual(await get('/api/admin/site-content?mode=assets&status=ALL'),oldSite);check(true,'rejected site files create no staging or ready metadata');
assert.equal((await get(selection)).revision,before.revision);check(true,'rejected uploads do not alter the commerce revision and the next read succeeds');
console.log(JSON.stringify({passed,scope:'Actual LOCAL Worker known/chunked file and rich JSON size, writer/non-writer/anonymous/origin/subject error responses and unchanged products/metadata. No retries, accepted uploads, provider calls or production writes.'}));
