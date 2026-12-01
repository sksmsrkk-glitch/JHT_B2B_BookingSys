import assert from 'node:assert/strict';
const origin=process.env.TEST_ORIGIN||'http://127.0.0.1:8787';
if(!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin))throw Error('Isolated local statistics only');
const identity={'oai-authenticated-user-id':'qa-admin','oai-authenticated-user-email':'admin@example.test'};
const get=(route,subject)=>fetch(origin+route,{headers:{...identity,...(subject===undefined?{}:{'X-JHT-Subject':subject})},signal:AbortSignal.timeout(30000)});
const selected=await get('/api/admin/statistics/travelers?mode=choices','qa-admin');assert.equal(selected.status,200);const choices=await selected.json(),product=choices.products.find(p=>p.status==='PUBLISHED');assert.ok(product);
const date=new Date(Date.now()+9*3600000).toISOString().slice(0,10),query=new URLSearchParams({anchor:date,productIds:JSON.stringify([product.id]),view:'WEEK'});
const financial=new URLSearchParams({from:date,to:date}),paths=['/api/admin/statistics/travelers?mode=choices','/api/admin/statistics/financial?mode=choices','/api/admin/statistics/travelers?'+query,'/api/admin/statistics/financial?'+financial,...['bookings','groups','days'].map(format=>'/api/admin/statistics/financial?'+new URLSearchParams({...Object.fromEntries(financial),format:'csv',export:format}))];
let passed=0;
for(const route of paths){
 const changed=await get(route,'previous-statistics-account');assert.equal(changed.status,401,route);assert.match((await changed.json()).error,/로그인 계정이 변경/);passed++;console.log('PASS changed subject rejected '+route);
 for(const subject of ['qa-admin',undefined]){const response=await get(route,subject);assert.equal(response.status,200,route);const contentType=response.headers.get('Content-Type');if(route.includes('format=csv'))assert.match(contentType,/text\/csv/);else assert.match(contentType,/application\/json/);assert.match(response.headers.get('Cache-Control'),/no-store/);await response.arrayBuffer();passed++;console.log('PASS '+(subject?'matching subject':'backward-compatible header omission')+' '+route)}
}
console.log(JSON.stringify({passed,scope:'Actual api-off HTTP: seven statistics choices/report/CSV GET routes reject an explicit mismatched subject; matching and omitted subject retain existing read permission and no-store behavior. Local synthetic owner only, no provider or production traffic.'}));
