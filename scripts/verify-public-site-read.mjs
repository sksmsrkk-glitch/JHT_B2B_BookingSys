import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import ts from 'typescript';

const sql=new DatabaseSync(':memory:'),migrationFiles=fs.readdirSync('drizzle').filter(f=>/^\d{4}.*\.sql$/.test(f)).sort();
for(const file of migrationFiles)sql.exec(fs.readFileSync('drizzle/'+file,'utf8'));
const native=createRequire(import.meta.url),cache=new Map(),events=[],calls=[];
let user=null,beforeFinal=null,fault='',passed=0;
const check=(value,name)=>{assert.ok(value,name);passed++;console.log('PASS '+name);};
class Statement{
 constructor(query,args=[]){this.query=query;this.args=args;}
 bind(...args){return new Statement(this.query,args);}
 async first(){
  calls.push({kind:'first',queries:[this.query]});
  if(this.query.startsWith('SELECT CASE WHEN (')){if(beforeFinal){const hook=beforeFinal;beforeFinal=null;hook();}if(fault==='authorization')throw new Error('D1_ERROR: timed out SQL SECRET_BINDING');}
  if(fault==='viewer'&&this.query.includes('FROM staff_accounts'))throw new Error('D1_ERROR: connection failed SECRET_EMAIL');
  return sql.prepare(this.query).get(...this.args)??null;
 }
 async all(){calls.push({kind:'all',queries:[this.query]});return {results:sql.prepare(this.query).all(...this.args)};}
 async run(){calls.push({kind:'run',queries:[this.query]});return {meta:{changes:Number(sql.prepare(this.query).run(...this.args).changes)}};}
}
const database={prepare:query=>new Statement(query),async batch(statements){
 calls.push({kind:'batch',queries:statements.map(s=>s.query)});
 if(fault==='source'&&statements.some(s=>s.query.includes('FROM site_documents')))throw new Error('wrapper SECRET_CONTACT',{cause:new Error('D1_ERROR: database timed out SQL SECRET_TOKEN')});
 sql.exec('BEGIN');try{const result=statements.map(s=>{const q=sql.prepare(s.query);return q.columns().length?{results:q.all(...s.args),meta:{changes:0}}:{results:[],meta:{changes:Number(q.run(...s.args).changes)}};});sql.exec('COMMIT');return result;}catch(e){sql.exec('ROLLBACK');throw e;}
}};
const output={...console,error:(...args)=>{events.push(args.map(String).join(' '));if(fault==='logger')throw Error('logger unavailable');}};
const overrides={
 'cloudflare:workers':{env:{DB:database,ADMIN_USER_IDS:'qa-admin'}},
 '@/app/chatgpt-auth':{getChatGPTUser:async()=>user},
 './catalog':{catalog:[]},
 './agency-pricing-source':{agencyPriceSource:async()=>({})},
 './agency-pricing-public':{publicPriceCatalog:async products=>products},
 './translations':{translatedCatalog:async()=>({catalog:[]})}
};
function load(file){
 if(cache.has(file))return cache.get(file).exports;
 const module={exports:{}};cache.set(file,module);
 const require=id=>{if(Object.hasOwn(overrides,id))return overrides[id];if(!id.startsWith('.')&&!id.startsWith('@/'))return native(id);let base=id.startsWith('@/')?id.slice(2):path.posix.normalize(path.posix.join(path.posix.dirname(file),id));if(base.endsWith('.json'))return JSON.parse(fs.readFileSync(base,'utf8'));if(!path.extname(base))base+=fs.existsSync(base+'.tsx')?'.tsx':'.ts';return load(base);};
 vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,{module,exports:module.exports,require,crypto,console:output,Date,Intl,URL,URLSearchParams,TextEncoder,TextDecoder,Request,Response,Uint8Array,Buffer,structuredClone,process},{filename:file});
 return module.exports;
}
const core=load('lib/site-content-core.ts'),pub=load('lib/site-content-public.ts'),external=load('lib/external-access-core.ts'),staff=load('lib/staff-access.ts');
const all=core.siteEmptyText;
const direct=(table,patch)=>{const blank=Object.fromEntries(sql.prepare('PRAGMA table_info('+table+')').all().filter(c=>c.dflt_value===null&&c.notnull).map(c=>[c.name,c.type==='INTEGER'?0:''])),row={...blank,...patch},keys=Object.keys(row);sql.prepare('INSERT INTO '+table+'('+keys.join(',')+') VALUES('+keys.map(()=>'?').join(',')+')').run(...Object.values(row));};
const title=text=>({id:'title',name:'Title',type:'TITLE',enabled:true,title:all(text),subtitle:all(''),align:'LEFT',accent:null,link:{kind:'NONE'}});
const publish=document=>{const value=core.normalizeSiteDocument(document,true);direct('site_documents',{kind:value.kind,id:value.id,slug:value.slug??'',revision:1,draft_json:JSON.stringify(value),published_revision:1,published_json:JSON.stringify(value),identity_json:JSON.stringify(value),created_at:1,updated_at:1,published_at:1});};
publish({...core.defaultSiteHome('DESKTOP'),enabled:true,title:all('Public homepage'),components:[title('Public content')]});
publish({...core.defaultSiteHome('DESKTOP'),id:'staff-page',pageType:'CUSTOM',slug:'staff-private',enabled:true,audience:'STAFF',title:all('PRIVATE STAFF PAGE'),components:[title('PRIVATE STAFF CONTENT')]});
direct('commerce_state',{id:'global',revision:1});
direct('staff_roles',{id:'site-role',name:'Site reader',description:'',permissions:JSON.stringify(['site.read']),status:'ACTIVE',revision:1,created_at:1,updated_at:1});
direct('staff_accounts',{id:'site-account',user_id:'site-reader',email:'reader@example.test',name:'Reader',role_id:'site-role',status:'ACTIVE',revision:1,request_key:'reader',created_at:1,updated_at:1});
direct('partner_agencies',{id:'agency',code:'AGENCY',name:'Synthetic agency',status:'APPROVED',revision:1,created_at:1,updated_at:1});
direct('partner_accounts',{id:'partner-account',agency_id:'agency',user_id:'partner-reader',email:'partner@example.test',name:'Partner',role:'MASTER',code:'MASTER',slot:0,status:'ACTIVE',request_key:'partner',invite_hash:'partner',created_at:1,updated_at:1});
publish({...core.defaultSiteHome('DESKTOP'),id:'partner-page',pageType:'CUSTOM',slug:'partner-private',enabled:true,audience:'PARTNER',title:all('PRIVATE PARTNER PAGE'),components:[title('PRIVATE PARTNER CONTENT')]});
const grant=(id,profile)=>{const now=Date.now();direct('support_grants',{id,email:id+'@example.test',name:id,user_id:id,permissions:JSON.stringify([...external.supportProfiles[profile]].sort()),scopes:JSON.stringify([profile]),starts_at:now-1000,expires_at:now+3600000,status:'ACTIVE',invite_hash:'',revision:1,reason:'Synthetic scoped support',requested_by:'qa-admin',approved_by:'qa-admin',created_at:now,updated_at:now});};
grant('support-site','SITE');grant('support-operations','OPERATIONS');
const call=async(query='',method='GET')=>{calls.length=0;const r=await pub.siteContentPublicRequest(new Request('http://127.0.0.1:8787/api/site-content'+query,{method})),body=await r.text();return {status:r.status,body,data:body?JSON.parse(body):null,headers:r.headers,calls:structuredClone(calls)};};
const snapshot=()=>Object.fromEntries(sql.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map(({name})=>[name,createHash('sha256').update(JSON.stringify(sql.prepare('SELECT * FROM '+JSON.stringify(name)).all())).digest('hex')]));
const initial=snapshot();
for(const locale of ['ko','en','zh-CN','ja','id','es'])for(const surface of ['DESKTOP','MOBILE']){
 const r=await call('?locale='+locale+'&surface='+surface);
 check(r.status===200&&r.headers.get('cache-control').includes('no-store'),'public '+locale+'/'+surface+' succeeds with private no-store');
 check(!/PRIVATE|support-site|SECRET/.test(r.body),'public '+locale+'/'+surface+' omits restricted content and identities');
 check(r.calls.length===2&&r.calls[0].kind==='batch'&&r.calls[0].queries.length===5&&r.calls[1].kind==='first','public '+locale+'/'+surface+' uses two real D1 calls with one source snapshot');
 check(r.calls.flatMap(c=>c.queries).every(q=>/^SELECT\b/i.test(q)),'public '+locale+'/'+surface+' executes only SELECT statements');
 check(/^[0-9a-f-]{36}$/.test(r.headers.get('x-jht-read-id'))&&/authorization;dur=\d+/.test(r.headers.get('server-timing')),'public '+locale+'/'+surface+' has bounded phase timing and opaque reference');
}
assert.deepEqual(snapshot(),initial);check(true,'all domain table content fingerprints remain identical after twelve anonymous reads');
const head=await call('?locale=en&surface=DESKTOP','HEAD');check(head.status===200&&head.body==='','HEAD returns the same headers without a body');
check((await call('?locale=en&locale=ko')).status===400,'invalid duplicate parameters remain rejected');
check((await call('?slug=staff-private')).status===404,'anonymous cannot read a staff page');
check(events.length===0,'successful and expected4xx reads do not generate failure events');

user={userId:'site-reader',email:'reader@example.test'};
check((await call('?slug=staff-private')).status===200,'active staff can read staff content');
beforeFinal=()=>sql.exec("UPDATE staff_roles SET status='DISABLED',revision=revision+1 WHERE id='site-role'");
const revokedStaff=await call('?slug=staff-private');check(revokedStaff.status===409&&!revokedStaff.body.includes('PRIVATE STAFF'),'staff revocation before the final read fence hides the projected body');
sql.exec("UPDATE staff_roles SET status='ACTIVE',revision=revision+1 WHERE id='site-role'");
user={userId:'partner-reader',email:'partner@example.test'};
check((await call('?slug=partner-private')).status===200,'approved partner can read partner content');
beforeFinal=()=>sql.exec("UPDATE partner_agencies SET status='SUSPENDED',revision=revision+1 WHERE id='agency'");
check((await call('?slug=partner-private')).status===409,'company suspension after source read fails the final fence');
sql.exec("UPDATE partner_agencies SET status='APPROVED',revision=revision+1 WHERE id='agency'");

user={userId:'support-site',email:'support-site@example.test'};
const siteSupport=await staff.staffAccess(user);check(siteSupport.internal&&siteSupport.supportGrantId==='support-site','actual SITE support authorization is independently active');
const context=await pub.siteViewer('en','DESKTOP');
check(context.viewer.level==='STAFF'&&sql.prepare('SELECT CASE WHEN ('+context.guard.sql+') THEN 1 ELSE 0 END valid').get(...context.guard.args).valid===1,'SITE support uses its current real support grant rather than a nonexistent staff account');
check((await call('?slug=staff-private')).status===200,'SITE support can read approved staff portal content');
beforeFinal=()=>sql.exec("UPDATE support_grants SET status='REVOKED',revision=revision+1 WHERE id='support-site'");
check((await call('?slug=staff-private')).status===409,'support revocation between projection and response is fenced');
check((await call('?slug=staff-private')).status===404,'revoked support has no staff audience on the next request');
const expiredAt=Date.now()-1000;sql.prepare("UPDATE support_grants SET status='ACTIVE',revision=revision+1,starts_at=?,expires_at=? WHERE id='support-site'").run(expiredAt-3600000,expiredAt);
check((await call('?slug=staff-private')).status===404,'expired support cannot see staff content');
user={userId:'support-operations',email:'support-operations@example.test'};
check((await staff.staffAccess(user)).internal,'OPERATIONS support has its own approved scope');
check((await pub.siteViewer('en','DESKTOP')).viewer.level==='PUBLIC'&&(await call('?slug=staff-private')).status===404,'OPERATIONS support does not acquire the SITE staff audience');

user=null;
beforeFinal=()=>sql.exec("UPDATE commerce_state SET revision=revision+1 WHERE id='global'");
check((await call()).status===409,'commerce revision change after projection invalidates the response');
beforeFinal=()=>sql.exec("UPDATE site_documents SET published_revision=published_revision+1,revision=revision+1 WHERE id='home-desktop'");
check((await call()).status===409,'site edition change after projection invalidates the response');
check(sql.prepare('SELECT COUNT(*) n FROM mutation_guards').get().n===0,'read success and rejected fences leave no mutation marker');

for(const phase of ['source','authorization','viewer']){
 fault=phase;user=phase==='viewer'?{userId:'site-reader',email:'reader@example.test'}:null;
 const before=events.length,r=await call(),event=JSON.parse(events.at(-1));
 check(r.status===500&&r.data.error==='Unable to load portal content.','unexpected '+phase+' error keeps the generic response');
 check(events.length===before+1&&event.event==='JHT_PUBLIC_READ_FAILURE'&&event.phase===phase&&event.reference===r.headers.get('x-jht-read-id'),'unexpected '+phase+' error has one matching phase/reference event');
 check(!/SECRET|SELECT|reader@example|staff_roles|D1_ERROR/.test(JSON.stringify(event)+r.body+JSON.stringify([...r.headers])),'unexpected '+phase+' error discloses no raw exception, SQL, email or token');
 check(event.category.startsWith('database')&&Number.isFinite(event.elapsedMs),'unexpected '+phase+' error uses a fixed category and duration');
}
fault='';user=null;
check((await call()).status===200,'a later explicit read can recover without replaying business writes');
const {PublicReadTrace}=load('lib/public-read-trace.ts');fault='logger';const trace=new PublicReadTrace();trace.phase='source';trace.failure(new Error('SECRET exception'),500);fault='';check(true,'unavailable logging cannot replace the HTTP error path');
console.log(JSON.stringify({passed,migrations:migrationFiles.length,tables:Object.keys(initial).length,scope:'Actual current SQLite source snapshots/final read fences; anonymous six-language two-call SELECT-only reads, staff/partner/support scope and mid-read revocation, unchanged data, safe phase diagnostics. Not hosted performance or source transaction equivalence.'}));
