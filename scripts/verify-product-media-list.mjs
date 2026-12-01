import assert from 'node:assert/strict';
import {contentTestEnvironment} from './test-product-content-environment.mjs';
let user={userId:'owned-reader',email:'reader@example.test'},allowed=true,lateRevoke=false,lookups=0,passed=0;
let test;
test=contentTestEnvironment({
 '@/app/chatgpt-auth':{getChatGPTUser:async()=>user},
 './staff-access':{staffAccess:async()=>({allowed}),permits:a=>a.allowed,staffPermissionGuard:()=>({sql:'EXISTS(SELECT 1 FROM owned_media_permission WHERE enabled=1)',args:[]})},
 './commerce':{findProduct:async id=>{lookups++;if(id!=='owned-product'){const {AppError}=test.load('lib/booking-logic.ts');throw new AppError('Not found',404)}return{id,status:'DRAFT'};}}
});
const {sql,env,counts}=test;sql.exec('CREATE TABLE owned_media_permission(enabled INTEGER); INSERT INTO owned_media_permission VALUES(1)');
const insert=sql.prepare("INSERT INTO product_media(id,product_id,object_key,placement,kind,mime,name,alt,sort,deleted,created_at) VALUES(?,?,?,?, 'image','image/png',?,'Owned notice',?, ?,1)");
for(const [id,product,placement,sort,deleted] of[['body','owned-product','RICH_TEXT',1,0],['cover','owned-product','GALLERY',0,0],['hidden','owned-product','RICH_TEXT',0,1],['other','other-product','RICH_TEXT',0,0]])insert.run(id,product,'private-products/'+id,placement,id+'.png',sort,deleted);
const prepare=env.DB.prepare.bind(env.DB);env.DB.prepare=query=>{if(lateRevoke&&query.startsWith('SELECT CASE WHEN'))sql.exec('UPDATE owned_media_permission SET enabled=0');return prepare(query)};
const {listProductMedia,uploadMedia}=test.load('lib/media.ts'),request=(id='owned-product',subject=user?.userId)=>new Request('http://owned.test/api/admin/media?'+new URLSearchParams({productId:id}),{headers:subject?{'X-JHT-Subject':subject}:{}});
async function check(label,fn){await fn();passed++;console.log('PASS '+label)}
try{
 await check('registered gallery and body metadata are ordered without exposing storage keys',async()=>{const r=await listProductMedia(request()),d=await r.json();assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'private, no-store');assert.equal(d.viewerSubject,user.userId);assert.equal(d.productId,'owned-product');assert.deepEqual(d.media.map(m=>[m.id,m.placement]),[['cover','GALLERY'],['body','RICH_TEXT']]);assert.deepEqual(Object.keys(d.media[1]).sort(),['id','kind','mime','name','alt','sort','placement','url'].sort());assert.equal(d.media[1].url,'/api/media/body');assert.ok(!JSON.stringify(d).includes('private-products/'));assert.equal(counts.r2Reads,0)});
 await check('anonymous metadata requests are rejected before product lookup',async()=>{const before=lookups;user=null;assert.equal((await listProductMedia(request())).status,401);assert.equal(lookups,before);user={userId:'owned-reader',email:'reader@example.test'}});
 await check('partner without catalog read permission cannot enumerate files',async()=>{allowed=false;const before=lookups;assert.equal((await listProductMedia(request())).status,403);assert.equal(lookups,before);allowed=true});
 await check('stale account binding cannot read metadata or upload a file',async()=>{const before=lookups;assert.equal((await listProductMedia(request('owned-product','different-subject'))).status,401);const r=new Request('http://owned.test/api/admin/media',{method:'POST',headers:{'X-JHT-Subject':'different-subject','Content-Type':'image/png'},body:new Uint8Array([1])});assert.equal((await uploadMedia(r)).status,401);assert.equal(lookups,before);assert.equal(counts.r2Writes,0)});
 await check('missing product and literal SQL-shaped product IDs return no metadata',async()=>{for(const id of['missing',"owned-product' OR 1=1 --"])assert.equal((await listProductMedia(request(id))).status,404)});
 await check('permission revoked after the metadata query prevents response disclosure',async()=>{lateRevoke=true;const r=await listProductMedia(request());assert.equal(r.status,409);assert.equal((await r.json()).media,undefined);lateRevoke=false;sql.exec('UPDATE owned_media_permission SET enabled=1')});
 await check('excessive registered metadata is rejected rather than silently truncated',async()=>{sql.exec('BEGIN');for(let i=0;i<1999;i++)insert.run('extra-'+i,'owned-product','private-products/extra-'+i,'RICH_TEXT','extra.png',i+2,0);sql.exec('COMMIT');const r=await listProductMedia(request());assert.equal(r.status,413);assert.equal((await r.json()).error,'PRODUCT_MEDIA_LIST_LIMIT')});
 await check('metadata reads perform no object reads, writes or provider calls',async()=>{assert.equal(counts.r2Reads,0);assert.equal(counts.r2Writes,0);assert.equal(counts.providerCalls,0)});
 console.log(JSON.stringify({passed,scope:'Actual 68-migration SQLite metadata queries; controlled mock identity and permission SQL. Separate native HTTP role acceptance required.'}));
}finally{test.close()}
