import assert from 'node:assert/strict';
import {catalogGrowthFixture,growthId} from './test-catalog-growth.mjs';
let passed=0;const check=async(label,fn)=>{await fn();passed++;console.log('PASS '+label);};
const locales=['ko','en','zh-CN','ja','id','es'];
{
 const e=await catalogGrowthFixture({size:1530,reviewed:'all'}),{load,sql}=e;
 try{
  const t=load('lib/translations.ts'),{productCard}=load('lib/catalog-public.ts'),service=load('lib/service.ts'),ids=[1,49,50,51,100,101,200,201,999,1000,1001,1530].map(growthId);
  for(const locale of locales)await check(locale+' cards match the full reviewed detail pipeline at page boundaries',async()=>{
   const full=await t.translatedCatalog(locale,undefined,ids),cards=await t.translatedCatalogCards(locale,ids);
   assert.deepEqual(cards.catalog.map(productCard),full.catalog.map(productCard));
  });
  const prepare=e.env.DB.prepare.bind(e.env.DB),batch=e.env.DB.batch.bind(e.env.DB);let maxSources=0,maxReviews=0,cardQueries=0,standaloneReviews=0;
  const review=(s,result)=>{if(s.query.startsWith('SELECT t.product_id,t.source_hash,')){cardQueries++;maxReviews=Math.max(maxReviews,result.results.length);for(const r of result.results){assert.ok(!r.fields.includes('Synthetic itinerary content'));assert.ok(!Object.keys(JSON.parse(r.fields)).some(k=>k.startsWith('content.rich.')));}}};
  const wrap=s=>({...s,bind(...args){return wrap(s.bind(...args));},async all(){const result=await s.all();if(s.query.startsWith('SELECT t.product_id,t.source_hash,'))standaloneReviews++;review(s,result);return result;}});
  e.env.DB.prepare=query=>wrap(prepare(query));e.env.DB.batch=async statements=>{const rows=await batch(statements);if(statements[0]?.query.startsWith('SELECT id,document,revision FROM products'))maxSources=Math.max(maxSources,rows[0].results.length);for(let i=0;i<statements.length;i++)review(statements[i],rows[i]);return rows;};
  try{
   for(const locale of locales)await check(locale+' actual anonymous bootstrap retains all1530 reviewed cards with bounded source and label reads',async()=>{
    const r=await service.api(new Request('http://owned.test/api/bootstrap?locale='+locale+'&catalogView=cards&catalogSchema=2'),'bootstrap'),data=await r.json();assert.equal(r.status,200);assert.equal(data.user,null);assert.equal(data.catalog.length,1530);assert.equal(new Set(data.catalog.map(p=>p.id)).size,1530);assert.equal(data.catalog.filter(p=>p.translationState===(locale==='en'?'SOURCE':'REVIEWED')).length,1530);assert.equal(data.catalog[0].id,growthId(1));assert.equal(data.catalog.at(-1).id,growthId(1530));assert.ok(!JSON.stringify(data).includes('private-source-'));assert.ok(!JSON.stringify(data).includes('Synthetic itinerary content'));
   });
   await check('D1 batches review labels with each bounded source page without standalone reads or rich-text fields',()=>{assert.equal(maxSources,50);assert.equal(maxReviews,50);assert.equal(cardQueries,31*6);assert.equal(standaloneReviews,0);});
  }finally{e.env.DB.prepare=prepare;e.env.DB.batch=batch;}
  const fields=load('lib/translation-fields.ts'),digest=load('lib/booking-logic.ts').digest,commerce=load('lib/commerce.ts');
  const publish=async id=>{const p=await commerce.findProduct(id,true),hash=await digest(fields.productTranslationSource(p));for(const locale of locales.filter(l=>l!=='en'))sql.prepare('UPDATE product_translations SET source_hash=?,fields=? WHERE product_id=? AND locale=?').run(hash,JSON.stringify(Object.fromEntries(Object.entries(fields.productTextFields(p)).map(([key,value])=>[key,value?locale+': '+value:'']))),id,locale);};
  await check('batched classification labels match the full pipeline across pages while private groups stay hidden',async()=>{
   const graph=load('lib/catalog-organization-types.ts').normalizeTaxonomy({groups:[{id:'public',name:'Public category',sort:0,public:true,status:'ACTIVE'},{id:'private',name:'Private operator group',sort:1,public:false,status:'ACTIVE'}],tags:[{id:'walk',groupId:'public',parentId:'',name:'Walking tours',sort:0,status:'ACTIVE'},{id:'internal',groupId:'private',parentId:'',name:'Private operator tag',sort:0,status:'ACTIVE'}]});sql.prepare("INSERT INTO catalog_taxonomy(id,document,revision) VALUES('global',?,1)").run(JSON.stringify(graph));
   const tagged=[1,50,51,1530].map(growthId);for(const id of tagged){for(const tag of ['walk','internal'])sql.prepare("INSERT INTO catalog_tag_links(product_id,package_id,tag_id,created_at) VALUES(?,'',?,1)").run(id,tag);await publish(id);}
   for(const locale of locales){const full=(await t.translatedCatalog(locale,undefined,tagged)).catalog.map(productCard),cards=(await t.translatedCatalogCards(locale,tagged)).catalog.map(productCard);assert.deepEqual(cards,full);assert.ok(cards.every(c=>c.classification.length===1));assert.ok(!JSON.stringify(cards).includes('Private operator'));assert.equal(cards[0].classification[0].groupName,locale==='en'?'Public category':locale+': Public category');}
  });
  await check('starting fare names and cover alt text match full detail translation without changing prices or sales eligibility',async()=>{
   const model=structuredClone(e.model);model.packages[0].options[0].fareCategories=[{id:'youth',kind:'CHILD',name:'Youth fare',price:400,enabled:true,remarks:'Do not show on cards',returnTimes:[]}];sql.prepare('UPDATE selling_models SET document=? WHERE product_id=?').run(JSON.stringify(model),growthId(1));await publish(growthId(1));
   for(const locale of locales){const full=(await t.translatedCatalog(locale,undefined,[growthId(1)])).catalog.map(productCard),cards=(await t.translatedCatalogCards(locale,[growthId(1)])).catalog.map(productCard);assert.deepEqual(cards,full);assert.equal(cards[0].startingPrice,400);assert.equal(cards[0].startingFare.name,locale==='en'?'Youth fare':locale+': Youth fare');assert.equal(cards[0].cover.alt,locale==='en'?'Synthetic gallery':locale+': Synthetic gallery');}
  });
  for(const scenario of ['disabled-option','non-cover-image','rich-section'])await check(scenario+' still invalidates reviewed card translations from the complete source hash',async()=>{
   await publish(growthId(1));if(scenario==='disabled-option'){const m=JSON.parse(sql.prepare('SELECT document FROM selling_models WHERE product_id=?').get(growthId(1)).document);m.packages[0].options.find(o=>!o.enabled).name+=' changed';sql.prepare('UPDATE selling_models SET document=? WHERE product_id=?').run(JSON.stringify(m),growthId(1));}
   else if(scenario==='non-cover-image')sql.prepare('UPDATE product_media SET alt=? WHERE product_id=? AND sort=3').run('Changed non-cover text',growthId(1));
   else{const p=JSON.parse(sql.prepare('SELECT document FROM products WHERE id=?').get(growthId(1)).document);p.content.richSections={inclusions:'<p>Changed section outside card fields</p>'};sql.prepare('UPDATE products SET document=? WHERE id=?').run(JSON.stringify(p),p.id);}
   const full=(await t.translatedCatalog('ja',undefined,[growthId(1)])).catalog.map(productCard),cards=(await t.translatedCatalogCards('ja',[growthId(1)])).catalog.map(productCard);assert.deepEqual(cards,full);assert.equal(cards[0].translationState,'STALE');assert.equal(cards[0].title,e.first.title);
  });
  await check('a draft translation stays unpublished and the selected full detail still contains the complete HTML and gallery',async()=>{
   await publish(growthId(1));sql.prepare("UPDATE product_translations SET status='DRAFT' WHERE product_id=? AND locale='ja'").run(growthId(1));const c=(await t.translatedCatalogCards('ja',[growthId(1)])).catalog.map(productCard)[0];assert.equal(c.translationState,'MISSING');const full=(await t.translatedCatalog('en',growthId(1))).catalog[0];assert.equal(full.content.richHtml,e.richHtml);assert.equal(full.media.length,4);
  });
  assert.equal(e.counts.providerCalls,0);assert.equal(e.counts.r2Writes,0);
 }finally{e.close()}
}
{
 const e=await catalogGrowthFixture({size:101}),{sql,load}=e;
 try{
  const keys=load('lib/product-sections.ts').productRichSectionKeys,richSections=Object.fromEntries(keys.map(k=>[k,'<p>'+('Long section content. '.repeat(2300)).slice(0,49000)+'</p>']));
  for(let i=1;i<=101;i++){const p=JSON.parse(sql.prepare('SELECT document FROM products WHERE id=?').get(growthId(i)).document);p.content.richSections=richSections;sql.prepare('UPDATE products SET document=? WHERE id=?').run(JSON.stringify(p),p.id);}
  await check('101 products with a main body and six long rich sections cross multiple bounded pages without a full-source result cap',async()=>{assert.equal(keys.length,6);const result=await load('lib/translations.ts').translatedCatalogCards('en');assert.equal(result.catalog.length,101);assert.equal(result.catalog.at(-1).id,growthId(101));assert.ok(e.counts.maxResultBytes<50000000);assert.ok(result.catalog.every(p=>!p.content.richHtml&&!p.content.richSections));});
  await check('the100000 raw classification-link guard remains cumulative across card pages',async()=>{sql.exec('BEGIN');const insert=sql.prepare("INSERT INTO catalog_tag_links(product_id,package_id,tag_id,created_at) VALUES(?,'',?,1)");for(let i=1;i<=100;i++)for(let tag=0;tag<1000;tag++)insert.run(growthId(i),'legacy-unresolved-'+tag);insert.run(growthId(101),'legacy-unresolved-0');sql.exec('COMMIT');await assert.rejects(()=>load('lib/translations.ts').translatedCatalogCards('en'),e=>e.status===413);await assert.rejects(()=>load('lib/translations.ts').translatedCatalog('en'),e=>e.status===413);});
 }finally{e.close()}
}
{
 const e=await catalogGrowthFixture({size:1}),{sql,load}=e;
 try{
  sql.prepare("DELETE FROM products WHERE id='seoul-airport'").run();const t=load('lib/translations.ts'),card=load('lib/catalog-public.ts').productCard;
  for(const locale of locales)await check(locale+' built-in fallback cards retain the full pipeline translation and ordering',async()=>{const full=(await t.translatedCatalog(locale,undefined,['seoul-airport'])).catalog.map(card),cards=(await t.translatedCatalogCards(locale,['seoul-airport'])).catalog.map(card);assert.deepEqual(cards,full);});
  await check('empty and unpublished selections do not reintroduce archived defaults or private products',async()=>{assert.deepEqual((await t.translatedCatalogCards('ja',[])).catalog,[]);assert.deepEqual((await t.translatedCatalogCards('ja',['seoul-city','missing'])).catalog,[]);});
 }finally{e.close()}
}
console.log('Verified '+passed+' card translation groups, all1530 reviewed products, six locales and long rich sections with actual SQLite/service code; no providers or production access.');
