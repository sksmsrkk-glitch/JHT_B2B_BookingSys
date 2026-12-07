import {currencies,minor,major} from './commerce-money';
import {cardTranslationFieldSql} from './catalog-card-translation';
export {currencies,minor,major} from './commerce-money';
import {fareUsageProjection,fareUsageRows} from './fare-stock';
import {currencyDigits as fxCurrencies} from './procurement-types';
import {registrationStatement} from './product-registration';
import {normalizeSourceLocale,sourceLocaleOf} from './product-language';
import type {PortalUser} from './partners';
import {preloadedModelGuard} from './supplier-package-source';
import {applyAgencyUnitPricing,type AgencyPriceContext} from './agency-pricing-core';
import {assertProductSale} from './agency-sales-core';
import {withAddons,type AddonBatchData} from './addon-source';
import {withTransfer} from './transfer-rule-source';
import {withServiceArea} from './service-area-quote';
import type {serviceAreaQuoteSource} from './service-area-quote';
import type {AreaQuoteActor} from './service-area-places';
import {assertTransferProductBindings} from './transfer-rule-bindings';
import {assertServiceAreaProductBindings} from './service-area-bindings';
import type {TransferRuleSet} from './transfer-rule-core';
import {enrichOrganization,enrichOrganizationRows,taxonomySource} from './catalog-organization-source';
import {catalogSort,productOrder,selectedClassification} from './catalog-organization-types';
import {authorizedBatch,authorizedRun,type AuthorizationGuard} from './authorization-transaction';
import {env} from 'cloudflare:workers';
import {catalog,type Product} from './catalog';
import {AppError,clean,selection} from './booking-logic';
import {publicModel,quoteSelling,normalizeModel} from './selling';
import {productTimezone,normalizeBookingRules,assertBookingWindow,bookingWindow} from './product-rules';
import {productContentImages,productContentHtmls} from './product-sections';
import {freezeProductImages} from './product-section-assets';
import {normalizeProductContent} from './product-content';
import {productPoiBindings} from './poi-library';
import {normalizeProductType} from './product-discovery';
import {applySourceProductTypes} from './source-product-type-admin';
import {normalizeBookingRequirements,effectiveBookingRequirements} from './booking-requirements';

const db=()=>{if(!env.DB)throw new AppError('데이터베이스 연결이 필요합니다.',503);return env.DB};
export const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(Date.now());
export function dateValue(v:unknown){const d=clean(v,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!Number.isFinite(Date.parse(d))||new Date(d).toISOString().slice(0,10)!==d)throw new AppError('올바른 날짜가 필요합니다.');return d;}
function integer(v:unknown,min:number,max:number,label:string){if(typeof v!=='number'||!Number.isSafeInteger(v)||v<min||v>max)throw new AppError(label+' 값을 확인해 주세요.');return v;}
export async function revision(){return Number((await db().prepare("SELECT revision FROM commerce_state WHERE id='global'").first<any>())?.revision??0);}
type ProductSelection={publishedOnly?:boolean;ids?:readonly string[]};
export type ProductCardReviews={locale:string;read:(rows:{product_id:string;source_hash:string;fields:string}[])=>void};
const cardReviewStatement=(eligible:string,args:any[],locale:string)=>db().prepare("SELECT t.product_id,t.source_hash,(SELECT COALESCE(json_group_object(key,value),'{}') FROM json_each(t.fields) WHERE "+cardTranslationFieldSql+") AS fields FROM product_translations t WHERE locale=? AND status='REVIEWED' AND product_id IN("+eligible+")").bind(locale,...args);
async function* productPages(admin=false,options?:ProductSelection,pageSize=200,organization?:{source:Awaited<ReturnType<typeof taxonomySource>>;budget:{links:number};cardReviews?:ProductCardReviews}):AsyncGenerator<Product[]>{
 const requested=options?.ids===undefined?null:new Set(options.ids),publishedOnly=!admin||options?.publishedOnly===true;
 const seen=new Set<string>(),demos=catalog.filter(p=>!requested||requested.has(p.id)).map(p=>({...p,currency:'KRW',status:'PUBLISHED',demo:true} as Product)),demoIds=JSON.stringify(demos.map(p=>p.id));
 const adopt=(records:any[],media:any[],models:any[],daily:any[])=>{
  const dailyPrices=new Set(daily.map(d=>d.product_id)),modelByProduct=new Map(models.map(m=>[m.product_id,m])),mediaByProduct=new Map<string,NonNullable<Product['media']>>();
  for(const m of media){const items=mediaByProduct.get(m.product_id)??[];items.push({id:m.id,url:'/api/media/'+m.id,kind:m.kind,name:m.name,alt:m.alt,sort:m.sort});mediaByProduct.set(m.product_id,items);}
  return records.map(r=>{const model=modelByProduct.get(r.id);return {...JSON.parse(r.document),revision:r.revision,hasDailyPrice:dailyPrices.has(r.id),...(model?{sellingModel:admin?JSON.parse(model.document):publicModel(JSON.parse(model.document))}:{}),media:mediaByProduct.get(r.id)??[]} as Product;}).filter(p=>p.status!=='DELETED'&&(!publishedOnly||p.status==='PUBLISHED'));
 };
 // Stable IDs keep ordinary edits from moving rows behind the cursor. Each page's
 // products, models, gallery and legacy prices share one atomic D1 batch.
 let after='';
 for(;;){
  const eligible='SELECT id FROM products WHERE id>?'+(publishedOnly?" AND (json_extract(document,'$.status')='PUBLISHED' OR id IN(SELECT value FROM json_each(?)))":'')+(requested?' AND id IN(SELECT value FROM json_each(?))':'')+' ORDER BY id LIMIT '+pageSize,args:any[]=[after,...(publishedOnly?[demoIds]:[]),...(requested?[JSON.stringify([...requested])]:[])];
  const [stored,media,models,daily,links,reviews]=await db().batch<any>([
   db().prepare('SELECT id,document,revision FROM products WHERE id IN('+eligible+') ORDER BY id').bind(...args),
   db().prepare("SELECT id,product_id,kind,name,alt,sort FROM product_media WHERE product_id IN("+eligible+") AND deleted=0 AND placement='GALLERY' ORDER BY sort,created_at").bind(...args),
   db().prepare('SELECT product_id,document FROM selling_models WHERE product_id IN('+eligible+')').bind(...args),
   db().prepare('SELECT product_id FROM product_calendar WHERE product_id IN('+eligible+') AND price IS NOT NULL GROUP BY product_id').bind(...args),
   ...(organization?[db().prepare("SELECT l.product_id,l.package_id,l.tag_id FROM catalog_tag_links l JOIN products p ON p.id=l.product_id WHERE l.product_id IN("+eligible+") AND json_extract(p.document,'$.status')='PUBLISHED' ORDER BY l.product_id,l.package_id,l.tag_id LIMIT 100001").bind(...args)]:[]),
   ...(organization?.cardReviews?[cardReviewStatement(eligible,args,organization.cardReviews.locale)]:[])
  ]);
  if(!stored.results.length)break;
  for(const r of stored.results)seen.add(r.id);
  const page=adopt(stored.results,media.results,models.results,daily.results);organization?.cardReviews?.read(reviews?.results??[]);yield organization?enrichOrganizationRows(page,organization.source.document,links.results,true,organization.budget):page;
  after=stored.results[stored.results.length-1].id;
  if(stored.results.length<pageSize)break;
 }
 const fallback=demos.filter(p=>!seen.has(p.id));
 if(fallback.length){const ids=JSON.stringify(fallback.map(p=>p.id)),[media,models,daily,links,reviews]=await db().batch<any>([
  db().prepare("SELECT id,product_id,kind,name,alt,sort FROM product_media WHERE product_id IN(SELECT value FROM json_each(?)) AND deleted=0 AND placement='GALLERY' ORDER BY sort,created_at").bind(ids),
  db().prepare('SELECT product_id,document FROM selling_models WHERE product_id IN(SELECT value FROM json_each(?))').bind(ids),
  db().prepare('SELECT product_id FROM product_calendar WHERE product_id IN(SELECT value FROM json_each(?)) AND price IS NOT NULL GROUP BY product_id').bind(ids),
  ...(organization?[db().prepare('SELECT product_id,package_id,tag_id FROM catalog_tag_links WHERE product_id IN(SELECT value FROM json_each(?)) ORDER BY product_id,package_id,tag_id LIMIT 100001').bind(ids)]:[]),
  ...(organization?.cardReviews?[cardReviewStatement('SELECT value FROM json_each(?)',[ids],organization.cardReviews.locale)]:[])
 ]);const page=adopt(fallback.map(p=>({id:p.id,document:JSON.stringify(p),revision:p.revision})),media.results,models.results,daily.results);organization?.cardReviews?.read(reviews?.results??[]);yield organization?enrichOrganizationRows(page,organization.source.document,links.results,true,organization.budget):page;}
}
export async function listProducts(admin=false,options?:ProductSelection):Promise<Product[]>{
 const products:Product[]=[];for await(const page of productPages(admin,options))products.push(...page);
 return (await enrichOrganization(products,admin)).sort(productOrder);
}
// Public cards consume and discard full source material one bounded page at a
// time. Source hashes still include disabled options and all rich-text sections.
export async function* productCardSourcePages(ids?:readonly string[],cardReviews?:ProductCardReviews):AsyncGenerator<Product[]>{
 const source=await taxonomySource(),budget={links:0};yield* productPages(true,{publishedOnly:true,ids},50,{source,budget,cardReviews});
}
export async function findProduct(id:string,admin=false):Promise<Product>{
 const stored=await db().prepare('SELECT document,revision FROM products WHERE id=?').bind(id).first<any>();
 const base=catalog.find(p=>p.id===id);
 const p:Product|undefined=stored?{...JSON.parse(stored.document),revision:stored.revision}:base?{...base,currency:'KRW',status:'PUBLISHED',demo:true}:undefined;
 if(!p||(!admin&&p.status!=='PUBLISHED'))throw new AppError('상품을 찾을 수 없습니다.',404);
 if(p.status==='DELETED')throw new AppError('PL_DELETED',409);
 const hasDailyPrice=!!await db().prepare('SELECT 1 FROM product_calendar WHERE product_id=? AND price IS NOT NULL LIMIT 1').bind(id).first();
 const [media,model]=await Promise.all([db().prepare("SELECT id,kind,name,alt,sort FROM product_media WHERE product_id=? AND deleted=0 AND placement='GALLERY' ORDER BY sort,created_at LIMIT 20").bind(id).all<any>(),db().prepare('SELECT document FROM selling_models WHERE product_id=?').bind(id).first<any>()]);
 return (await enrichOrganization([{...p,hasDailyPrice,...(model?{sellingModel:admin?JSON.parse(model.document):publicModel(JSON.parse(model.document))}:{}),media:media.results.map(m=>({id:m.id,url:'/api/media/'+m.id,kind:m.kind,name:m.name,alt:m.alt,sort:m.sort}))}],admin))[0];
}
export function dates(from:unknown,to:unknown,weekdays?:unknown){const a=dateValue(from),b=dateValue(to),days=(Date.parse(b)-Date.parse(a))/86400000;if(days<0||days>365)throw new AppError('일괄 적용 기간은 최대 366일입니다.');const w=Array.isArray(weekdays)?weekdays:[0,1,2,3,4,5,6];if(!w.length||w.some(x=>!Number.isInteger(x)||x<0||x>6))throw new AppError('적용할 요일을 선택해 주세요.');return Array.from({length:days+1},(_,i)=>new Date(Date.parse(a)+i*86400000).toISOString().slice(0,10)).filter(d=>w.includes(new Date(d).getUTCDay()));}
const usedSql="COALESCE((SELECT SUM(CAST(json_extract(b.snapshot,'$.quantity') AS INTEGER)) FROM bookings b WHERE b.product_id=c.product_id AND b.service_date=c.date AND b.status IN ('REQUESTED','CONFIRMED')),0)";
export async function calendar(productId:string,from:string,to:string){
 const p=await findProduct(productId,true),days=dates(from,to);
 const r=await db().prepare(`SELECT c.*,${usedSql} AS used FROM product_calendar c WHERE product_id=? AND date>=? AND date<=? ORDER BY date`).bind(productId,from,to).all<any>();
 const booked=await db().prepare("SELECT service_date,SUM(CAST(json_extract(snapshot,'$.quantity') AS INTEGER)) used FROM bookings WHERE product_id=? AND service_date>=? AND service_date<=? AND status IN ('REQUESTED','CONFIRMED') GROUP BY service_date").bind(productId,from,to).all<any>();
 return days.map(date=>{const row=r.results.find(x=>x.date===date);const legacyUsed=Number(booked.results.find(x=>x.service_date===date)?.used??0);return row?{...row,price:row.price===null?null:major(row.price,p.currency??'KRW'),remaining:Math.max(0,row.capacity-row.used),configured:true}:{product_id:productId,date,price:null,capacity:0,blackout:0,note:'',used:legacyUsed,remaining:0,revision:0,configured:false};});
}
export async function overview(productId?:string,from?:string,to?:string){const [products,promos,rates,audit,rev]=await Promise.all([listProducts(true),db().prepare('SELECT document FROM promotions ORDER BY updated_at DESC LIMIT 500').all<any>(),db().prepare('SELECT document FROM exchange_rates ORDER BY currency').all<any>(),db().prepare('SELECT actor,operation,summary,created_at FROM commerce_audit ORDER BY created_at DESC LIMIT 80').all(),revision()]);return {products,promotions:promos.results.map(x=>JSON.parse(x.document)),rates:rates.results.map(x=>JSON.parse(x.document)),audit:audit.results,revision:rev,currencies,fxCurrencies,calendar:productId&&from&&to?await calendar(productId,from,to):[]};}

// All edit statements and the revision compare-and-swap run in one D1 transaction.
export async function commit(expected:number,actor:string,op:string,summary:string,statements:D1PreparedStatement[],guard='',guardArgs:any[]=[],authorization?:AuthorizationGuard){
 await db().prepare("INSERT INTO commerce_state(id,revision) VALUES ('global',0) ON CONFLICT DO NOTHING").run();
 let result;try{result=await authorizedBatch(db(),[...statements,db().prepare(`INSERT INTO commerce_audit(id,actor,operation,summary,created_at) SELECT ?,?,?,?,? WHERE (SELECT revision FROM commerce_state WHERE id='global')=? ${guard}`).bind(crypto.randomUUID(),actor,op,summary,Date.now(),expected,...guardArgs),db().prepare(`UPDATE commerce_state SET revision=revision+1 WHERE id='global' AND revision=? ${guard}`).bind(expected,...guardArgs)],authorization)}catch(e){if(!(e instanceof AppError)&&String(e).includes('mutation_guard_valid'))throw new AppError('공급사 티켓 템플릿의 사용 상태·발행 단위·상품 옵션 연결을 확인해 주세요.',409);throw e}
 if(result.at(-1)?.meta.changes!==1)throw new AppError('다른 변경이나 예약이 먼저 반영되었습니다. 새로고침 후 다시 검토해 주세요.',409);
 return {revision:expected+1};
}
const cas="(SELECT COALESCE(MAX(revision),0) FROM commerce_state WHERE id='global')=?";
function strings(v:any,max=30){return Array.isArray(v)?v.filter(x=>typeof x==='string').slice(0,max).map(x=>clean(x,500)):[];}
function videoLink(v:unknown){const value=clean(v,500);if(!value)return '';let u:URL;try{u=new URL(value)}catch{throw new AppError('동영상 URL을 확인해 주세요.');}if(u.protocol!=='https:'||!['www.youtube.com','youtube.com','youtu.be','vimeo.com','www.vimeo.com'].includes(u.hostname))throw new AppError('YouTube 또는 Vimeo의 HTTPS 주소를 사용해 주세요.');return u.href;}
async function assertMigrationReady(id:string){if(await db().prepare("SELECT id FROM migration_assets WHERE product_id=? AND (status<>'READY' OR linked_revision=0) LIMIT 1").bind(id).first())throw new AppError('이전 파일의 복사·본문 연결 검증을 완료한 뒤 상품을 공개해 주세요.',409);}
function supplierPublicationStatements(productId:string,model:Product['sellingModel'],statements:D1PreparedStatement[]){if(!model)return statements;const supply=preloadedModelGuard(productId,model);if(supply.sql==='1=1')return statements;const marker=crypto.randomUUID();return [db().prepare('INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN '+supply.sql+' THEN 1 ELSE 0 END').bind(marker,...supply.args),...statements,db().prepare('DELETE FROM mutation_guards WHERE id=?').bind(marker)]}
export async function edit(input:any,actor:string,authorization?:AuthorizationGuard,creator?:PortalUser){
 if(input.op==='map-source-product-types')return applySourceProductTypes(input,actor,authorization);
 const expected=integer(input.revision,0,Number.MAX_SAFE_INTEGER,'변경 버전');if(expected!==await revision())throw new AppError('편집 중 다른 변경이 반영되었습니다. 새로고침해 주세요.',409);
 if(input.op==='product-status'){
  const p=await findProduct(clean(input.productId,80),true),status=input.status;if(!['DRAFT','PUBLISHED','ARCHIVED'].includes(status))throw new AppError('상품 상태를 확인해 주세요.');
  if(status==='PUBLISHED'){await assertMigrationReady(p.id);if(p.content?.richSections)await freezeProductImages(p.id,productContentHtmls(p.content));}
  const {media,sellingModel,hasDailyPrice,classification,...document}=p;document.status=status;document.revision=p.revision+1;
  const s=db().prepare(`INSERT INTO products(id,document,revision,updated_at) SELECT ?,?,?,? WHERE ${cas} ON CONFLICT(id) DO UPDATE SET document=excluded.document,revision=excluded.revision,updated_at=excluded.updated_at`).bind(p.id,JSON.stringify(document),document.revision,Date.now(),expected);
  return {...await commit(expected,actor,input.op,`${p.title} · ${status}`,status==='PUBLISHED'?supplierPublicationStatements(p.id,sellingModel,[s]):[s],'',[],authorization),product:document};
 }
 if(input.op==='save-product'){
  const v=input.product??{},id=clean(v.id,80)||'p-'+crypto.randomUUID();let old:Product|undefined;
  try{old=await findProduct(id,true)}catch(e){if(!(e instanceof AppError)||e.status!==404)throw e;}
  if(!/^[a-zA-Z0-9_-]{1,80}$/.test(id))throw new AppError('상품 ID는 영문·숫자·대시만 사용할 수 있습니다.');
  const currency=clean(v.currency,3),status=v.status;if(!(currency in currencies)||!['DRAFT','PUBLISHED','ARCHIVED'].includes(status)||!['PERSON','GROUP','VEHICLE'].includes(v.unit))throw new AppError('상품 상태·요금 기준·통화를 확인해 주세요.');
  const price=v.price===null?null:major(minor(v.price,currency),currency),title=clean(v.title,200),description=clean(v.description,10000),region=clean(v.region,80),policy=clean(v.policy,3000);
  if(!title||!region||!description||!policy)throw new AppError('상품명·지역·설명·예약 정책을 입력해 주세요.');
  if(old&&((old.currency??'KRW')!==currency||old.unit!==v.unit)){
   const count:any=await db().prepare("SELECT (SELECT COUNT(*) FROM product_calendar WHERE product_id=?)+(SELECT COUNT(*) FROM option_calendar WHERE product_id=?)+(SELECT COUNT(*) FROM product_addon_models WHERE product_id=? AND json_array_length(document,'$.addons')>0)+(SELECT COUNT(*) FROM fare_calendar WHERE product_id=?) n").bind(id,id,id,id).first();if(count.n)throw new AppError('운영일이 등록된 상품의 통화·요금 기준은 변경할 수 없습니다. 새 상품을 생성해 주세요.',409);
  }
  const product:Product={id,title,subtitle:clean(v.subtitle,200),region,category:clean(v.category,80),unit:v.unit,price,currency,status,description,policy,maxPeople:integer(v.maxPeople,1,100,'최대 승객'),maxLuggage:integer(v.maxLuggage,0,100,'최대 수하물'),duration:clean(v.duration,80),includes:strings(v.includes),excludes:strings(v.excludes),meetingPoint:clean(v.meetingPoint,500),videoUrl:videoLink(v.videoUrl),tag:clean(v.tag,40),tone:['navy','green','blue','sand'].includes(v.tone)?v.tone:'navy',revision:(old?.revision??0)+1,demo:!!v.demo};
  if(Object.hasOwn(v,'sourceLocale')||old?.sourceLocale!==undefined){try{product.sourceLocale=normalizeSourceLocale(Object.hasOwn(v,'sourceLocale')?v.sourceLocale:old?.sourceLocale)}catch{throw new AppError('PRODUCT_SOURCE_LOCALE')}if(old&&sourceLocaleOf(old)!==product.sourceLocale&&v.sourceLocaleReviewed!==true)throw new AppError('PRODUCT_SOURCE_REVIEW',409);}
  try{product.sortOrder=catalogSort(v.sortOrder??old?.sortOrder??0)}catch(e){throw new AppError((e as Error).message)}
  try{product.productType=normalizeProductType(Object.hasOwn(v,'productType')?v.productType:old?.productType)}catch{throw new AppError('상품 종류를 확인해 주세요.')}
  await assertTransferProductBindings(product.id,product.unit,old?.sellingModel);
  await assertServiceAreaProductBindings(product.id,product.unit,old?.sellingModel);
  product.timezone=productTimezone(v.timezone??old?.timezone);product.bookingRules=normalizeBookingRules(v.bookingRules??old?.bookingRules);product.content=normalizeProductContent(v.content??old?.content);
  if(v.bookingRequirements!==undefined||old?.bookingRequirements!==undefined)product.bookingRequirements=normalizeBookingRequirements(v.bookingRequirements??old?.bookingRequirements);
  if(old?.source)product.source=old.source;
  if(status==='PUBLISHED'){await assertMigrationReady(id);if(product.content.richSections)await freezeProductImages(id,productContentHtmls(product.content));}
  const poiStatements=await productPoiBindings(product.content,old?.content,id,v.libraryMedia,expected);
  if(JSON.stringify(product.content).length>(product.content.richSections?500000:130000))throw new AppError(product.content.richSections?'PRODUCT_SECTIONS_TOTAL':'상품 상세 콘텐츠는 총 130,000자 이내로 입력해 주세요.');
  const s=db().prepare(`INSERT INTO products(id,document,revision,updated_at) SELECT ?,?,?,? WHERE ${cas} ON CONFLICT(id) DO UPDATE SET document=excluded.document,revision=excluded.revision,updated_at=excluded.updated_at`).bind(id,JSON.stringify(product),product.revision,Date.now(),expected);
  const statements=[...poiStatements,s];let supplierModel=old?.sellingModel;
  if(!old&&creator)statements.push(registrationStatement(id,creator,Date.now(),cas,[expected]));
  if(!old&&v.sellingModel?.pools?.length&&v.sellingModel?.packages?.length){
   const model=normalizeModel(v.sellingModel,currency);
   supplierModel=model;
   statements.push(db().prepare(`INSERT INTO selling_models(product_id,document,revision,updated_at) SELECT ?,?,1,? WHERE ${cas}`).bind(id,JSON.stringify(model),Date.now(),expected));
  }
  const result=await commit(expected,actor,input.op,`${title} · ${status}`,status==='PUBLISHED'?supplierPublicationStatements(id,supplierModel,statements):statements,'',[],authorization);
  return {...result,product:Array.isArray(v.libraryMedia)&&v.libraryMedia.length?await findProduct(id,true):product};
 }
 if(input.op==='calendar-preview'||input.op==='calendar-apply'){
  const p=await findProduct(clean(input.productId,80),true),selected=dates(input.from,input.to,input.weekdays),patch=input.patch??{};
  if(p.sellingModel?.enabled)throw new AppError('패키지 판매 상품은 패키지·옵션 메뉴의 판매일·공유 재고를 사용해 주세요.');
  if(!selected.length)throw new AppError('선택 조건에 해당하는 날짜가 없습니다.');
  if(!['price','capacity','blackout','note'].some(k=>Object.hasOwn(patch,k)))throw new AppError('변경할 항목을 선택해 주세요.');
  if(Object.hasOwn(patch,'blackout')&&typeof patch.blackout!=='boolean')throw new AppError('Black-out 값을 확인해 주세요.');
  const rows=await calendar(p.id,selected[0],selected.at(-1)!);
  const plan=selected.map(date=>{const old=rows.find(x=>x.date===date)!;const capacity=Object.hasOwn(patch,'capacity')?integer(patch.capacity,0,100000,'재고 수량'):old.capacity;const price=Object.hasOwn(patch,'price')?(patch.price===null?null:minor(patch.price,p.currency??'KRW')):(old.price===null?null:minor(old.price,p.currency??'KRW'));return {date,capacity,price,blackout:Object.hasOwn(patch,'blackout')?Number(patch.blackout):old.blackout,note:Object.hasOwn(patch,'note')?clean(patch.note,300):old.note,used:old.used,oldCapacity:old.capacity,oldPrice:old.price,oldBlackout:old.blackout};});
  const invalid=plan.filter(x=>x.capacity<x.used);if(invalid.length)throw new AppError(`${invalid[0].date}: 재고 수량을 이미 접수된 ${invalid[0].used}개보다 작게 설정할 수 없습니다.`,409);
  if(input.op==='calendar-preview')return {preview:plan.map(x=>({...x,price:x.price===null?null:major(x.price,p.currency??'KRW')})),revision:expected,product:p};
  // A reservation can arrive between preview and apply. Guard the entire batch against that race.
  const json=JSON.stringify(plan),guard="AND NOT EXISTS(SELECT 1 FROM json_each(?) j WHERE CAST(json_extract(j.value,'$.capacity') AS INTEGER)<COALESCE((SELECT SUM(CAST(json_extract(b.snapshot,'$.quantity') AS INTEGER)) FROM bookings b WHERE b.product_id=? AND b.service_date=json_extract(j.value,'$.date') AND b.status IN ('REQUESTED','CONFIRMED')),0))";
  const s=db().prepare(`INSERT INTO product_calendar(product_id,date,price,capacity,blackout,note,revision) SELECT ?,json_extract(j.value,'$.date'),json_extract(j.value,'$.price'),json_extract(j.value,'$.capacity'),json_extract(j.value,'$.blackout'),json_extract(j.value,'$.note'),? FROM json_each(?) j WHERE ${cas} ${guard} ON CONFLICT(product_id,date) DO UPDATE SET price=excluded.price,capacity=excluded.capacity,blackout=excluded.blackout,note=excluded.note,revision=excluded.revision`).bind(p.id,expected+1,json,expected,json,p.id);
  return {...await commit(expected,actor,input.op,`${p.title} · ${selected[0]}~${selected.at(-1)} · ${selected.length}일`,[s],guard,[json,p.id],authorization),affected:selected.length};
 }
 if(input.op==='save-promotion'){
  const v=input.promotion??{},id=clean(v.id,80)||crypto.randomUUID(),name=clean(v.name,100),start=dateValue(v.start),end=dateValue(v.end),bookingStart=dateValue(v.bookingStart),bookingEnd=dateValue(v.bookingEnd);
  if(!name||start>end||bookingStart>bookingEnd||!['PERCENT','FIXED'].includes(v.type))throw new AppError('프로모션 명칭·기간·할인 유형을 확인해 주세요.');
  const ids=strings(v.productIds,500),products=await listProducts(true);if(ids.some(id=>!products.some(p=>p.id===id)))throw new AppError('프로모션 대상 상품을 확인해 주세요.');
  const currency=clean(v.currency,3)||'KRW',value=v.type==='PERCENT'?minor(v.value,'USD')/100:major(minor(v.value,currency),currency);if(value<=0||v.type==='PERCENT'&&value>100)throw new AppError('할인율은 0.01~100%, 정액 할인은 0보다 커야 합니다.');
  if(v.type==='FIXED'&&(!ids.length||ids.some(id=>(products.find(p=>p.id===id)?.currency??'KRW')!==currency)))throw new AppError('정액 할인은 동일 통화의 상품을 지정해 주세요.');
  const weekdays=Array.isArray(v.weekdays)?v.weekdays:[0,1,2,3,4,5,6];dates(start,start,weekdays);
  const promotion={id,name,start,end,bookingStart,bookingEnd,type:v.type,value,currency,productIds:ids,weekdays,enabled:!!v.enabled};
  const s=db().prepare(`INSERT INTO promotions(id,document,updated_at) SELECT ?,?,? WHERE ${cas} ON CONFLICT(id) DO UPDATE SET document=excluded.document,updated_at=excluded.updated_at`).bind(id,JSON.stringify(promotion),Date.now(),expected);
  return {...await commit(expected,actor,input.op,`${name} · ${v.type} · ${v.enabled?'사용':'중지'}`,[s],'',[],authorization),promotion};
 }
 if(input.op==='save-fx'){
  const v=input.rate??{},currency=clean(v.currency,3),from=dateValue(v.from),to=dateValue(v.to);
  if(currency!==v.currency||currency==='KRW'||!Object.hasOwn(fxCurrencies,currency)||from>to||typeof v.rate!=='number'||!Number.isFinite(v.rate)||v.rate<0.000001||v.rate>1000000)throw new AppError('환율·통화·유효기간을 확인해 주세요.');
  const rate={currency,from,to,rate:Math.round(v.rate*1000000)/1000000,source:clean(v.source,200),updatedAt:Date.now()};if(!rate.source)throw new AppError('환율 출처 또는 설정 근거를 입력해 주세요.');
  const s=db().prepare(`INSERT INTO exchange_rates(currency,document,updated_at) SELECT ?,?,? WHERE ${cas} ON CONFLICT(currency) DO UPDATE SET document=excluded.document,updated_at=excluded.updated_at`).bind(currency,JSON.stringify(rate),Date.now(),expected);
  return {...await commit(expected,actor,input.op,`1 ${currency} = ${rate.rate} KRW · ${from}~${to}`,[s],'',[],authorization),rate};
 }
 if(input.op==='media-update'){
  const id=clean(input.id,80),row:any=await db().prepare('SELECT id,product_id FROM product_media WHERE id=? AND deleted=0').bind(id).first();if(!row)throw new AppError('미디어를 찾을 수 없습니다.',404);
  if(input.remove&&productContentImages((await findProduct(row.product_id,true)).content).includes('/api/media/'+id))throw new AppError('본문에서 사용 중인 이미지입니다. 본문에서 제거하거나 교체한 뒤 숨겨 주세요.',409);
  const s=db().prepare(`UPDATE product_media SET alt=?,sort=?,deleted=? WHERE id=? AND ${cas}`).bind(clean(input.alt,200),integer(input.sort??0,-10000,10000,'표시 순서'),input.remove?1:0,id,expected);
  return commit(expected,actor,input.op,`${row.product_id} · ${input.remove?'미디어 숨김':'미디어 순서·설명'}`,[s],'',[],authorization);
 }
 throw new AppError('지원하지 않는 관리 작업입니다.');
}

function roundedRatio(n:bigint,d:bigint){return Number((n+d/BigInt(2))/d);}
export async function applyPricing(p:Product,date:string,grossMinor:number,rev:number,unitPrice?:number,lines?:any[],context?:BatchPricingContext,agency?:{context:AgencyPriceContext;quantity:number;packageId?:string;optionId?:string;slotId?:string}){
 const currency=p.currency??'KRW';
 let agencyPricing:any=null;if(agency){if(agency.context.revision!==rev)throw new AppError('Pricing changed. Refresh and review again.',409);const calculated=applyAgencyUnitPricing(agency.context,{productId:p.id,date,currency,packageId:agency.packageId,optionId:agency.optionId,slotId:agency.slotId},lines??[{type:p.unit==='PERSON'?'ADULT':'UNIT',label:p.unit==='PERSON'?'성인':'예약 수량',count:agency.quantity,unitPrice:unitPrice??0}]);grossMinor=calculated.grossMinor;agencyPricing=calculated.agencyPricing;if(lines||agencyPricing)lines=calculated.lines;if(unitPrice!==undefined)unitPrice=calculated.lines[0].unitPrice;}
 const promos=context?.promotions??(await db().prepare('SELECT document FROM promotions').all<any>()).results.map(x=>JSON.parse(x.document));
 const bookingDate=context?.bookingDate??today(),eligible=promos.filter(x=>x.enabled&&(!x.productIds.length||x.productIds.includes(p.id))&&date>=x.start&&date<=x.end&&bookingDate>=x.bookingStart&&bookingDate<=x.bookingEnd&&x.weekdays.includes(new Date(date).getUTCDay())&&(x.type==='PERCENT'||x.currency===currency));
 const discounts=eligible.map(promo=>({promo,amount:Math.min(grossMinor,promo.type==='PERCENT'?roundedRatio(BigInt(grossMinor)*BigInt(Math.round(promo.value*100)),BigInt(10000)):minor(promo.value,currency))})).sort((a,b)=>b.amount-a.amount||a.promo.id.localeCompare(b.promo.id));
 const best=discounts[0],discountMinor=best?.amount??0,netMinor=grossMinor-discountMinor;
 let fx:any={currency:'KRW',rate:1,source:'기준 통화',from:bookingDate,to:bookingDate};
 if(currency!=='KRW'){
  const r:any=context?context.rates.find(x=>x.currency===currency):await db().prepare('SELECT document FROM exchange_rates WHERE currency=?').bind(currency).first();if(!r)throw new AppError('해당 통화의 환율을 먼저 등록해 주세요.',409);fx=context?r:JSON.parse(r.document);
  if(bookingDate<fx.from||bookingDate>fx.to)throw new AppError('환율 유효기간이 만료되었거나 아직 시작되지 않았습니다.',409);
 }
 const total=roundedRatio(BigInt(netMinor)*BigInt(Math.round(fx.rate*1000000)),BigInt(10**currencies[currency])*BigInt(1000000));
 if(!Number.isSafeInteger(total)||total>10000000000)throw new AppError('예약 금액이 허용 범위를 초과합니다.');

 if(!context&&rev!==await revision())throw new AppError('판매 조건이 변경되었습니다. 다시 계산해 주세요.',409);
 return {currency:'KRW',total,pricing:{sourceCurrency:currency,unitPrice,gross:major(grossMinor,currency),discount:major(discountMinor,currency),net:major(netMinor,currency),promotion:best?{id:best.promo.id,name:best.promo.name,type:best.promo.type,value:best.promo.value}:null,fx,lines,...(agencyPricing?{agencyPricing}:{}),rule:agencyPricing?'일자 요금 → 업체·그룹·공개 단가 → 단일 최대 할인 → KRW 환산·원 단위 반올림':'일자 요금 우선 → 단일 최대 할인 → KRW 환산·원 단위 반올림'}};
}
export async function pricedSelection(input:any,excludeBookingId='',context?:BatchPricingContext,agency?:AgencyPriceContext,areaActor?:AreaQuoteActor){
 assertProductSale(agency,clean(input.productId,80));
 if(context&&excludeBookingId)throw new AppError('신규 주문 견적 문맥을 확인해 주세요.',500);const rev=context?.revision??await revision(),p=context?context.products.get(clean(input.productId,80)):await findProduct(clean(input.productId,80));if(!p)throw new AppError('상품을 찾을 수 없습니다.',404);
 if(p.sellingModel?.enabled)return withTransfer(await withServiceArea(await withAddons(await quoteSelling(input,p,rev,excludeBookingId,context,agency),input,p,context,agency,excludeBookingId),input,context,areaActor),input,context);
 const base=selection(input,Date.now(),[{...p,price:p.price??0}]),date=base.serviceDate,window=assertBookingWindow(p,date),row:any=context?context.legacyRows.find(c=>c.product_id===p.id&&c.date===date):await db().prepare(`SELECT c.*,${usedSql.replace("b.status IN ('REQUESTED','CONFIRMED')","b.status IN ('REQUESTED','CONFIRMED') AND b.id<>?")} AS used FROM product_calendar c WHERE product_id=? AND date=?`).bind(excludeBookingId,p.id,date).first();
 if(!row){if(p.price===null)throw new AppError('이 상품은 담당자 견적 확인이 필요합니다.');throw new AppError('이 날짜는 판매 일정과 재고가 등록되지 않았습니다.',409);}
 const currency=p.currency??'KRW',effectivePrice=row.price===null?p.price:major(row.price,currency);if(effectivePrice===null)throw new AppError('이 상품은 담당자 견적 확인이 필요합니다.');
 if(row.blackout)throw new AppError('Black-out으로 판매가 중지된 날짜입니다.',409);
 if(row.capacity-row.used<base.quantity)throw new AppError('선택한 날짜의 잔여 재고가 부족합니다.',409);
 const unitMinor=minor(effectivePrice,currency),grossMinor=unitMinor*base.quantity,priced=await applyPricing(p,date,grossMinor,rev,major(unitMinor,currency),undefined,context,agency?{context:agency,quantity:base.quantity}:undefined);
 return withTransfer(await withServiceArea(await withAddons({...base,product:structuredClone(p),classification:selectedClassification(p),...priced,timezone:window.timezone,bookingCutoffAt:window.cutoffAt,bookingRules:window.bookingRules,bookingRequirements:effectiveBookingRequirements(p),commerceRevision:rev,calendarRevision:row.revision,availability:{remaining:row.capacity-row.used,unit:p.unit}},input,p,context,agency,excludeBookingId),input,context,areaActor),input,context);
}

export async function availability(productId:string,from:string,to:string){const p=await findProduct(productId);return {productId:p.id,currency:p.currency??'KRW',unit:p.unit,timezone:productTimezone(p.timezone),days:(await calendar(p.id,from,to)).map(x=>{let window;try{window=bookingWindow(p,x.date)}catch{}const price=x.price??p.price;return {date:x.date,price,remaining:x.remaining,blackout:!!x.blackout,configured:x.configured,bookingCutoffAt:window?.cutoffAt??null,available:price!==null&&x.configured&&!x.blackout&&x.remaining>0&&!!window?.open}})};}

export type BatchPricingContext={revision:number;products:Map<string,Product>;promotions:any[];rates:any[];legacyRows:any[];optionRows:any[];poolRows:any[];used:any[];fareRows?:any[];fareBookings?:any[];bookingDate:string;addonData?:AddonBatchData;transferData?:Promise<{revision:number;document:TransferRuleSet}>;serviceAreaData?:ReturnType<typeof serviceAreaQuoteSource>};
// Private server-side context for one new-order quotation. Every row is limited
// to the requested product/date keys; the quote INSERT repeats this revision.
export async function orderPricingContext(inputs:any[]):Promise<BatchPricingContext>{
 const wants=inputs.map(i=>({productId:clean(i.productId,80),date:clean(i.serviceDate,10)})),ids=JSON.stringify([...new Set(wants.map(i=>i.productId))]),dates=JSON.stringify(wants),inIds=" IN (SELECT value FROM json_each(?))",wanted=(alias:string)=>" JOIN(SELECT DISTINCT json_extract(value,'$.productId') AS pid,json_extract(value,'$.date') AS date FROM json_each(?)) w ON w.pid="+alias+".product_id AND w.date="+alias+".date";
 const r=await db().batch<any>([
  db().prepare("SELECT COALESCE((SELECT revision FROM commerce_state WHERE id='global'),0) AS revision"),
  db().prepare('SELECT id,document,revision FROM products WHERE id'+inIds).bind(ids),
  db().prepare('SELECT product_id,document FROM selling_models WHERE product_id'+inIds).bind(ids),
  db().prepare("SELECT id,product_id,kind,name,alt,sort FROM product_media WHERE deleted=0 AND placement='GALLERY' AND product_id"+inIds+' ORDER BY product_id,sort,created_at').bind(ids),
  db().prepare('SELECT DISTINCT product_id FROM product_calendar WHERE price IS NOT NULL AND product_id'+inIds).bind(ids),
  db().prepare('SELECT document FROM promotions'),db().prepare('SELECT document FROM exchange_rates'),
  db().prepare('SELECT c.*,'+usedSql+' AS used FROM product_calendar c '+wanted('c')).bind(dates),
  db().prepare('SELECT c.* FROM option_calendar c '+wanted('c')).bind(dates),
  db().prepare('SELECT c.* FROM pool_calendar c '+wanted('c')).bind(dates),
  db().prepare("SELECT a.* FROM all_stock_allocations a JOIN bookings b ON b.id=a.booking_id "+wanted('a')+" WHERE b.status IN ('REQUESTED','CONFIRMED')").bind(dates),
  ...(inputs.some(i=>Array.isArray(i.addOns)&&i.addOns.length)?[db().prepare('SELECT product_id,document,revision FROM product_addon_models WHERE product_id'+inIds).bind(ids),db().prepare('SELECT c.* FROM addon_calendar c '+wanted('c')).bind(dates),db().prepare('SELECT c.* FROM addon_pool_calendar c '+wanted('c')).bind(dates)]:[])
 ]);
 const products=new Map<string,Product>();for(const id of new Set(wants.map(i=>i.productId))){const stored=r[1].results.find(p=>p.id===id),base=catalog.find(p=>p.id===id),p:Product|undefined=stored?{...JSON.parse(stored.document),revision:stored.revision}:base?{...base,currency:'KRW',status:'PUBLISHED',demo:true}:undefined;if(!p||p.status!=='PUBLISHED')continue;const m=r[2].results.find(x=>x.product_id===id);products.set(id,{...p,hasDailyPrice:r[4].results.some(x=>x.product_id===id),...(m?{sellingModel:publicModel(JSON.parse(m.document))}:{}),media:r[3].results.filter(x=>x.product_id===id).slice(0,20).map(x=>({id:x.id,url:'/api/media/'+x.id,kind:x.kind,name:x.name,alt:x.alt,sort:x.sort}))});}
 const hasFares=[...products.values()].some(p=>p.sellingModel?.packages.some(k=>k.options.some(o=>o.fareCategories))),fareData=hasFares?await db().batch<any>([db().prepare('SELECT c.* FROM fare_calendar c '+wanted('c')).bind(dates),db().prepare(fareUsageProjection+" JOIN(SELECT DISTINCT json_extract(value,'$.productId') AS pid,json_extract(value,'$.date') AS day FROM json_each(?)) w ON w.pid=b.product_id AND w.day=b.service_date WHERE b.status IN ('REQUESTED','CONFIRMED')").bind(dates)]):undefined;
 return {...(fareData?{fareRows:fareData[0].results,fareBookings:fareUsageRows(fareData[1].results)}:{}),revision:r[0].results[0].revision,products:new Map((await enrichOrganization([...products.values()])).map(p=>[p.id,p])),promotions:r[5].results.map(x=>JSON.parse(x.document)),rates:r[6].results.map(x=>JSON.parse(x.document)),legacyRows:r[7].results,optionRows:r[8].results,poolRows:r[9].results,used:r[10].results,...(r[11]?{addonData:{models:r[11].results,calendar:r[12].results,pools:r[13].results}}:{}),bookingDate:today()};
}
