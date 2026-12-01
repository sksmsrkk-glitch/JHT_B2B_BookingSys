import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawn,execFileSync} from 'node:child_process';
import {createHash,randomUUID} from 'node:crypto';
const runtimeMode=process.argv.find(v=>v.startsWith('--runtime='))?.slice('--runtime='.length)??'api-off';
const apiChild=process.argv.includes('--api-child');
if(!['cli','api-on','api-off'].includes(runtimeMode)||process.argv.slice(2).some(v=>v!=='--api-child'&&!v.startsWith('--runtime=')))throw Error('Use --runtime=cli, api-on or api-off.');
const root=process.cwd(),runtime=path.resolve('.sites-runtime'),fixture=JSON.parse(fs.readFileSync(path.join(runtime,'regression-current.json'),'utf8'));
if(!path.resolve(fixture.folder).startsWith(runtime+path.sep)||path.resolve(fixture.persistTo)!==path.join(path.resolve(fixture.folder),'state')||path.resolve(fixture.sqlFile)!==path.join(path.resolve(fixture.folder),'schema.sql'))throw Error('Owned isolated local fixture required.');
const workerName='jht-local-'+createHash('sha256').update(path.resolve(fixture.folder)).digest('hex').slice(0,16),registry=path.join(path.resolve(fixture.folder),'dev-registry');
if(!fs.existsSync('dist/server/index.js'))throw Error('Run npm run build before starting the isolated test Worker.');
const forbiddenEnvironmentKey=key=>/^(MAIL|OPENAI|GMAIL|SMTP|RESEND|SENDGRID|POSTMARK)/i.test(key)||['CLOUDFLARE_API_TOKEN','CLOUDFLARE_API_KEY','CLOUDFLARE_EMAIL'].includes(key);
if(apiChild){
 if(runtimeMode==='cli'||process.env.JHT_LOCAL_TEST_PARENT_PID!==String(process.ppid)||process.env.CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV!=='false'||Object.keys(process.env).some(forbiddenEnvironmentKey))throw Error('Start the runtime only through the sanitized local test parent.');
 const configPath=path.join(fixture.folder,'worker','wrangler.json'),config=JSON.parse(fs.readFileSync(configPath,'utf8'));
 if(config.name!==workerName||path.resolve(config.main)!==path.resolve('dist/server/index.js')||JSON.stringify(config.vars)!==JSON.stringify({ADMIN_USER_IDS:'qa-admin'})||config.env||fs.readFileSync(path.join(fixture.folder,'worker','.dev.vars'),'utf8')!==''||[...(config.d1_databases??[]),...(config.r2_buckets??[])].some(b=>b.remote!==false))throw Error('Sanitized local bindings required.');
 const {unstable_startWorker}=await import('wrangler');
 const worker=await unstable_startWorker({config:configPath,sendMetrics:false,dev:{remote:false,persist:fixture.persistTo,registry,server:{hostname:'127.0.0.1',port:8787},inspector:runtimeMode==='api-off'?false:{hostname:'127.0.0.1',port:0},watch:false,liveReload:false,enableContainers:false,logLevel:'info'}});
 const runtimeId=randomUUID();let reloadEvents=0,lastReloadAt=null,readyAt=null,watchersStopped=false;
 let resolveFirstReload;const firstReload=new Promise(resolve=>{resolveFirstReload=resolve;});
 const statePath=path.join(runtime,'local-worker-runtime-current.json');
 const writeState=()=>{const state={pid:process.pid,runtimeId,mode:runtimeMode,url:url.href,inspectorUrl:inspectorUrl?.href??null,sanitized:true,mailAndAIConfigured:false,persistTo:fixture.persistTo,workerName,registry,requestedWatch:false,watchersStopped,liveReload:worker.config.dev.liveReload,reloadEvents,lastReloadAt,readyAt},temporary=statePath+'.'+process.pid+'.tmp';fs.writeFileSync(temporary,JSON.stringify(state,null,2));fs.renameSync(temporary,statePath);};
 // Count documented runtime events, never their payload (which may contain bindings).
 worker.raw.on('reloadComplete',()=>{reloadEvents++;lastReloadAt=new Date().toISOString();resolveFirstReload();if(readyAt)writeState();console.log('LOCAL_WORKER_RELOAD_EVENT '+JSON.stringify({reloadEvents,at:lastReloadAt}));});
 await worker.ready;const url=await worker.url,inspectorUrl=await worker.inspectorUrl;
 if(url.hostname!=='127.0.0.1'||url.port!=='8787'||runtimeMode==='api-off'&&inspectorUrl!==undefined||worker.config.name!==workerName||worker.config.dev.liveReload!==false||path.resolve(worker.config.dev.registry??'')!==registry){await worker.dispose();throw Error('Unexpected local runtime configuration.');}
 // worker.ready describes the proxy listener, not completion of application loading.
 let initialTimer;try{await Promise.race([firstReload,new Promise((_,reject)=>{initialTimer=setTimeout(()=>reject(Error('Initial LOCAL application reload was not observed.')),45000);})]);}catch(error){await worker.dispose();throw error;}finally{clearTimeout(initialTimer);}
 // This installed Wrangler declares dev.watch but omits it during resolution.
 // After the initial bundle is loaded, stop its public config/build controllers;
 // retain the same application runtime and HTTP proxy until controlled shutdown.
 await worker.raw.config.teardown();await worker.raw.bundler.teardown();watchersStopped=true;
 readyAt=new Date().toISOString();writeState();
 console.log('Ready sanitized LOCAL Worker '+url.href+'; inspector '+(inspectorUrl?'enabled':'disabled'));
 let stopping=false;const stop=async()=>{if(stopping)return;stopping=true;try{await worker.dispose();process.exitCode=0;}catch{process.exitCode=1;}};process.on('SIGINT',stop);process.on('SIGTERM',stop);
}else{
const dir=path.join(fixture.folder,'worker');fs.mkdirSync(dir,{recursive:true});const config=JSON.parse(fs.readFileSync('dist/server/wrangler.json','utf8'));config.name=workerName;config.main=path.resolve('dist/server/index.js');config.assets={...config.assets,directory:path.resolve('dist/client')};config.vars={ADMIN_USER_IDS:'qa-admin'};delete config.env;for(const binding of [...(config.d1_databases??[]),...(config.r2_buckets??[])])binding.remote=false;
const configPath=path.join(dir,'wrangler.json');fs.writeFileSync(configPath,JSON.stringify(config));fs.writeFileSync(path.join(dir,'.dev.vars'),'');
const safeEnv={...process.env,CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV:'false',WRANGLER_SEND_METRICS:'false',JHT_LOCAL_TEST_PARENT_PID:String(process.pid)};for(const key of Object.keys(safeEnv))if(forbiddenEnvironmentKey(key))delete safeEnv[key];
const cli=path.resolve('node_modules/wrangler/bin/wrangler.js'),prefix=['--import',pathToFileURL(path.resolve('scripts/sites-env.mjs')).href,cli],initialized=path.join(fixture.folder,'init.complete');if(!fs.existsSync(initialized)){const init=execFileSync(process.execPath,[...prefix,'d1','execute','DB','--local','--persist-to',fixture.persistTo,'--config',configPath,'--file',fixture.sqlFile,'--json'],{env:safeEnv,encoding:'utf8',windowsHide:true,maxBuffer:16*1024*1024});fs.writeFileSync(path.join(fixture.folder,'init.log'),init);fs.writeFileSync(initialized,new Date().toISOString());}
const args=runtimeMode==='cli'?[...prefix,'dev','--config',configPath,'--local','--persist-to',fixture.persistTo,'--ip','127.0.0.1','--port','8787','--inspector-port','0']:['--import',pathToFileURL(path.resolve('scripts/sites-env.mjs')).href,path.resolve('scripts/local-test-worker.mjs'),'--api-child','--runtime='+runtimeMode];
const child=spawn(process.execPath,args,{env:safeEnv,stdio:'inherit',windowsHide:true});
fs.writeFileSync(path.join(runtime,'coupon-worker-current.json'),JSON.stringify({pid:child.pid,parentPid:process.pid,config:configPath,persistTo:fixture.persistTo,sanitized:true,mailAndAIConfigured:false,helper:'scripts/local-test-worker.mjs',runtimeMode},null,2));
let stopping=false;const stop=()=>{if(stopping)return;stopping=true;if(process.platform==='win32'){try{execFileSync('taskkill',['/PID',String(child.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'});}catch{}}else child.kill('SIGINT');};process.on('SIGINT',stop);process.on('SIGTERM',stop);if(process.send)process.on('message',message=>{if(message?.type==='STOP_LOCAL_TEST_WORKER')stop();});child.on('error',e=>{console.error(e.message);process.exitCode=1;});child.on('exit',code=>{process.exitCode=stopping?0:code??1;if(process.connected)process.disconnect();});
}
