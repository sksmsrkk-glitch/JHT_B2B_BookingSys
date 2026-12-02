import assert from 'node:assert/strict';
import {catalogGrowthFixture,growthId} from './test-catalog-growth.mjs';
let passed=0;const check=async(label,fn)=>{await fn();passed++;console.log('PASS '+label);};
for(const profile of [{size:153},{size:1530},{size:153,drafts:1001},{size:1530,sameTimestamp:true}]){
 const e=await catalogGrowthFixture(profile),{sql,load}=e;
 try{
  const commerce=load('lib/commerce.ts'),translations=load('lib/translations.ts'),service=load('lib/service.ts');
  let productRows=0,privateRows=0;const batch=e.env.DB.batch.bind(e.env.DB);
  e.env.DB.batch=async statements=>{const result=await batch(statements);if(statements[0]?.query.startsWith('SELECT id,document,revision FROM products')){productRows+=result[0].results.length;privateRows+=result[0].results.filter(p=>p.id.startsWith('catalog-draft-')).length;}return result;};
  await check(JSON.stringify(profile)+' preserves every public product, model and gallery beyond the former independent caps',async()=>{
   const products=await commerce.listProducts(),ids=new Set(products.map(p=>p.id));assert.equal(products.length,e.size);assert.equal(ids.size,e.size);assert.ok(ids.has(growthId(1))&&ids.has(growthId(e.size)));assert.equal(privateRows,0);
   for(const p of products){assert.equal(p.sellingModel.enabled,true);assert.equal(p.media.length,4);assert.deepEqual(p.media.map(m=>m.sort),[0,1,2,3]);assert.equal(p.sellingModel.packages[0].options.some(o=>o.id==='hidden-option'),false);}
  });
  await check(JSON.stringify(profile)+' admin keeps drafts and full disabled source models',async()=>{const products=await commerce.listProducts(true);assert.equal(products.filter(p=>p.status==='PUBLISHED').length,e.size);assert.equal(products.filter(p=>p.status==='DRAFT').length,e.drafts);assert.equal(products.find(p=>p.id===growthId(1)).sellingModel.packages[0].options.find(o=>o.id==='hidden-option').enabled,false);});
  await check(JSON.stringify(profile)+' selected product IDs read only the requested source rows and exclude private drafts',async()=>{
   const before=productRows,privateBefore=privateRows,ids=[growthId(1),growthId(e.size),growthId(1),'catalog-draft-000001','missing'];
   const {catalog}=await translations.translatedCatalog('en',undefined,ids);assert.deepEqual(new Set(catalog.map(p=>p.id)),new Set([growthId(1),growthId(e.size)]));assert.equal(productRows-before,2);assert.equal(privateRows-privateBefore,0);
   const empty=await translations.translatedCatalog('en',undefined,[]);assert.deepEqual(empty.catalog,[]);
   const fields=load('lib/translation-fields.ts'),digest=load('lib/booking-logic.ts').digest;
   for(let i=2;i<=11;i++){const p=await commerce.findProduct(growthId(i),true);sql.prepare("INSERT INTO product_translations(product_id,locale,source_hash,fields,status,revision,created_at,updated_at,updated_by,model) VALUES(?,'ja',?,?,'REVIEWED',1,1,1,'owned','MANUAL')").run(p.id,await digest(fields.productTranslationSource(p)),JSON.stringify(Object.fromEntries(Object.entries(fields.productTextFields(p)).map(([k,v])=>[k,v?'ja: '+v:'']))));}
   let translatedRows=0;const prepare=e.env.DB.prepare.bind(e.env.DB),wrap=s=>({...s,bind(...args){return wrap(s.bind(...args));},async all(){const result=await s.all();if(s.query.startsWith('SELECT * FROM product_translations'))translatedRows+=result.results.length;return result;}});e.env.DB.prepare=q=>wrap(prepare(q));
   try{const selected=await translations.translatedCatalog('ja',undefined,[growthId(1),growthId(e.size)]);assert.equal(selected.catalog.length,2);assert.equal(selected.catalog.find(p=>p.id===growthId(1)).translation.status,'REVIEWED');assert.equal(translatedRows,1,'Do not read reviewed translations for unrelated published products');}finally{e.env.DB.prepare=prepare;}
  });
  await check(JSON.stringify(profile)+' actual anonymous bootstrap cards and oldest detail retain complete data with no private source mappings',async()=>{
   for(const locale of ['en','ja']){
    const r=await service.api(new Request('http://owned.test/api/bootstrap?locale='+locale+'&catalogView=cards&catalogSchema=2'),'bootstrap'),data=await r.json();assert.equal(r.status,200);assert.equal(data.user,null);assert.equal(data.catalog.length,e.size);assert.equal(new Set(data.catalog.map(p=>p.id)).size,e.size);assert.equal(data.catalog.find(p=>p.id===growthId(1)).sellingEnabled,true);assert.equal(JSON.stringify(data).includes(e.richHtml),false);assert.equal(JSON.stringify(data).includes('private-source-'),false);assert.equal(JSON.stringify(data).includes('Private draft title'),false);
   }
   const r=await service.api(new Request('http://owned.test/api/products/detail?locale=en&productId='+growthId(1)),'public-product'),data=await r.json();assert.equal(r.status,200);assert.equal(data.product.content.richHtml,e.richHtml);assert.equal(data.product.media.length,4);assert.equal(data.product.source,undefined);
  });
  await check(JSON.stringify(profile)+' all six display languages retain reviewed hashes computed from full source options',async()=>{
   for(const locale of ['ko','en','zh-CN','ja','id','es']){const {catalog}=await translations.translatedCatalog(locale,undefined,[growthId(1)]),p=catalog[0];assert.equal(p.title,locale==='en'?e.first.title:locale+': '+e.first.title);if(locale!=='en')assert.equal(p.translation.status,'REVIEWED');assert.equal(p.sellingModel.packages[0].options.some(o=>o.id==='hidden-option'),false);}
   const changed=structuredClone(e.model);changed.packages[0].options.find(o=>o.id==='hidden-option').name='Changed disabled source option';sql.prepare('UPDATE selling_models SET document=? WHERE product_id=?').run(JSON.stringify(changed),growthId(1));
   const {catalog}=await translations.translatedCatalog('ja',undefined,[growthId(1)]);assert.equal(catalog[0].translation.status,'STALE');assert.equal(catalog[0].title,e.first.title);
  });
  assert.equal(e.counts.providerCalls,0);assert.equal(e.counts.r2Writes,0);assert.ok(e.counts.maxBindings<=3);
 }finally{e.close();}
}
for(const scenario of ['future-row-edited','page-fields-change']){
 const e=await catalogGrowthFixture({size:450}),{sql,load}=e;
 try{
  const target=scenario==='future-row-edited'?growthId(100):growthId(400),batch=e.env.DB.batch.bind(e.env.DB);let pages=0,changed=false;
  e.env.DB.batch=async statements=>{const result=await batch(statements);if(statements[0]?.query.startsWith('SELECT id,document,revision FROM products')){pages++;if(!changed&&(scenario==='future-row-edited'?pages===1:result[0].results.some(p=>p.id===target))){changed=true;const p=JSON.parse(sql.prepare('SELECT document FROM products WHERE id=?').get(target).document),m=structuredClone(e.model);p.title='Changed product';m.packages[0].name='Changed package';sql.exec('BEGIN');sql.prepare('UPDATE products SET document=?,updated_at=999999 WHERE id=?').run(JSON.stringify(p),target);sql.prepare('UPDATE selling_models SET document=?,updated_at=999999 WHERE product_id=?').run(JSON.stringify(m),target);sql.exec('COMMIT');}}return result;};
  await check(scenario+' keeps stable cursor coverage and matching product/model values in every returned page',async()=>{const products=await load('lib/commerce.ts').listProducts(),p=products.find(p=>p.id===target);assert.equal(changed,true);assert.equal(products.length,450);assert.equal(new Set(products.map(p=>p.id)).size,450);assert.ok(p);assert.ok(p.title==='Changed product'?p.sellingModel.packages[0].name==='Changed package':p.sellingModel.packages[0].name==='Package standard');});
 }finally{e.close();}
}
{
 const e=await catalogGrowthFixture({size:1}),{sql,load}=e;
 try{
  await check('demo fallback, archived override and legacy daily-price flags retain their previous response shape',async()=>{
   sql.prepare("DELETE FROM products WHERE id='seoul-airport'").run();sql.prepare('INSERT INTO selling_models(product_id,document,revision,updated_at) VALUES(?,?,1,1)').run('seoul-airport',JSON.stringify(e.model));
   sql.prepare("INSERT INTO product_calendar(product_id,date,price,capacity,blackout,note,revision) VALUES(?, '2030-01-02',1234,10,0,'',1)").run(growthId(1));
   const products=await load('lib/commerce.ts').listProducts();assert.equal(products.some(p=>p.id==='seoul-city'),false);const fallback=products.find(p=>p.id==='seoul-airport');assert.equal(fallback.demo,true);assert.deepEqual(fallback.media,[]);assert.equal(fallback.hasDailyPrice,false);assert.equal(fallback.sellingModel.enabled,true);assert.equal(products.find(p=>p.id===growthId(1)).hasDailyPrice,true);
  });
 }finally{e.close();}
}
console.log('Verified '+passed+' catalog growth groups with real SQLite,153/1530 published rows,1001 private drafts, six languages and controlled edit interleavings. External providers and R2 writes forbidden. HTTP/runtime performance is a separate acceptance.');
