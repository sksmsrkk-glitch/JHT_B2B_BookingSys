import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';

let passed=0;
const check=(value,label)=>{assert.ok(value,label);console.log('PASS '+label);passed++;};
const reject=async(fn,label)=>{let error;try{await fn()}catch(e){error=e;}check(error,label);return error;};
const sql=new DatabaseSync(':memory:');
for(const f of fs.readdirSync('drizzle').filter(f=>/^\d{4}.*\.sql$/.test(f)&&f<'0042').sort())sql.exec(fs.readFileSync('drizzle/'+f,'utf8'));
const before=sql.prepare("SELECT name,sql FROM sqlite_master WHERE type='table' ORDER BY name").all();
const historic=Object.fromEntries(sql.prepare('PRAGMA table_info(bookings)').all().filter(c=>c.dflt_value===null).map(c=>[c.name,c.type==='INTEGER'?0:'']));Object.assign(historic,{id:'before-coupons',reference:'JT-HISTORIC',quote_id:'historic',idempotency_key:'historic',status:'CONFIRMED',total:12345,snapshot:'{"historic":true}'});sql.prepare('INSERT INTO bookings('+Object.keys(historic).join(',')+') VALUES('+Object.keys(historic).map(()=>'?').join(',')+')').run(...Object.values(historic));const historicBefore=sql.prepare('SELECT * FROM bookings').all();
sql.exec("INSERT INTO commerce_state(id,revision) VALUES('global',1) ON CONFLICT(id) DO UPDATE SET revision=1");
const markerBefore=sql.prepare('SELECT * FROM commerce_state').all();
const migration=fs.readdirSync('drizzle').find(f=>/^0042.*\.sql$/.test(f));sql.exec(fs.readFileSync('drizzle/'+migration,'utf8'));
check(sql.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table'").get().n===before.length+4,'coupon migration adds four tables without replacing existing tables');
check(JSON.stringify(sql.prepare('SELECT * FROM commerce_state').all())===JSON.stringify(markerBefore),'coupon migration preserves prior pricing revision');
check(before.every(t=>sql.prepare('SELECT sql FROM sqlite_master WHERE name=?').get(t.name).sql===t.sql),'coupon migration preserves all existing table definitions');
check(JSON.stringify(sql.prepare('SELECT * FROM bookings').all())===JSON.stringify(historicBefore),'coupon migration preserves existing confirmed reservation and snapshot bytes');
await reject(()=>sql.prepare('INSERT INTO coupons(id,code,document,revision,updated_at) VALUES(?,?,?,?,?)').run('invalid','BAD123','{}',1,1),'database constraint rejects a coupon missing its embedded ID and code');
check(sql.prepare("SELECT COUNT(*) n FROM sqlite_master WHERE type='index' AND name='coupon_redemption_time'").get().n===1,'global coupon history has a chronological pagination index');
let beforeWrite=null,loseAck=false,failCommit=false;
class Statement{
 constructor(text,args=[]){this.text=text;this.args=args;}
 bind(...args){return new Statement(this.text,args);}
 async first(){return sql.prepare(this.text).get(...this.args)??null;}
 async all(){return {results:sql.prepare(this.text).all(...this.args)};}
 async run(){const r=sql.prepare(this.text).run(...this.args);return {meta:{changes:Number(r.changes)}};}
}
const database={prepare:text=>new Statement(text),batch:async statements=>{
 const writing=statements.some(s=>/^\s*(INSERT|UPDATE|DELETE)/.test(s.text));
 if(writing&&beforeWrite){const hook=beforeWrite;beforeWrite=null;hook();}
 sql.exec('BEGIN');
 try{const results=statements.map(s=>{const p=sql.prepare(s.text);if(p.columns().length)return {results:p.all(...s.args),meta:{changes:0}};const r=p.run(...s.args);return {results:[],meta:{changes:Number(r.changes)}};});if(writing&&failCommit){failCommit=false;throw Error('Synthetic commit failure');}sql.exec('COMMIT');if(writing&&loseAck){loseAck=false;throw Error('Synthetic lost acknowledgement');}return results;}
 catch(e){if(sql.isTransaction)sql.exec('ROLLBACK');throw e;}
}};
class AppError extends Error{constructor(message,status=400){super(message);this.status=status;}}
const product={id:'p',title:'Synthetic product',status:'PUBLISHED',sellingModel:{packages:[{id:'pkg',name:'Package'},{id:'other',name:'Other'}]}},overrides={
 'cloudflare:workers':{env:{DB:database}},
 './booking-logic':{AppError,clean:(v,n)=>typeof v==='string'?v.trim().slice(0,n):'',digest:async v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')},
 './commerce':{revision:async()=>sql.prepare("SELECT revision FROM commerce_state WHERE id='global'").get().revision,listProducts:async()=>[product],today:()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(Date.now())}
},cache=new Map();
function load(file){if(cache.has(file))return cache.get(file).exports;const module={exports:{}};cache.set(file,module);vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module,exports:module.exports,require:id=>overrides[id]??load(path.posix.normalize(path.posix.join(path.posix.dirname(file),id))+'.ts'),crypto,TextEncoder,Date,Intl,structuredClone,console},{filename:file});return module.exports;}
const core=load('lib/coupon-core.ts'),admin=load('lib/coupon-admin.ts'),revision=()=>overrides['./commerce'].revision();
const definition=(extra={})=>({id:'spring',code:'AbC234',name:'Spring coupon',names:{ko:'봄 쿠폰',en:'Spring coupon',ja:'春クーポン','zh-CN':'春季优惠券',id:'Kupon musim semi',es:'Cupón de primavera'},memo:'PRIVATE INTERNAL NOTE',status:'ACTIVE',currency:'KRW',type:'FIXED',value:10,minimumMinor:0,maximumMinor:null,usageLimit:3,bookingPeriods:[],travelPeriods:[],weekdays:[0,1,2,3,4,5,6],scope:'ALL',targets:[],...extra});
const c=core.normalizeCoupon(definition()),line=(key='a',totalKrw=100,extra={})=>({key,productId:'p',packageId:'pkg',serviceDate:'2026-12-20',totalKrw,...extra}),calculate=(c,lines=[line()],options={})=>core.calculateCoupon(c,lines,{bookingDate:'2026-11-29',used:0,portalEnabled:true,fxMicros:1000000,...options});
const permissions=load('lib/permissions.ts');
check(permissions.actionPermissions('coupons-admin','GET',{}).join(',')==='coupons.read'&&permissions.actionPermissions('coupons-admin','POST',{}).join(',')==='coupons.write','coupon administration maps read and write operations to separate staff permissions');
check(permissions.expandedPermissions(['coupons.history']).includes('bookings.read')&&permissions.expandedPermissions(['coupons.write']).includes('pricing.read'),'coupon usage and write permissions include the necessary data dependencies');
check(!permissions.rolePresets.product.includes('coupons.write')&&permissions.rolePresets.couponManager.includes('coupons.history'),'coupon manager is explicit and ordinary product role is not silently elevated');
check(c.code==='AbC234'&&core.couponCode('abc234')!=='AbC234','source coupon codes preserve case');
for(const code of ['ABC','ABCDEFGHI','Ab-23',' AbC234','AbC234 ','한국123',12345])await reject(()=>core.couponCode(code),'reject invalid coupon code '+JSON.stringify(code));
check(c.names.ja==='春クーポン'&&Object.keys(c.names).length===6,'coupon customer names support all six portal languages');
check(core.normalizeCoupon(definition({memo:'Line one\nLine two'})).memo==='Line one\nLine two','internal memo supports multiline source text');
await reject(()=>core.normalizeCoupon(definition({memo:'x'.repeat(201)})),'internal coupon memo respects source 200-character limit');
await reject(()=>core.normalizeCoupon(definition({names:{fr:'Inconnu'}})),'unconfigured coupon language is rejected');
await reject(()=>core.normalizeCoupon({...definition(),unexpected:'value'}),'unknown coupon definition properties are rejected');
for(const value of [0,100,1.5,NaN,Infinity])await reject(()=>core.normalizeCoupon(definition({type:'PERCENT',value})),'percentage coupon only accepts source 1–99 integer range '+value);
await reject(()=>core.normalizeCoupon(definition({maximumMinor:100})),'fixed coupons cannot have a percentage-only discount cap');
await reject(()=>core.normalizeCoupon(definition({usageLimit:0})),'limited coupon usage must be positive');
check(core.couponMinor('10.25','USD')===1025&&core.couponMinor(125,'JPY')===125,'coupon amounts use currency minor units');
await reject(()=>core.couponMinor('1.1','KRW'),'KRW fractional coupon amounts are rejected');
await reject(()=>core.couponMinor(10.255,'USD'),'USD excess decimal places are rejected');
await reject(()=>core.normalizeCoupon(definition({bookingPeriods:[{from:'2026-02-30',to:''}]})),'nonexistent date is rejected');
await reject(()=>core.normalizeCoupon(definition({travelPeriods:[{from:'',to:''}]})),'an enabled coupon period needs at least one boundary');
await reject(()=>core.normalizeCoupon(definition({travelPeriods:[{from:'2027-01-01',to:'2026-01-01'}]})),'reversed coupon period is rejected');
const dated=core.normalizeCoupon(definition({bookingPeriods:[{from:'2026-11-29',to:'2026-11-29'},{from:'2026-12-24',to:''}],travelPeriods:[{from:'',to:'2026-12-20'}]}));
check(calculate(dated).discountKrw===10,'booking and trip date boundaries are inclusive');
check(calculate(dated,[line()],{bookingDate:'2027-01-01'}).discountKrw===10,'open-ended booking periods remain valid');
await reject(()=>calculate(dated,[line()],{bookingDate:'2026-12-10'}),'gaps between booking periods are ineligible');
await reject(()=>calculate(dated,[line('a',100,{serviceDate:'2026-12-21'})]),'trip date outside coupon periods is rejected');
await reject(()=>calculate(core.normalizeCoupon(definition({weekdays:[1,2]}))),'weekday restrictions are evaluated against the service date');
await reject(()=>calculate(c,[line()],{portalEnabled:false}),'global portal switch disables coupon validation');
await reject(()=>calculate({...c,status:'DISABLED'}),'disabled coupons do not quote');
check(calculate(c,[line()],{used:2}).discountKrw===10,'last remaining coupon use can quote');
await reject(()=>calculate(c,[line()],{used:3}),'exhausted coupon usage cannot quote');
await reject(()=>calculate(c,[line()],{used:-1}),'invalid usage counters are rejected');
check(calculate({...c,usageLimit:null},[line()],{used:999999}).discountKrw===10,'unlimited coupon does not impose a per-customer use cap');
const included=core.normalizeCoupon(definition({scope:'INCLUDE',targets:[{productId:'p',packageIds:['pkg']}]})),excluded=core.normalizeCoupon(definition({scope:'EXCLUDE',targets:[{productId:'p',packageIds:['pkg']}]}));
check(calculate(included,[line(),line('b',100,{packageId:'new'})]).eligibleKrw===100,'new packages are excluded from an explicit inclusion list');
check(calculate(excluded,[line(),line('b',100,{packageId:'new'})]).eligibleKrw===100,'new packages remain usable outside an explicit exclusion list');
check(calculate({...included,targets:[{productId:'p',packageIds:null}]},[line('a',100,{packageId:'new'})]).eligibleKrw===100,'whole-product inclusion covers future packages');
await reject(()=>calculate(included,[line('a',100,{productId:'other'})]),'orders with no eligible product cannot use the coupon');
await reject(()=>core.normalizeCoupon(definition({scope:'INCLUDE',targets:[]})),'empty explicit product scope is rejected');
await reject(()=>core.normalizeCoupon(definition({scope:'EXCLUDE',targets:[{productId:'p',packageIds:['pkg','pkg']}]})),'duplicate target packages are rejected');
const fixed=calculate(c,[line('z',100),line('a',100),line('b',100)]);
check(fixed.discountKrw===10&&fixed.totalKrw===290&&fixed.allocations.find(l=>l.key==='a').discountKrw===4,'one fixed coupon discount is allocated once per order with stable key tie-break');
check(calculate(c,[line('b',100),line('z',100),line('a',100)]).allocations.find(l=>l.key==='a').discountKrw===4,'reordering lines does not change tied discount allocation');
check(calculate({...c,type:'PERCENT',value:10},[line('a',102)]).discountKrw===10,'percentage coupon rounds half-up to settlement KRW');
check(calculate({...c,type:'PERCENT',value:10},[line('a',105)]).discountKrw===11,'percentage half won rounds up');
check(calculate({...c,type:'PERCENT',value:25,maximumMinor:12},[line('a',100)]).discountKrw===12,'percentage coupon maximum amount caps the whole order reduction');
await reject(()=>calculate({...c,minimumMinor:101}),'eligible amount below coupon minimum is rejected');
check(calculate({...c,minimumMinor:100}).totalKrw===90,'minimum-amount boundary is inclusive');
const usd=core.normalizeCoupon(definition({currency:'USD',value:1,minimumMinor:1}));
await reject(()=>calculate(usd,[line('a',13)],{fxMicros:1350000000}),'FX minimum uses exact rational comparison and cannot round up into eligibility');
check(calculate(usd,[line('a',10000)],{fxMicros:1350000000}).discountKrw===14,'foreign fixed coupon converts minor-unit amount with half-up KRW rounding');
check(calculate({...usd,type:'PERCENT',value:50,maximumMinor:100},[line('a',10000)],{fxMicros:1350000000}).discountKrw===1350,'foreign currency discount cap is converted once');
await reject(()=>calculate(c,[line()],{fxMicros:2}),'KRW coupons reject a forged base rate');
await reject(()=>calculate({...c,value:100}),'a coupon cannot create a zero eligible order');
await reject(()=>calculate({...c,type:'PERCENT',value:99},[line('a',1)]),'rounding cannot silently create a zero-price eligible order');
await reject(()=>calculate(c,[line('a'),line('a')]),'duplicate order keys cannot double-count coupon eligibility');
await reject(()=>calculate(c,[line('a',-1)]),'negative coupon order amount is rejected');
const projection=calculate(c,[line()],{locale:'ja'});
check(projection.name==='春クーポン'&&!JSON.stringify(projection).includes('PRIVATE INTERNAL NOTE'),'customer coupon calculation is localized without leaking internal memo');
for(const currency of Object.keys(load('lib/procurement-types.ts').currencyDigits)){const cc=core.normalizeCoupon(definition({currency,type:'PERCENT',value:10}));check(calculate(cc,[line('a',10000)],{fxMicros:currency==='KRW'?1000000:1000000000}).discountKrw===1000,'percentage coupon supports configured currency '+currency);}
for(const [n,count,discount]of [[999,20,73],[100,3,1],[9999999900,20,999999999]]){const rows=Array.from({length:count},(_,i)=>line('line'+i,n+i)),result=calculate({...c,value:discount},rows);check(result.allocations.reduce((n,r)=>n+r.discountKrw,0)===discount&&result.allocations.reduce((n,r)=>n+r.afterKrw,0)===result.totalKrw&&result.allocations.every(r=>r.afterKrw>=0),'largest-remainder allocation reconciles exact order totals '+n+'/'+count);}
const allow={sql:'1=1',args:[]},prepare=async(op,extra)=>{const body={op,revision:await revision(),...extra},p=await admin.editCoupon({...body,phase:'PREVIEW'},'operator',allow);return {...body,phase:'APPLY',previewHash:p.preview.previewHash,reviewed:true,reason:'Reviewed synthetic coupon',requestKey:crypto.randomUUID()};};
const initial=await admin.couponAdminOverview();check(!initial.settings.enabled&&initial.coupons.length===0,'portal coupon switch defaults off without creating coupons');
const first=await prepare('DEFINITION',{coupon:definition()});check(sql.prepare('SELECT COUNT(*) n FROM coupons').get().n===0,'administrative preview never persists a coupon');
await admin.editCoupon(first,'operator',allow);check((await admin.couponAdminOverview()).coupons[0].used===0,'new coupon has no fabricated usage history');
check((await admin.editCoupon(first,'operator',allow)).replayed===true,'same administrative request replays once');
await reject(()=>admin.editCoupon({...first,reason:'Different content'},'operator',allow),'same request key rejects different coupon edit content');
for(const patch of [{code:'NEW123'},{currency:'USD'},{type:'PERCENT'},{value:11},{minimumMinor:1},{maximumMinor:1},{usageLimit:4}])await reject(()=>prepare('DEFINITION',{coupon:definition(patch)}),'saved discount and code terms remain immutable '+Object.keys(patch)[0]);
const metadata=await prepare('DEFINITION',{coupon:definition({name:'Updated',memo:'Changed internal note',scope:'INCLUDE',targets:[{productId:'p',packageIds:['pkg']}],bookingPeriods:[{from:'2026-01-01',to:''}]})});await admin.editCoupon(metadata,'operator',allow);check((await admin.couponAdminOverview()).coupons[0].name==='Updated','names, internal memo and coupon scope remain editable');
await reject(()=>prepare('DEFINITION',{coupon:definition({id:'duplicate'})}),'exact case-sensitive code must be unique');
await admin.editCoupon(await prepare('DEFINITION',{coupon:definition({id:'lower',code:'abc234'})}),'operator',allow);check((await admin.couponAdminOverview()).coupons.length===2,'different coupon code casing is a distinct source-compatible code');
await reject(()=>prepare('DEFINITION',{coupon:definition({id:'unknown',code:'UNK123',scope:'INCLUDE',targets:[{productId:'missing',packageIds:null}]})}),'coupon targets require existing product IDs');
await reject(()=>prepare('DEFINITION',{coupon:definition({id:'unknown',code:'UNK123',scope:'INCLUDE',targets:[{productId:'p',packageIds:['missing']}]})}),'coupon package targets require existing package IDs');
const stateBefore=sql.prepare('SELECT * FROM coupons ORDER BY id').all(),settings=await prepare('SETTINGS',{enabled:true});
await reject(()=>admin.editCoupon({...settings,previewHash:'forged'},'operator',allow),'forged preview hash cannot enable coupons');
await reject(()=>admin.editCoupon({...settings,reviewed:false},'operator',allow),'coupon changes require explicit completed review');
beforeWrite=()=>sql.prepare("UPDATE commerce_state SET revision=revision+1 WHERE id='global'").run();await reject(()=>admin.editCoupon(settings,'operator',allow),'pricing change between review and commit aborts coupon update');
check(!(await admin.couponAdminOverview()).settings.enabled,'failed revision assertion leaves global coupon switch off');
const permission=await prepare('SETTINGS',{enabled:true});await reject(()=>admin.editCoupon(permission,'operator',{sql:'0=1',args:[]}),'revoked staff authorization aborts coupon change');
check(!(await admin.couponAdminOverview()).settings.enabled,'permission failure rolls back settings and history');
const failed=await prepare('SETTINGS',{enabled:true});const eventsBefore=sql.prepare('SELECT COUNT(*) n FROM coupon_events').get().n;failCommit=true;await reject(()=>admin.editCoupon(failed,'operator',allow),'failed transaction cannot partially enable coupons');
check(sql.prepare('SELECT COUNT(*) n FROM coupon_events').get().n===eventsBefore,'failed transaction leaves no administrative event');
const ack=await prepare('SETTINGS',{enabled:true});loseAck=true;const ackResult=await admin.editCoupon(ack,'operator',allow);check(ackResult.replayed&&!!(await admin.couponAdminOverview()).settings.enabled,'lost acknowledgement reconciles committed switch using the same request key');
check(JSON.stringify(stateBefore)===JSON.stringify(sql.prepare('SELECT * FROM coupons ORDER BY id').all()),'switch changes never rewrite coupon definitions');
const usage={reference:'JO-SYNTHETIC',name:'Coupon frozen at checkout',allocations:[{key:'a',discountKrw:10}]};
sql.prepare('INSERT INTO coupon_redemptions(id,coupon_id,consumption_key,owner_id,agency_id,code,coupon_revision,discount_krw,document,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)').run('use-1','spring','order:synthetic','customer',null,'AbC234',2,10,JSON.stringify(usage),Date.parse('2026-11-29T10:00:00+09:00'));
check((await admin.couponAdminOverview()).coupons.find(c=>c.id==='spring').remaining===2,'remaining coupon use count derives from immutable use records');
check((await admin.couponHistory(new URLSearchParams('code=AbC234&from=2026-11-29&to=2026-11-29'))).discountKrw===10,'coupon history reconciles case-sensitive code, Korea dates and discount total');
check((await admin.couponHistory(new URLSearchParams('code=abc234'))).total===0,'history never matches a differently cased code');
check((await admin.couponHistory(new URLSearchParams('order=SYNTHETIC&customer=customer'))).total===1,'coupon history filters order reference and customer ownership');
check((await admin.couponHistory(new URLSearchParams('order=%'))).total===0,'coupon history escapes wildcard search text');
await reject(()=>admin.couponHistory(new URLSearchParams('page=0')),'coupon history rejects invalid pagination');
await reject(()=>admin.couponHistory(new URLSearchParams('from=2026-02-30')),'coupon history rejects nonexistent date filters');
await reject(()=>database.prepare('INSERT INTO coupon_redemptions SELECT ?,coupon_id,consumption_key,owner_id,agency_id,code,coupon_revision,discount_krw,document,created_at FROM coupon_redemptions').bind('use-2').run(),'one consumption key cannot produce duplicate use records');
check(core.couponUsagePolicy==='CONSUME_ON_ORDER_NO_RESTORE','source-documented cancellation and refund policy retains consumed use');
check(sql.prepare('SELECT COUNT(*) n FROM mutation_guards').get().n===0,'coupon transaction assertions leave no persistent markers');
const source=load('lib/coupon-source.ts'),consumption=load('lib/coupon-consumption.ts'),quoteItems=[{key:'a',snapshot:{product:{id:'p'},selection:{packageId:'pkg'},serviceDate:'2026-12-20',total:100}}];
check(await source.quoteCoupon(quoteItems,'','en',await revision())===null,'empty coupon input bypasses coupon queries and leaves existing pricing unchanged');
const quote=await source.quoteCoupon(quoteItems,'AbC234','ja',await revision());
check(quote.discountKrw===10&&quote.name==='春クーポン'&&quote.revision>0,'server quote reads saved coupon rules, usage, switch and localized name');
check(quote.validUntil>Date.now()&&quote.validUntil<=Date.now()+86400000,'coupon quote expires at the next Korea booking-date boundary');
check(!JSON.stringify(quote).includes('Changed internal note')&&!JSON.stringify(quote).includes('definition'),'server quote never projects internal memo or complete product targeting rules');
const attached=source.attachCoupon(quoteItems,quote);check(attached[0].snapshot.total===90&&attached[0].snapshot.coupon.discountKrw===10&&quoteItems[0].snapshot.total===100,'coupon snapshot attachment uses server allocation without mutating original pricing items');
await reject(async()=>source.quoteCoupon(quoteItems,'ABC234','en',await revision()),'unknown or differently-cased coupon code is unavailable');
await reject(async()=>source.quoteCoupon(quoteItems,'AbC234','en',(await revision())-1),'stale commerce revision cannot produce a coupon quote');
await reject(()=>source.attachCoupon([{key:'missing',snapshot:{total:100}}],quote),'incomplete coupon allocation cannot silently drop an order item');
const foreignBody=await prepare('DEFINITION',{coupon:definition({id:'foreign',code:'USD123',currency:'USD',value:100})});await admin.editCoupon(foreignBody,'operator',allow);
await reject(async()=>source.quoteCoupon(quoteItems,'USD123','en',await revision()),'foreign coupon requires an explicitly configured valid FX rate');
sql.prepare('INSERT INTO exchange_rates(currency,document,updated_at) VALUES(?,?,?)').run('USD',JSON.stringify({currency:'USD',rate:1350,from:'2020-01-01',to:'2099-12-31'}),1);
const foreignItems=[{key:'a',snapshot:{product:{id:'p'},serviceDate:'2026-12-20',total:10000}}],foreign=await source.quoteCoupon(foreignItems,'USD123','en',await revision());
check(foreign.discountKrw===1350&&foreign.fxMicros===1350000000,'server coupon quote freezes configured foreign currency FX');
const oldCount=sql.prepare('SELECT COUNT(*) n FROM coupon_redemptions').get().n;
const guard=consumption.couponConsumptionGuard(quote),valid=()=>sql.prepare('SELECT ('+guard.sql+') AS valid').get(...guard.args).valid;
check(valid()===1,'last-use transaction guard accepts current active coupon rules');
sql.exec('CREATE TABLE synthetic_coupon_intakes(id TEXT PRIMARY KEY)');
function bookingInsert(id,owner='customer',snapshot=attached[0].snapshot){const values={...historic,id:'booking-'+id,reference:'JT-'+id,owner_id:owner,agency_id:null,quote_id:'quote-'+id,idempotency_key:'intake-'+id,total:snapshot.total,snapshot:JSON.stringify(snapshot)};return database.prepare('INSERT INTO bookings('+Object.keys(values).join(',')+') VALUES('+Object.keys(values).map(()=>'?').join(',')+')').bind(...Object.values(values));}
async function intake(id,failStock=false){const marker='guard-'+id;await database.batch([database.prepare('INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN '+guard.sql+' THEN 1 ELSE 0 END').bind(marker,...guard.args),database.prepare('INSERT INTO synthetic_coupon_intakes(id) VALUES(?)').bind(id),bookingInsert(id),...consumption.consumeCouponStatements(quote,'booking:booking-'+id,'customer',null,{reference:'JT-'+id,kind:'BOOKING',bookings:[{key:'a',bookingId:'booking-'+id}]}),...(failStock?[database.prepare('INSERT INTO mutation_guards(id,valid) VALUES(?,0)').bind('stock-'+id)]:[]),database.prepare('DELETE FROM mutation_guards WHERE id=?').bind(marker)]);}
await reject(()=>database.batch(consumption.consumeCouponStatements(quote,'booking:phantom','customer',null,{reference:'JT-phantom',kind:'BOOKING',bookings:[{key:'a',bookingId:'phantom'}]})),'coupon consumption cannot create a use for an absent booking');
await bookingInsert('other-owner','someone-else').run();await reject(()=>database.batch(consumption.consumeCouponStatements(quote,'booking:booking-other-owner','customer',null,{reference:'JT-other-owner',kind:'BOOKING',bookings:[{key:'a',bookingId:'booking-other-owner'}]})),'coupon consumption cannot attach another customer booking');
await reject(()=>intake('stock-failed',true),'later stock failure rolls back coupon use and entire order intake together');
check(sql.prepare('SELECT COUNT(*) n FROM coupon_redemptions').get().n===oldCount&&sql.prepare('SELECT COUNT(*) n FROM synthetic_coupon_intakes').get().n===0,'failed order cannot consume a coupon or retain partial intake');
await intake('first');await intake('last');
check(sql.prepare('SELECT COUNT(*) n FROM coupon_redemptions WHERE coupon_id=?').get('spring').n===3&&valid()===0,'two successful uses consume the exact remaining global allowance');
await reject(()=>intake('over-limit'),'competing order cannot exceed the global coupon use limit');
check(sql.prepare('SELECT COUNT(*) n FROM synthetic_coupon_intakes').get().n===2,'over-limit rejection leaves no order intake row');
const acceptedRecord=sql.prepare("SELECT document FROM coupon_redemptions WHERE consumption_key='booking:booking-first'").get();
check(JSON.parse(acceptedRecord.document).definition.memo==='Changed internal note'&&JSON.parse(acceptedRecord.document).quote.discountKrw===10,'immutable usage record freezes exact internal rule and accepted order allocation');
const expiredGuard=consumption.couponConsumptionGuard({...quote,validUntil:Date.now()-1});check(sql.prepare('SELECT ('+expiredGuard.sql+') valid').get(...expiredGuard.args).valid===0,'transaction guard rejects an expired coupon date boundary');
const changedGuard=consumption.couponConsumptionGuard({...foreign,revision:foreign.revision+1});check(sql.prepare('SELECT ('+changedGuard.sql+') valid').get(...changedGuard.args).valid===0,'transaction guard rejects changed coupon definition revision');
check(consumption.couponConsumptionGuard(null).sql==='1=1','orders without coupons keep the existing intake path');
check(sql.prepare('SELECT COUNT(*) n FROM mutation_guards').get().n===0,'all coupon intake guards roll back or clean up');
const amendments=load('lib/coupon-amendments.ts'),original=sql.prepare("SELECT * FROM bookings WHERE id='booking-first'").get(),changed=await amendments.amendWithCoupon(original,{...quoteItems[0].snapshot,total:200});
check(changed.total===190&&changed.coupon.discountKrw===10&&changed.coupon.amendmentPolicy==='KEEP_ALLOCATED_KRW_DISCOUNT','booking amendment retains the original allocated KRW discount without consuming again');
check(sql.prepare('SELECT COUNT(*) n FROM coupon_redemptions WHERE coupon_id=?').get('spring').n===3,'amendment pricing does not consume another coupon use');
check(!JSON.stringify(changed).includes('Changed internal note'),'amendment quote keeps original internal memo private');
await reject(()=>amendments.amendWithCoupon(original,{...quoteItems[0].snapshot,selection:{packageId:'other'},total:200}),'amendment cannot move an eligible coupon benefit outside its original package scope');
await reject(()=>amendments.amendWithCoupon(original,{...quoteItems[0].snapshot,total:200},'USD123'),'amendment cannot replace an existing coupon code');
await reject(()=>amendments.amendWithCoupon(original,{...quoteItems[0].snapshot,total:9}),'amendment cannot make an allocated coupon amount exceed the new price');
const zero=await amendments.amendWithCoupon(original,{...quoteItems[0].snapshot,total:10}),zeroGuard=amendments.couponAmendmentGuard(zero,original.id);check(sql.prepare('SELECT ('+zeroGuard.sql+') valid').get(...zeroGuard.args).valid===0,'single-booking coupon amendment cannot create a zero-price order');
sql.prepare("UPDATE coupons SET document=json_set(document,'$.status','DISABLED') WHERE id='spring'").run();check((await amendments.amendWithCoupon(original,{...quoteItems[0].snapshot,total:200})).total===190,'disabling a current coupon does not revoke an already consumed benefit');
await reject(()=>amendments.amendWithCoupon({id:'historic',snapshot:'{}'},quoteItems[0].snapshot,'AbC234'),'a new coupon cannot be added retroactively to a booking');
console.log(JSON.stringify({passed,scope:'Real coupon core, management, quotation and consumption SQL; isolated SQLite upgrade and transactional intake harness. Hosted/HTTP front checkout, amendment and cancellation paths are not covered.'}));
