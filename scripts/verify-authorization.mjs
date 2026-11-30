import fs from 'node:fs/promises';
import ts from 'typescript';
import vm from 'node:vm';
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';

// Exercise the real SQL permission predicate and transaction wrapper against
// SQLite, including a revocation between request authorization and commit.
const sqlite=new DatabaseSync(':memory:');
for(const name of ['0009_boring_red_wolf','0010_unknown_lockjaw'])sqlite.exec(await fs.readFile(new URL('../drizzle/'+name+'.sql',import.meta.url),'utf8'));
sqlite.exec('CREATE TABLE business(id TEXT PRIMARY KEY,value INTEGER NOT NULL);');
sqlite.prepare("INSERT INTO staff_roles VALUES('r','Operator','',?,'ACTIVE',1,0,0)").run(JSON.stringify(['pricing.write','inventory.write']));
sqlite.exec("INSERT INTO staff_accounts VALUES('a','subject','staff@example.test','Staff','r','ACTIVE','',0,1,'request','fingerprint',0,0)");
const statement=(sql,args=[])=>({sql,args,bind(...values){return statement(sql,values)},async first(){return sqlite.prepare(sql).get(...args)}});
const database={prepare:sql=>statement(sql),async batch(statements){sqlite.exec('BEGIN');try{const result=statements.map(s=>{const r=sqlite.prepare(s.sql).run(...s.args);return {success:true,results:[],meta:{changes:Number(r.changes)}}});sqlite.exec('COMMIT');return result}catch(e){sqlite.exec('ROLLBACK');throw e}}};
class AppError extends Error{constructor(message,status=400){super(message);this.status=status}}
const permissionKeys=['pricing.write','inventory.write'],context=vm.createContext({AppError,crypto,env:{DB:database},isPlatformAdmin:u=>u.userId==='owner',permissionKeys,sectionPermissions:{},console});
async function load(name){let source=await fs.readFile(new URL('../lib/'+name+'.ts',import.meta.url),'utf8');source=source.replace(/^import .*;\r?\n/gm,'').replaceAll('export ','');vm.runInContext(ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText,context);}
await load('permissions');await load('procurement-types');await load('external-access-core');await load('external-access-sql');await load('staff-access');await load('authorization-transaction');
const snapshot=await context.staffAccess({userId:'subject'}),guard=context.authorizationFor(snapshot,'subject',['pricing.write','inventory.write']);
let passed=0;const check=(name,fn)=>Promise.resolve().then(fn).then(()=>{passed++;console.log('PASS '+name)});
const count=()=>Number(sqlite.prepare('SELECT COUNT(*) AS n FROM business').get().n),markers=()=>Number(sqlite.prepare('SELECT COUNT(*) AS n FROM mutation_guards').get().n);
const write=id=>database.prepare('INSERT INTO business VALUES(?,1)').bind(id);
const denied=async(id,g=guard)=>{await assert.rejects(context.authorizedRun(database,write(id),g),e=>e.status===409);assert.equal(count(),1);assert.equal(markers(),0)};
await check('active matching role commits business writes and removes assertion marker',async()=>{const r=await context.authorizedRun(database,write('valid'),guard);assert.equal(r.meta.changes,1);assert.equal(count(),1);assert.equal(markers(),0)});
await check('suspension after access lookup aborts all writes',async()=>{sqlite.exec("UPDATE staff_accounts SET status='SUSPENDED',revision=2");await denied('suspended');sqlite.exec("UPDATE staff_accounts SET status='ACTIVE',revision=1")});
await check('inactive role after access lookup aborts all writes',async()=>{sqlite.exec("UPDATE staff_roles SET status='INACTIVE'");await denied('inactive');sqlite.exec("UPDATE staff_roles SET status='ACTIVE'")});
await check('permission removal after access lookup aborts all writes',async()=>{sqlite.prepare('UPDATE staff_roles SET permissions=?').run(JSON.stringify(['pricing.write']));await denied('permission-removed');sqlite.prepare('UPDATE staff_roles SET permissions=?').run(JSON.stringify(permissionKeys))});
await check('account revision change invalidates stale authorization',async()=>{sqlite.exec('UPDATE staff_accounts SET revision=2');await denied('account-version');sqlite.exec('UPDATE staff_accounts SET revision=1')});
await check('role revision change invalidates stale authorization even with same permissions',async()=>{sqlite.exec('UPDATE staff_roles SET revision=2');await denied('role-version');sqlite.exec('UPDATE staff_roles SET revision=1')});
await check('different stable subject cannot reuse another account snapshot',async()=>{await denied('other-subject',context.authorizationFor(snapshot,'other',['pricing.write']))});
await check('business constraint failure rolls back earlier writes and assertion marker',async()=>{await assert.rejects(context.authorizedBatch(database,[write('rolled-back'),write('valid')],guard));assert.equal(count(),1);assert.equal(markers(),0)});
await check('root access preserves explicit stable-owner fast path',async()=>{const root=await context.staffAccess({userId:'owner'});await context.authorizedRun(database,write('owner'),context.authorizationFor(root,'owner',permissionKeys));assert.equal(count(),2);assert.equal(markers(),0)});
let productReads=0;context.actionPermissions=()=>['catalog.write'];context.revision=async()=>2;context.findProduct=async()=>{productReads++;return {price:1000,status:'PUBLISHED',currency:'KRW',unit:'PERSON'}};await load('staff-authorization');
await check('future global revision cannot authorize protected fields from an older product',async()=>{await assert.rejects(context.authorizeStaffAction({root:false,permissions:['catalog.write']},'commerce','POST',{op:'save-product',revision:3,product:{id:'p',price:1000,status:'PUBLISHED',currency:'KRW',unit:'PERSON'}}),e=>e.status===409);assert.equal(productReads,0)});
sqlite.close();console.log(JSON.stringify({passed,scope:'Actual authorization modules and migration constraints on transactional SQLite; no network or production writes'}));
