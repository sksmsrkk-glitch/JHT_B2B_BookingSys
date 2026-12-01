import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
const origin=process.env.TEST_ORIGIN??'http://127.0.0.1:8787';if(!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin))throw Error('Only owned synthetic localhost HTTP is allowed');
const fixture=JSON.parse(fs.readFileSync('.sites-runtime/regression-current.json')),worker=JSON.parse(fs.readFileSync('.sites-runtime/local-worker-runtime-current.json'));
assert.ok(path.resolve(fixture.persistTo).startsWith(path.resolve('.sites-runtime')+path.sep));assert.equal(worker.persistTo,fixture.persistTo);assert.equal(worker.mode,'api-off');assert.equal(worker.sanitized,true);assert.equal(worker.mailAndAIConfigured,false);process.kill(worker.pid,0);
const run=crypto.randomUUID().slice(0,8),root={id:'qa-admin',email:'root@example.test'},site={id:'read-site-'+run,email:'read-site-'+run+'@example.test'},operations={id:'read-ops-'+run,email:'read-ops-'+run+'@example.test'},key=()=>crypto.randomUUID(),scope='private-read-'+run,marker='PRIVATE-CMS-'+run;
let passed=0;const check=(v,label)=>{assert.ok(v,label);passed++;console.log('PASS '+label);};
async function api(route,body,user=root,method=body===undefined?'GET':'POST'){
 const r=await fetch(origin+route,{method,headers:{...(user?{'oai-authenticated-user-id':user.id,'oai-authenticated-user-email':user.email,'X-JHT-Subject':user.id}:{}),...(body===undefined?{}:{Origin:origin,'Content-Type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(30000)}),text=await r.text();return {status:r.status,data:text?JSON.parse(text):null,text,headers:r.headers};
}
const ok=(r,status=200)=>{assert.equal(r.status,status,JSON.stringify(r.data));return r.data;};
const base='/api/admin/site-content';
const read=async()=>ok(await api(base+'?mode=document&kind=PAGE&id='+scope)).document;
async function change(op,document=null){const existing=await api(base+'?mode=document&kind=PAGE&id='+scope),revision=existing.status===404?0:ok(existing).document.revision,body={op,kind:'PAGE',id:scope,revision,...(document?{document}:{})},preview=ok(await api(base,{...body,phase:'PREVIEW'})).preview;return ok(await api(base,{...body,phase:'APPLY',requestKey:key(),reviewed:true,reason:'Owned synthetic public-read scope verification',previewHash:preview.previewHash}));}
const all=value=>Object.fromEntries(['ko','en','zh-CN','ja','id','es'].map(locale=>[locale,value]));
const page={kind:'PAGE',id:scope,pageType:'CUSTOM',surface:'BOTH',name:scope,remarks:'Synthetic only',slug:scope,title:all(marker),enabled:true,audience:'STAFF',background:null,components:[{id:'private-title',name:'Private title',type:'TITLE',enabled:true,title:all(marker),subtitle:all(''),align:'LEFT',accent:null,link:{kind:'NONE'}}]};
await change('SAVE',page);await change('PUBLISH');
const url='/api/site-content?locale=en&surface=DESKTOP&slug='+scope;
let r=await api(url,undefined,null);check(r.status===404&&!r.text.includes(marker),'anonymous HTTP cannot receive staff content');
check(/^[0-9a-f-]{36}$/.test(r.headers.get('x-jht-read-id')),'anonymous HTTP error has an opaque request reference');
check(r.headers.get('cache-control').includes('no-store')&&r.headers.get('vary').includes('Cookie'),'HTTP privacy/cache boundaries are preserved');

async function support(subject,profile){
 const requested=ok(await api('/api/admin/support-access',{op:'request',requestKey:key(),email:subject.email,name:subject.id,reason:'Synthetic scoped portal read',scopes:[profile],startsAt:Date.now()-1000,durationMinutes:15}));
 const view=ok(await api('/api/admin/support-access?id='+requested.id)).detail.grant;
 const approved=ok(await api('/api/admin/support-access',{op:'approve',requestKey:key(),id:requested.id,revision:view.revision,reviewed:true,reviewHash:view.reviewHash,reason:'Synthetic owner approval'}));
 const parts=decodeURIComponent(new URL(approved.inviteUrl).hash.replace(/^#invite=/,'')).split('.'),token={kind:parts[0],id:parts[1],token:parts[2]},preview=ok(await api('/api/external-invite',{...token,op:'preview'},subject));
 ok(await api('/api/external-invite',{...token,op:'accept',requestKey:key(),reviewed:true,reviewHash:preview.reviewHash},subject));return requested.id;
}
const siteGrant=await support(site,'SITE');
for(const locale of ['ko','en','zh-CN','ja','id','es']){
 r=await api('/api/site-content?locale='+locale+'&surface=DESKTOP&slug='+scope,undefined,site);
 check(r.status===200&&r.data.page?.title===marker,'approved SITE support HTTP reads '+locale+' staff content');
 check(/authorization;dur=\d+/.test(r.headers.get('server-timing'))&&/total;dur=\d+/.test(r.headers.get('server-timing')),'actual Worker exposes bounded '+locale+' read timings');
 check(!/supportGrantId|requestedBy|approvedBy|invite_hash|requestKey/.test(r.text),'actual '+locale+' response omits grant/approval secrets');
}
r=await api(url,undefined,site,'HEAD');check(r.status===200&&r.text===''&&r.headers.has('x-jht-read-id'),'authorized Worker HEAD is bodyless and traceable');
const operationsGrant=await support(operations,'OPERATIONS');
r=await api(url,undefined,operations);check(r.status===404&&!r.text.includes(marker),'OPERATIONS-only support cannot receive the SITE staff audience');
check((await api('/api/admin/site-content',undefined,site)).status===200,'SITE support keeps its existing approved CMS administration read');
check((await api('/api/admin/staff',undefined,site)).status===403,'SITE support does not gain staff administration');

async function revoke(id){const grant=ok(await api('/api/admin/support-access?id='+id)).detail.grant;ok(await api('/api/admin/support-access',{op:'revoke',requestKey:key(),id,revision:grant.revision,reviewed:true,reviewHash:grant.reviewHash,reason:'Finish synthetic read scope verification'}));}
await revoke(siteGrant);r=await api(url,undefined,site);check(r.status===404&&!r.text.includes(marker),'real support revocation blocks the next staff page read');
check((await api('/api/admin/site-content',undefined,site)).status===403,'revocation also blocks the original CMS administration route');
await revoke(operationsGrant);
r=await api(url,undefined,root);check(r.status===200&&r.data.page?.title===marker,'owner content remains intact after support revocations');
await change('UNPUBLISH');const current=await read();await change('SAVE',{...current.draft,enabled:false,components:[]});
check((await api(url,undefined,null)).status===404&&(await api(url,undefined,site)).status===404,'test page is withdrawn without altering other published pages');
console.log(JSON.stringify({passed,scope:'Actual sanitized api-off Worker HTTP: owner-reviewed staff page, real SITE/OPERATIONS support request/approval/claim, six-language read/timing/privacy, HEAD, revocation and cleanup. Local only; no source/hosted/provider writes or external delivery.'}));
