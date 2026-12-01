import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawn,spawnSync,execFileSync} from 'node:child_process';

// An isolated startup/teardown check, never an alternate application server.
// Keep separate from verify-all, which requires an already-running test Worker.
const origin='http://127.0.0.1:8787',runtime=path.resolve('.sites-runtime');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function listening(){return new Promise((resolve,reject)=>{const socket=net.connect({host:'127.0.0.1',port:8787});socket.once('connect',()=>{socket.destroy();resolve(true);});socket.once('error',error=>{socket.destroy();error.code==='ECONNREFUSED'?resolve(false):reject(error);});socket.setTimeout(1000,()=>{socket.destroy();reject(Error('Could not establish local listener ownership.'));});});}
assert.equal(await listening(),false,'Stop the existing local Worker before this standalone check.');
assert.ok(fs.existsSync('dist/server/index.js'),'Build the application first.');
const prepare=spawnSync(process.execPath,['scripts/prepare-isolated-tests.mjs'],{encoding:'utf8',windowsHide:true});
assert.equal(prepare.status,0,prepare.stderr);
const fixture=JSON.parse(fs.readFileSync('.sites-runtime/regression-current.json','utf8'));
assert.ok(path.resolve(fixture.folder).startsWith(runtime+path.sep));
let passed=0,logs='',exit=null;
const check=(value,label)=>{assert.ok(value,label);passed++;console.log('PASS '+label);};
const child=spawn(process.execPath,['scripts/local-test-worker.mjs'],{env:{...process.env,SMTP_RUNTIME_TEST_SENTINEL:'must-not-reach-the-runtime'},stdio:['ignore','pipe','pipe','ipc'],windowsHide:true});
child.stdout.on('data',chunk=>{logs+=chunk;});child.stderr.on('data',chunk=>{logs+=chunk;});
child.on('exit',(code,signal)=>{exit={code,signal};});
const exited=new Promise(resolve=>child.once('exit',(code,signal)=>resolve({code,signal})));
const root={'oai-authenticated-user-id':'qa-admin','oai-authenticated-user-email':'admin@example.test','X-JHT-Subject':'qa-admin'};
async function get(route,headers={}){return fetch(origin+route,{headers,signal:AbortSignal.timeout(5000)});}
let result;
try{
 let ready=null;
 for(let attempt=0;attempt<150;attempt++){
  if(exit)throw Error('Owned test Worker exited during startup.');
  try{const meta=JSON.parse(fs.readFileSync('.sites-runtime/coupon-worker-current.json','utf8')),state=JSON.parse(fs.readFileSync('.sites-runtime/local-worker-runtime-current.json','utf8'));if(meta.parentPid===child.pid&&state.pid===meta.pid&&path.resolve(meta.persistTo)===path.resolve(fixture.persistTo)){ready={meta,state};break;}}catch{}
  await delay(200);
 }
 assert.ok(ready,'Timed out observing the same owned runtime; no restart was attempted.');
 check(ready.meta.runtimeMode==='api-off'&&ready.state.mode==='api-off'&&ready.state.inspectorUrl===null,'default runtime starts without a DevTools inspector');
 check(ready.meta.sanitized===true&&ready.state.mailAndAIConfigured===false,'the guarded child starts after the parent removes forbidden environment markers');
 const config=JSON.parse(fs.readFileSync(ready.meta.config,'utf8'));
 check(JSON.stringify(config.vars)===JSON.stringify({ADMIN_USER_IDS:'qa-admin'})&&[...(config.d1_databases??[]),...(config.r2_buckets??[])].every(binding=>binding.remote===false),'actual generated configuration keeps only the synthetic administrator and LOCAL storage bindings');
 const expectedName='jht-local-'+createHash('sha256').update(path.resolve(fixture.folder)).digest('hex').slice(0,16);
 check(config.name===expectedName&&ready.state.workerName===expectedName&&path.resolve(ready.state.registry)===path.join(path.resolve(fixture.folder),'dev-registry'),'the actual runtime has a fixture-specific name and isolated development registry');
 check(ready.state.requestedWatch===false&&ready.state.watchersStopped===true&&ready.state.liveReload===false&&typeof ready.state.runtimeId==='string'&&Number.isInteger(ready.state.reloadEvents),'configuration and bundler watchers are stopped and runtime identity and reload events are recorded');
 let response=await get('/api/maps/config');check(response.status===200,'non-inspecting runtime serves the application through its HTTP listener');await response.arrayBuffer();
 response=await get('/api/admin/service-areas');check(response.status===401,'anonymous access to geographic administration remains denied');await response.arrayBuffer();
 response=await get('/api/admin/service-areas',{...root,'X-JHT-Subject':'different-subject'});check(response.status===401,'the running handler rejects an incorrect active subject');await response.arrayBuffer();
 response=await get('/api/admin/service-areas',root);const areas=await response.json();check(response.status===200&&areas.document.cities.length===0&&areas.document.bindings.length===0,'actual D1 geography queries work against the newly initialized schema');
 response=await get('/api/admin/migrations?template=service_cities',root);const template=await response.text();check(response.status===200&&template.includes('coordinateOrder')&&template.includes('nameZhCN'),'the authenticated CSV protocol is served by the same runtime');
 response=await get('/brand/jht-logo.svg');const logo=Buffer.from(await response.arrayBuffer());check(response.status===200&&createHash('sha256').update(logo).digest('hex')===createHash('sha256').update(fs.readFileSync('public/brand/jht-logo.svg')).digest('hex'),'static assets retain the exact original cropped JHT logo');
 const before=JSON.parse(fs.readFileSync('.sites-runtime/local-worker-runtime-current.json','utf8'));
 // Rewrite only this owned fixture's configuration; production/build inputs stay untouched.
 const original=fs.readFileSync(ready.meta.config,'utf8');fs.writeFileSync(ready.meta.config,original+'\n');
 try{await delay(1500);response=await get('/api/maps/config');await response.arrayBuffer();const after=JSON.parse(fs.readFileSync('.sites-runtime/local-worker-runtime-current.json','utf8'));check(response.status===200&&after.runtimeId===before.runtimeId&&after.reloadEvents===before.reloadEvents,'a real local configuration rewrite does not reload a watch-disabled runtime');}finally{fs.writeFileSync(ready.meta.config,original);}
 result={passed,scope:'Standalone sanitized LOCAL startup, actual application/auth/SQLite/static asset HTTP and shutdown. No mail, AI, external provider or production calls.',fixture:fixture.folder,inspectorDisabled:true};
}finally{
 if(child.connected)child.send({type:'STOP_LOCAL_TEST_WORKER'});
 const stopped=await Promise.race([exited,delay(10000).then(()=>null)]);
 if(!stopped){if(process.platform==='win32')try{execFileSync('taskkill',['/PID',String(child.pid),'/T','/F'],{stdio:'ignore',windowsHide:true});}catch{}else child.kill('SIGKILL');}
 fs.writeFileSync('.sites-runtime/local-worker-runtime-smoke.log',logs);
 assert.ok(stopped,'Owned runtime did not stop through its lifecycle handler; forced cleanup is not a passing check.');
 assert.equal(stopped.code,0,'Controlled shutdown should report success.');
 for(let attempt=0;attempt<25&&await listening();attempt++)await delay(200);
 check(await listening()===false,'controlled shutdown releases the local HTTP listener');
}
const standalone=spawnSync(process.execPath,['scripts/local-test-worker.mjs','--api-child','--runtime=api-off'],{env:{...process.env,JHT_LOCAL_TEST_PARENT_PID:''},encoding:'utf8',windowsHide:true});
check(standalone.status!==0&&standalone.stderr.includes('sanitized local test parent'),'direct runtime-child invocation cannot bypass the sanitizing parent');
result.passed=passed;fs.writeFileSync('.sites-runtime/local-worker-runtime-smoke.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
