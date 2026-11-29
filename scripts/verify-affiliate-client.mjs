import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
import {createRequire} from 'node:module';
const native=createRequire(import.meta.url);let passed=0;
const check=(v,label)=>{assert.ok(v,label);passed++;console.log('PASS '+label);};
function context(href,fetcher){
 const cache=new Map(),calls=[],scope={URL,URLSearchParams,Intl,Date,AbortSignal,TextEncoder,crypto,structuredClone,console,fetch:async(url,options)=>{calls.push({url,options});return fetcher(url,options);}};
 let address=href;if(href){scope.window={location:{get href(){return address;}},history:{replaceState(_a,_b,url){address=new URL(url,address).href;}}};Object.defineProperty(scope.window,'localStorage',{get(){throw Error('Invitation/referral storage is forbidden.');}});Object.defineProperty(scope.window,'sessionStorage',{get(){throw Error('Invitation/referral storage is forbidden.');}});scope.document={get cookie(){throw Error('Private cookie is forbidden.');}};}
 function load(file){if(cache.has(file))return cache.get(file).exports;const module={exports:{}};cache.set(file,module);const req=id=>id.startsWith('.')?load(path.posix.normalize(path.posix.join(path.posix.dirname(file),id))+'.ts'):native(id);vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{...scope,module,exports:module.exports,require:req},{filename:file});return module.exports;}
 return {load,calls,url:()=>address,navigate:next=>{address=next;}};
}
const reply=(data,ok=true)=>({ok,json:async()=>data}),deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};},tick=()=>new Promise(r=>setImmediate(r));
{
 const c=context(undefined,()=>{throw Error('SSR cannot fetch.');});check(!(await c.load('lib/referral-client.ts').captureReferralFromUrl()).hadReferral&&c.calls.length===0,'server rendering does not initiate browser referral capture');check(c.load('lib/affiliate-portal-client.ts').consumeAffiliateInvitation().token===null,'server rendering does not read invitation URLs');
}
{
 const wait=deferred(),c=context('https://portal.example/?lang=ja&ref=AbC12345#catalog',url=>url.includes('referral')?wait.promise:reply({quote:{id:'q'}})),client=c.load('lib/client.ts'),capture=c.load('lib/referral-client.ts');
 const first=capture.captureReferralFromUrl(),second=capture.captureReferralFromUrl(),quote=client.request('/api/quotes',{productId:'p'});await tick();check(c.calls.length===1&&c.calls[0].url==='/api/affiliates/referral','bridge and simultaneous quote share one capture and quote waits for the response');wait.resolve(reply({captured:true,expiresAt:1}));await Promise.all([first,second,quote]);
 check(c.calls.length===2&&c.calls[1].url==='/api/quotes'&&c.url()==='https://portal.example/?lang=ja#catalog','capture finishes before quote submission and preserves language and page anchor');check(c.calls[0].options.method==='POST'&&JSON.parse(c.calls[0].options.body).code==='AbC12345','promotion code preserves case in the public capture request');
}
{
 const a=deferred(),b=deferred(),c=context('https://portal.example/?ref=AbC12345',url=>url.includes('referral')?(c.calls.length===1?a.promise:b.promise):reply({})),capture=c.load('lib/referral-client.ts');
 const first=capture.captureReferralFromUrl();c.navigate('https://portal.example/?ref=ZyX98765&lang=es#offers');const checkout=c.load('lib/client.ts').request('/api/orders',{quoteId:'q'});await tick();check(c.calls.length===1,'a later link cannot race an earlier cookie response');a.resolve(reply({captured:true}));await tick();check(c.calls.length===2&&JSON.parse(c.calls[1].options.body).code==='ZyX98765'&&c.url().includes('ref=ZyX98765'),'a changed URL is captured after the older response without deleting the new referral');b.resolve(reply({captured:true}));await Promise.all([first,checkout]);check(c.calls[2].url==='/api/orders'&&c.url()==='https://portal.example/?lang=es#offers','checkout waits for the newest link capture and retains its selected language');
}
{
 let fail=true;const c=context('https://portal.example/?ref=AbC12345&lang=en',url=>{if(url.includes('referral')&&fail)throw Error('Synthetic network loss');return reply(url.includes('referral')?{captured:true}:{});}),client=c.load('lib/client.ts');await assert.rejects(client.request('/api/bookings',{quoteId:'q'}));check(c.calls.length===1&&c.url().includes('ref=AbC12345'),'unverified capture prevents booking and retains the link for recovery');fail=false;await client.request('/api/bookings',{quoteId:'q'});check(c.calls.length===3&&c.calls.at(-1).url==='/api/bookings'&&!c.url().includes('ref='),'retry recovers capture before submitting exactly one booking');
}
for(const query of ['ref=short','ref=AbC12345&ref=ZyX98765']){
 const c=context('https://portal.example/?lang=id&'+query,()=>reply({}));await c.load('lib/client.ts').request('/api/orders/quote',{lines:[]});check(c.calls.length===1&&c.calls[0].url==='/api/orders/quote'&&c.url()==='https://portal.example/?lang=id','malformed or duplicate referral parameters cannot overwrite a valid browser cookie');
}
{
 const c=context('https://portal.example/?ref=Unknown1&lang=zh-CN',()=>reply({captured:false})),r=await c.load('lib/referral-client.ts').captureReferralFromUrl();check(r.hadReferral&&!r.captured&&c.calls.length===1&&!c.url().includes('ref='),'unknown code resolves without a forged capture or repeated retries');
}
{
 const raw='a'.repeat(64),c=context('https://portal.example/affiliate?lang=es#invite='+raw+'&section=terms',()=>{throw Error('Secret consumption must precede network.');}),consume=c.load('lib/affiliate-portal-client.ts').consumeAffiliateInvitation,r=consume();check(r.token===raw&&!r.invalid&&c.url()==='https://portal.example/affiliate?lang=es#section=terms'&&c.calls.length===0,'invitation secret moves only to memory and leaves language and unrelated fragment intact');check(consume().token===null,'a consumed invitation cannot be retrieved again from the address');
 for(const fragment of ['invite=bad','invite='+raw+'&invite='+raw]){const invalid=context('https://portal.example/affiliate#'+fragment,()=>reply({})),r=invalid.load('lib/affiliate-portal-client.ts').consumeAffiliateInvitation();check(r.invalid&&!r.token&&!invalid.url().includes('invite='),'invalid or duplicate invitation is rejected and removed from browser history');}
}
{
 const dictionary=context(undefined,()=>reply({})).load('lib/i18n-data.ts'),source=['components/affiliate-portal.tsx','components/affiliate-admin.tsx','components/affiliate-finance-board.tsx','components/affiliate-evidence.tsx','components/fx-admin.tsx','lib/affiliate-report.ts'].map(p=>fs.readFileSync(p,'utf8')).join('\n'),ast=ts.createSourceFile('affiliate.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),keys=[];
 function collect(n){if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n))keys.push(n.text);else if(ts.isConditionalExpression(n)){collect(n.whenTrue);collect(n.whenFalse);}}
 function walk(n){if(ts.isStringLiteral(n)&&/[가-힣]/.test(n.text))keys.push(n.text);if(ts.isCallExpression(n)&&n.expression.getText(ast)==='t'&&n.arguments[0])collect(n.arguments[0]);ts.forEachChild(n,walk);}walk(ast);
 const rows=fs.readFileSync('lib/affiliate-messages.ts','utf8').split('`')[1].trim().split('\n').map(r=>r.split('|'));check(rows.every(r=>r.length===6&&r.every(Boolean)),'every affiliate message has six nonempty language columns');const missing=[...new Set(keys)].filter(k=>!dictionary.messages[k]);check(!missing.length,'all literal affiliate portal labels are localized: '+missing.join(', '));
 for(const locale of dictionary.locales){check(keys.every(k=>dictionary.translateText(k,locale.id)),'portal labels resolve in '+locale.id);if(locale.id!=='ko')check(rows.every(r=>!/[가-힣]/.test(dictionary.translateText(r[0],locale.id))),'affiliate labels and recovery messages contain no Korean fallback in '+locale.id);}
}
console.log(JSON.stringify({passed,scope:'Actual referral client serialization with checkout, memory-only invitation consumption and six-language message coverage; no browser rendering, server/provider calls or production mutations.'}));
