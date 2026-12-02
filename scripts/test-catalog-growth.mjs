import {contentTestEnvironment} from './test-product-content-environment.mjs';
import {packageServiceInput,packageServiceProduct} from './test-package-service.mjs';

export const growthId=i=>'catalog-growth-'+String(i).padStart(6,'0');
export async function catalogGrowthFixture({size=153,drafts=0,sameTimestamp=false,days=0,reviewed='first',bodyVariant='shared',getUser=async()=>null}={}){
 const e=contentTestEnvironment({'@/app/chatgpt-auth':{getChatGPTUser:getUser}}),{sql,load}=e;
 const input=packageServiceInput();input.packages[0].options.push({...input.packages[0].options[0],id:'hidden-option',name:'Original disabled option',enabled:false});
 const model=load('lib/selling.ts').normalizeModel(input,'KRW'),{sellingModel,...base}=packageServiceProduct(load,model);
 const paragraph='<p>Synthetic itinerary content for isolated catalog growth validation. No source product or customer information.</p>',richHtml='<h2>Synthetic itinerary</h2>'+paragraph.repeat(145);
 const bodyFor=i=>bodyVariant==='unique'?richHtml.replace('Synthetic itinerary</h2>','Synthetic itinerary '+String(i).padStart(6,'0')+'</h2>'):richHtml;
 const content={country:'South Korea',city:'Seoul',pois:[],itinerary:[],instructions:'Synthetic instructions',bookingInfo:'Synthetic booking information',richHtml};
 const insert=sql.prepare('INSERT INTO products(id,document,revision,updated_at) VALUES(?,?,1,?)'),insertModel=sql.prepare('INSERT INTO selling_models(product_id,document,revision,updated_at) VALUES(?,?,1,?)');
 const media=sql.prepare("INSERT INTO product_media(id,product_id,object_key,kind,mime,name,alt,sort,deleted,created_at,placement) VALUES(?,?,?,'image','image/png',?,'Synthetic gallery',?,0,?,'GALLERY')");
 const from=new Date(Date.now()+21*86400000).toISOString().slice(0,10),dates=Array.from({length:days},(_,i)=>new Date(Date.parse(from)+i*86400000).toISOString().slice(0,10));
 const pool=sql.prepare("INSERT INTO pool_calendar(product_id,pool_id,date,capacity,blackout,note,revision) VALUES(?,'shared',?,100,0,'',1)"),option=sql.prepare("INSERT INTO option_calendar(product_id,option_id,slot_id,date,adult_price,child_price,infant_price,unit_price,quota,blackout,note,revision) VALUES(?,?,'morning',?,NULL,NULL,NULL,NULL,NULL,0,'',1)");
 sql.exec('BEGIN');
 for(let i=1;i<=size;i++){
  const id=growthId(i),product={...base,id,title:'Synthetic growth tour '+i,sourceLocale:'en',content:{...content,richHtml:bodyFor(i)},source:{externalId:'private-source-'+i}};
  insert.run(id,JSON.stringify(product),sameTimestamp?1:i);insertModel.run(id,JSON.stringify(model),sameTimestamp?1:i);
  for(let j=3;j>=0;j--)media.run(id+'-image-'+j,id,'catalog-growth/shared.png','Synthetic image '+j,j,i);
  for(const date of dates){pool.run(id,date);for(const p of model.packages)for(const o of p.options.filter(o=>o.enabled))option.run(id,o.id,date);}
 }
 for(let i=1;i<=drafts;i++){const id='catalog-draft-'+String(i).padStart(6,'0');insert.run(id,JSON.stringify({...base,id,title:'Private draft title '+i,content,status:'DRAFT'}),size+i);insertModel.run(id,JSON.stringify(model),size+i);}
 // Keep synthetic defaults out of profile counts, and preserve an archived override.
 for(const id of load('lib/catalog.ts').catalog.map(p=>p.id))insert.run(id,JSON.stringify({...base,id,title:'Archived synthetic default '+id,sourceLocale:'en',content,status:'ARCHIVED'}),size+drafts+100);
 sql.prepare("INSERT INTO commerce_state(id,revision) VALUES('global',1) ON CONFLICT(id) DO UPDATE SET revision=1").run();
 sql.exec('COMMIT');
 const commerce=load('lib/commerce.ts'),first=await commerce.findProduct(growthId(1),true),fields=load('lib/translation-fields.ts'),hash=await load('lib/booking-logic.ts').digest(fields.productTranslationSource(first));
 const translated=locale=>Object.fromEntries(Object.entries(fields.productTextFields(first)).map(([key,value])=>[key,value?locale+': '+value:'']));
 for(const locale of ['ko','zh-CN','ja','id','es'])sql.prepare("INSERT INTO product_translations(product_id,locale,source_hash,fields,status,revision,created_at,updated_at,updated_by,model) VALUES(?,?,?,?,'REVIEWED',1,1,1,'owned','MANUAL')").run(first.id,locale,hash,JSON.stringify(translated(locale)));
 if(reviewed==='all'){for(let i=2;i<=size;i++){const p=await commerce.findProduct(growthId(i),true),sourceHash=await load('lib/booking-logic.ts').digest(fields.productTranslationSource(p));for(const locale of ['ko','zh-CN','ja','id','es'])sql.prepare("INSERT INTO product_translations(product_id,locale,source_hash,fields,status,revision,created_at,updated_at,updated_by,model) VALUES(?,?,?,?,'REVIEWED',1,1,1,'owned','MANUAL')").run(p.id,locale,sourceHash,JSON.stringify(Object.fromEntries(Object.entries(fields.productTextFields(p)).map(([key,value])=>[key,value?locale+': '+value:'']))));}}
 return {...e,size,drafts,reviewed,model,first,content:first.content,richHtml:first.content.richHtml,bodyVariant,from,to:dates.at(-1)??from,dates,translated};
}
