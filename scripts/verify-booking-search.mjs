import assert from 'node:assert/strict';
import {reservationDisplayFixture} from './test-reservation-display.mjs';
let current={userId:'qa-admin',email:'admin@example.test'},passed=0;
const e=await reservationDisplayFixture({'@/app/chatgpt-auth':{getChatGPTUser:async()=>current}}),{sql,load,env,hooks,objects}=e,core=load('lib/booking-export-core.ts'),search=load('lib/booking-search.ts'),service=load('lib/service.ts'),exports=load('lib/booking-exports.ts');
const check=async(label,fn)=>{await fn();passed++;console.log('PASS '+label);};
const who=id=>{current=id?{userId:id,email:id+'@example.test'}:null;};
const call=async(action,params={},id='qa-admin')=>{who(id);const r=await service.api(new Request('https://search.test/api/owned?'+new URLSearchParams(params),{headers:{'X-JHT-Subject':id}}),action);return{status:r.status,data:await r.json()};};
const exported=async(body,params={},id='qa-admin')=>{who(id);const r=await exports.bookingExportApi(new Request('https://search.test/api/admin/exports?'+new URLSearchParams(params),{method:body?'POST':'GET',headers:{'X-JHT-Subject':id,...(body?{Origin:'https://search.test','Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined}));return{status:r.status,data:r.headers.get('content-type')?.includes('application/json')?await r.json():Buffer.from(await r.arrayBuffer())};};
const ok=r=>{assert.equal(r.status,200,JSON.stringify(r.data));return r.data;},ids=d=>d.bookings.map(b=>b.id).sort();
const insert=(table,data)=>{const columns=sql.prepare('PRAGMA table_info('+table+')').all(),row=Object.fromEntries(columns.filter(c=>c.dflt_value===null&&c.notnull).map(c=>[c.name,c.type==='INTEGER'?0:'']));Object.assign(row,data);sql.prepare('INSERT INTO '+table+'('+Object.keys(row).join(',')+') VALUES('+Object.keys(row).map(()=>'?').join(',')+')').run(...Object.values(row));};
sql.exec("UPDATE bookings SET status_version=1,agent_account_id=owner_id");
const snapshot=structuredClone(e.snapshot);snapshot.bookingAnswers={travelers:[{nameEn:'Alice_100%',nameZh:'张小明'}],order:{}};
sql.prepare("UPDATE bookings SET snapshot=?,partner_reference='PARTNER_100%',created_at=?,service_date='2030-01-02' WHERE id='own'").run(JSON.stringify(snapshot),Date.parse('2030-01-01T15:00:00Z'));
sql.prepare("UPDATE bookings SET created_at=?,service_date='2030-01-03' WHERE id='sub-booking'").run(Date.parse('2030-01-02T14:59:59.999Z'));
const base=sql.prepare("SELECT * FROM bookings WHERE id='own'").get();
for(const [id,created] of [['before',Date.parse('2030-01-01T14:59:59.999Z')],['after',Date.parse('2030-01-02T15:00:00Z')],['no-workflow',Date.parse('2030-01-03T15:00:00Z')]])insert('bookings',{...base,id,reference:'JT-'+id,quote_id:'q-'+id,idempotency_key:'key-'+id,fingerprint:'fp-'+id,created_at:created,snapshot:JSON.stringify(e.snapshot),partner_reference:'REF-'+id});
for(const [id,operator,pending,review,markers]of [['own','op-a','SUPPLIER',1,['VIP','literal_%']],['sub-booking','','NONE',0,[]],['outside','op-a','OP',1,['VIP']]]){
 const document={...load('lib/booking-workflow-types.ts').emptyWorkflow(),operator:operator?{userId:operator,name:'Operator Alice'}:null,pendingParty:pending,reviewedBookingVersion:review,markers};
 insert('booking_workflows',{booking_id:id,revision:1,operator_id:operator,state:'OPEN',reviewed_booking_version:review,document:JSON.stringify(document),updated_at:1,updated_by:'qa-admin'});
}
const captured={version:1,coverage:'AT_BOOKING',tags:[{groupId:'group',groupName:'Destinations',tagId:'old-seoul',packageId:'',path:[{id:'kr',name:'Korea'},{id:'old-seoul',name:'Historic Seoul_%'}],public:false}]};
sql.prepare("UPDATE booking_classifications SET document=? WHERE booking_id='own' AND booking_version=1").run(JSON.stringify(captured));
sql.prepare("UPDATE booking_classifications SET document=? WHERE booking_id='before' AND booking_version=1").run(JSON.stringify({version:1,coverage:'UNRECORDED_LEGACY',tags:[]}));
for(const id of ['supplier-a','supplier-b'])insert('suppliers',{id,code:id,name:id==='supplier-a'?'Supplier Alpha':'Supplier Beta',status:'ACTIVE',revision:1});
for(const [id,supplier,status,reference]of [['one','supplier-a','ACCEPTED','EXT-A_100%'],['two','supplier-a','ORDERED','SECOND'],['other','supplier-b','ACCEPTED','EXT-B'],['draft','supplier-a','DRAFT','DRAFT-REF']])insert('purchase_orders',{id,code:'PO-'+id,booking_id:'own',supplier_id:supplier,resource_id:'not-needed-for-search',status,revision:1,booking_version:1,currency:'KRW',cost_minor:1,charge_minor:1,document:JSON.stringify({supplierReference:reference})});
const storedBefore=sql.prepare('SELECT * FROM bookings ORDER BY id').all();

await check('inactive extensions preserve the exact legacy normalization and fingerprint input order',()=>{
 const legacy={q:'',status:'',fulfillment:'',from:'',to:'',basis:'SERVICE',bookingIds:[]};
 assert.equal(JSON.stringify(core.exportFilters({})),JSON.stringify(legacy));assert.equal(JSON.stringify(core.exportFilters(Object.fromEntries(search.bookingSearchKeys.map(k=>[k,''])))),JSON.stringify(legacy));assert.equal(JSON.stringify(core.exportFilters({referenceMatch:'CONTAINS'})),JSON.stringify(legacy));
});
for(const bad of [{serviceFrom:'2030-01-01'},{bookedFrom:'2030-02-30',bookedTo:'2030-03-01'},{serviceFrom:'2030-01-02',serviceTo:'2030-01-01'},{productId:'bad/id'},{pendingParty:'__proto__'},{assignment:'OTHER'},{referenceMatch:'EXACT'},{assignment:'UNASSIGNED',operatorName:'Alice'},{tagName:'Seoul',tagCoverage:'UNRECORDED'},{contactName:'a\nname'},{travelerName:['Alice']},{supplierId:12}])await check('invalid advanced input rejected '+JSON.stringify(bad),async()=>{const r=await exported(undefined,{mode:'preview',...Object.fromEntries(Object.entries(bad).map(([k,v])=>[k,typeof v==='string'?v:JSON.stringify(v)]))});if(typeof Object.values(bad)[0]==='number'||Array.isArray(bad.travelerName))assert.throws(()=>core.exportFilters(bad));else assert.equal(r.status,400,JSON.stringify(r));});

const cases=[
 [{bookedFrom:'2030-01-02',bookedTo:'2030-01-02'},['own','sub-booking']],
 [{bookedFrom:'2030-01-02',bookedTo:'2030-01-02',serviceFrom:'2030-01-02',serviceTo:'2030-01-02'},['own']],
 [{productId:e.product.id,packageId:'standard',optionId:'option-0'},['after','before','no-workflow','outside','own','sub-booking']],
 [{productId:'missing'},[]],
 [{productName:'Owned service',packageName:'Package standard',optionName:'option-0'},['after','before','no-workflow','outside','own','sub-booking']],
 [{partnerReference:'_100%'},['own']],
 [{partnerReference:'PARTNER_100%',referenceMatch:'EXACT'},['own']],
 [{partnerReference:'PARTNER',referenceMatch:'EXACT'},[]],
 [{travelerName:'Alice_100%'},['own']],
 [{travelerName:'张小明'},['own']],
 [{travelerName:'Alice_10%'},[]],
 [{agencyName:'other-agency'},['outside']],
 [{accountCode:'sub'},['sub-booking']],
 [{agencyId:'agency',accountId:'master'},['after','before','no-workflow','own']],
 [{supplierName:'Supplier Alpha'},['own']],
 [{supplierName:'Alpha',supplierReference:'EXT-B'},[]],
 [{supplierName:'Alpha',supplierReference:'EXT-A_100%',purchaseCode:'PO-one'},['own']],
 [{supplierId:'supplier-b',purchaseCode:'PO-one'},[]],
 [{supplierReference:'DRAFT-REF'},[]],
 [{operatorName:'Alice',pendingParty:'SUPPLIER',marker:'VIP'},['own']],
 [{operatorId:'op-a',workflowReview:'CURRENT'},['outside','own']],
 [{assignment:'UNASSIGNED'},['after','before','no-workflow','sub-booking']],
 [{pendingParty:'UNRECORDED'},['after','before','no-workflow']],
 [{pendingParty:'NONE'},['sub-booking']],
 [{workflowReview:'REVIEW'},['after','before','no-workflow','sub-booking']],
 [{marker:'literal_%'},['own']],
 [{marker:'literal_'},[]],
 [{tagName:'Historic Seoul_%'},['own']],
 [{tagName:'Historic Seoul_foo'},[]],
 [{tagCoverage:'UNRECORDED'},['before']],
 [{tagCoverage:'UNTAGGED'},['after','no-workflow','outside','sub-booking']],
 [{supplierReference:"%' OR 1=1 --"},[]]
];
for(const [filters,expected]of cases)await check('same real SQL selection for list and export '+JSON.stringify(filters),async()=>{
 const listed=ok(await call('admin',{...filters,view:'summary-v1',filtersVersion:'1'})),preview=ok(await exported(undefined,{mode:'preview',...filters}));assert.deepEqual(ids(listed),expected);assert.equal(listed.total,expected.length);assert.deepEqual(preview.rows.map(b=>b.id).sort(),expected);assert.equal(preview.total,expected.length);assert.deepEqual(listed.filters,core.exportFilters(filters));
});
for(const locale of ['ko','en','zh-CN','ja','id','es'])await check(locale+' scoped Master/Sub and foreign agency advanced search',async()=>{
 const f={locale,bookedFrom:'2030-01-02',bookedTo:'2030-01-02',view:'summary-v1'};
 assert.deepEqual(ids(ok(await call('bookings-get',f,'master'))),['own','sub-booking']);assert.deepEqual(ids(ok(await call('bookings-get',f,'sub'))),['sub-booking']);
 assert.equal(ok(await call('bookings-get',{...f,agencyId:'other-agency'},'master')).total,0);assert.equal(ok(await call('bookings-get',{...f,accountCode:'master'},'sub')).total,0);
});
for(const f of [{supplierName:'Alpha'},{supplierReference:'EXT-A'},{operatorName:'Alice'},{pendingParty:'NONE'},{tagName:'Seoul'}])await check('partner cannot use a private staff predicate '+JSON.stringify(f),async()=>{const r=await call('bookings-get',f,'master');assert.equal(r.status,403);assert.equal(r.data.total,undefined);});

insert('staff_roles',{id:'search-reader-role',name:'Search reader',permissions:JSON.stringify(['bookings.read','bookings.export']),status:'ACTIVE',revision:1});insert('staff_accounts',{id:'search-reader-account',user_id:'search-reader',email:'search-reader@example.test',name:'Search reader',role_id:'search-reader-role',status:'ACTIVE',revision:1,request_key:'search-reader'});
for(const f of [{supplierName:'Alpha'},{operatorName:'Alice'},{tagCoverage:'RECORDED'}])await check('export reader cannot preview or create private-filter jobs '+JSON.stringify(f),async()=>{assert.equal((await exported(undefined,{mode:'preview',...f},'search-reader')).status,403);assert.equal((await call('admin',f,'search-reader')).status,403);});

const template=ok(await exported({op:'save-template',revision:0,template:core.defaultExportTemplate,reason:'Shared advanced filter test',requestKey:crypto.randomUUID()})).templateId;
const filters={supplierName:'Alpha',supplierReference:'EXT-A_100%',operatorName:'Alice',marker:'VIP',tagName:'Historic Seoul_%',bookedFrom:'2030-01-02',bookedTo:'2030-01-02'};
const create=(f=filters)=>({op:'create',templateId:template,templateRevision:1,filters:f,format:'csv',requestKey:crypto.randomUUID()});
await check('private-filter job cannot be submitted directly without its predicate permissions',async()=>{assert.equal((await exported(create(),{},'search-reader')).status,403);assert.equal(sql.prepare('SELECT COUNT(*) n FROM booking_exports').get().n,0);});
let job;
await check('actual generated CSV uses the same single booking and durable canonical filters',async()=>{
 job=ok(await exported(create())).job;assert.equal(job.bookingCount,1);assert.deepEqual(job.filters,core.exportFilters(filters));ok(await exported({op:'run',jobId:job.id}));const file=ok(await exported(undefined,{mode:'download',jobId:job.id}));assert.ok(file.toString().includes('JT-own'));assert.ok(!file.toString().includes('JT-outside'));assert.equal(file.toString().split('\r\n').length,2);
});
await check('multiple matching POs never duplicate an internal booking or its export row',async()=>{const j=ok(await exported(create({supplierName:'Alpha'}))).job;assert.equal(j.bookingCount,1);assert.equal(j.rowCount,1);});
await check('new name-filter export requires personal-data permission even when contact cells are unselected',async()=>{assert.equal((await exported(create({travelerName:'Alice'}),{},'search-reader')).status,403);assert.equal((await exported(undefined,{mode:'preview',contactName:'Owned'},'search-reader')).status,403);});

const fullPermissions=['bookings.read','bookings.export','exports.audit','procurement.read','operations.read','catalog.read','exports.personal'];
const setRole=permissions=>sql.prepare('UPDATE staff_roles SET permissions=?,revision=revision+1 WHERE id=?').run(JSON.stringify(permissions),'search-reader-role');
setRole(fullPermissions);
let owned;
await check('authorized non-root staff can generate the full combined-filter export',async()=>{owned=ok(await exported(create(),{},'search-reader')).job;ok(await exported({op:'run',jobId:owned.id},{},'search-reader'));assert.ok(ok(await exported(undefined,{mode:'download',jobId:owned.id},'search-reader')).toString().includes('JT-own'));});
for(const permission of ['procurement.read','operations.read','catalog.read'])await check('revoking '+permission+' blocks old job metadata/history/run/download',async()=>{
 setRole(fullPermissions.filter(p=>p!==permission));const overview=ok(await exported(undefined,{},'search-reader'));assert.ok(!overview.jobs.some(j=>j.id===owned.id));
 for(const mode of ['history','download'])assert.equal((await exported(undefined,{mode,jobId:owned.id},'search-reader')).status,403);
 assert.equal((await exported({op:'run',jobId:owned.id},{},'search-reader')).status,403);setRole(fullPermissions);
});
for(const page of ['1','100'])await check('filter permission revocation after COUNT also rejects page '+page+' rows and total',async()=>{
 let changed=false;hooks.beforeBatch=statements=>{if(!changed&&statements.some(s=>s.query.includes('SELECT COUNT(*) AS total FROM bookings b'))){changed=true;setRole(fullPermissions.filter(p=>p!=='procurement.read'));}};
 const r=await call('admin',{supplierName:'Alpha',view:'summary-v1',page},'search-reader');hooks.beforeBatch=null;assert.ok(changed);assert.equal(r.status,403);assert.equal(r.data.total,undefined);assert.equal(r.data.bookings,undefined);setRole(fullPermissions);
});
await check('permission revocation before snapshot commit rolls back advanced-filter job creation',async()=>{
 let changed=false;const before=sql.prepare('SELECT COUNT(*) n FROM booking_exports').get().n;hooks.beforeBatch=statements=>{if(!changed&&statements.some(s=>s.query.includes('INSERT INTO booking_exports'))){changed=true;setRole(fullPermissions.filter(p=>p!=='operations.read'));}};
 const r=await exported(create(),{},'search-reader');hooks.beforeBatch=null;assert.ok(changed);assert.equal(r.status,409);assert.equal(sql.prepare('SELECT COUNT(*) n FROM booking_exports').get().n,before);setRole(fullPermissions);
});
await check('permission revocation during generated-file storage prevents READY commit',async()=>{
 const j=ok(await exported(create(),{},'search-reader')).job,put=env.BUCKET.put;let changed=false;env.BUCKET.put=async(...args)=>{await put(...args);if(!changed&&args[0].endsWith('.csv')){changed=true;setRole(fullPermissions.filter(p=>p!=='procurement.read'));}};
 const r=await exported({op:'run',jobId:j.id},{},'search-reader');env.BUCKET.put=put;assert.ok(changed);assert.equal(r.status,403);assert.equal(sql.prepare('SELECT status FROM booking_exports WHERE id=?').get(j.id).status,'FAILED');setRole(fullPermissions);
});
await check('permission revocation while bytes load prevents download and audit claim',async()=>{
 const get=env.BUCKET.get;let changed=false;env.BUCKET.get=async key=>{const result=await get(key);if(!changed&&key.endsWith('.csv')){changed=true;setRole(fullPermissions.filter(p=>p!=='catalog.read'));}return result;};
 const count=sql.prepare("SELECT COUNT(*) n FROM booking_export_events WHERE job_id=? AND operation='DOWNLOAD_STARTED'").get(owned.id).n;const r=await exported(undefined,{mode:'download',jobId:owned.id},'search-reader');env.BUCKET.get=get;assert.ok(changed);assert.equal(r.status,403);assert.equal(sql.prepare("SELECT COUNT(*) n FROM booking_export_events WHERE job_id=? AND operation='DOWNLOAD_STARTED'").get(owned.id).n,count);setRole(fullPermissions);
});
await check('all predicates preserve source booking bytes and stay within actual D1 bind limits',()=>{assert.deepEqual(sql.prepare('SELECT * FROM bookings ORDER BY id').all(),storedBefore);assert.equal(e.counts.providerCalls,0);assert.ok(e.counts.maxBindings<=100);});
e.close();console.log(JSON.stringify({passed,scope:'Actual full-schema SQLite/service/export/auth modules and in-memory R2. Independent date boundaries, exact/escaped text, same-PO association, missing/versioned workflow and captured tags, Master/Sub across six locales, identical list/export selections, durable CSV and current predicate permissions at read/create/READY/download. No original/production/provider calls.'}));
