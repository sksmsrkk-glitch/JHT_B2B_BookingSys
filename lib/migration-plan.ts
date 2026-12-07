import {sourceContentArchive,sourceContentImages} from './source-content-archive';
import {inlineSourcePng} from './inline-source-image';
import {attachMigrationFares,migrationFareDays,fareCalendarRelationIssues,optionUsesFareRows,type FareMigrationDay} from './migration-fares';
import {fareCsvEntities} from './fare-csv-fields';
import {fareMetadataPlan} from './migration-fare-format';
import {packagePickupCsvFields} from './package-pickup-csv';
import {packageServiceCsvFields} from './package-service-csv';
import {packageServiceMetadataPlan,packagePickupMetadataPlan} from './migration-plan-format';
import {migrationAddons} from './migration-addons';
import {normalizeSourceLocale,sourceLocaleOf,sourceItineraryTitle} from './product-language';
import {extendedLanguagePlan} from './migration-plan-format';
import type {CalendarAppend} from './migration-calendar';
import {migrationTransfers,type TransferImportPlan,type TransferImportSource} from './migration-transfers';
import {migrationServiceAreas,type ServiceAreaImportPlan,type ServiceAreaImportSource} from './migration-service-areas';
import {normalizePackageOperations} from './package-operations';
import {organizationImport} from './migration-organization';
import {emptyTaxonomy,type CatalogTaxonomy} from './catalog-organization-types';
import {normalizeBookingRequirements} from './booking-requirements';
import {productTimezone,normalizeBookingRules} from './product-rules';
import {normalizeProductContent} from './product-content';
import {normalizeProductType} from './product-discovery';
import {AppError,digest} from './booking-logic';
import type {Product} from './catalog';
import {currencies,dateValue,minor} from './commerce';
import {mappedCsv,type MigrationFile,type MigrationEntity} from './migration-csv';
import {normalizeModel} from './selling';
import {richPlainText,sanitizeProductHtml} from './rich-text';
import {productContentImages,productContentHtmls,productRichSectionKeys} from './product-sections';
import {productTextFields,productTranslationSource,validateTranslation,translationLocales} from './translation-fields';

export type MigrationIssue={file:string;record:number;message:string};
export type ImportProduct=Product&{source:Record<string,string>};
export type MigrationPlan={registrations?:{productId:string;sourceOperator:string}[];products:ImportProduct[];models:{productId:string;document:any}[];addonModels?:{productId:string;document:any}[];addonDays?:any[];addonPoolDays?:any[];productDays:any[];poolDays:any[];optionDays:any[];fareDays?:FareMigrationDay[];assets:any[];translations:any[];references:any[];errors:MigrationIssue[];warnings:MigrationIssue[];counts:Record<string,number>;sourceRows:number;organization?:{baseHash:string;newGroups:any[];newTags:any[]};tagLinks?:any[];transfer?:TransferImportPlan;calendarAppend?:CalendarAppend;serviceAreas?:ServiceAreaImportPlan;version:1|2|3|4|5|6|7|8|9|10|11|12|13};
const text=(v:string,max:number,label:string,required=false)=>{v=v?.trim()??'';if((required&&!v)||v.length>max)throw Error(`${label}: ${required?'필수 값 및 ':''}최대 ${max}자를 확인해 주세요.`);return v;};
const num=(v:string,fallback:number,min:number,max:number,label:string)=>{const n=v===''?fallback:Number(v);if(!Number.isSafeInteger(n)||n<min||n>max)throw Error(label+': 정수 범위를 확인해 주세요.');return n;};
const bool=(v:string,fallback=true)=>{if(v==='')return fallback;if(['true','1','yes','Y'].includes(v))return true;if(['false','0','no','N'].includes(v))return false;throw Error('불리언 값은 true/false 또는 1/0이어야 합니다.');};
const amount=(v:string,currency:string,required=false)=>{if(v===''){if(required)throw Error('요금을 명시해 주세요. 0원은 0을 입력합니다.');return null;}const n=Number(v);minor(n,currency);return n;};
const list=(v:string)=>{if(!v.trim())return [];if(v.trim().startsWith('[')){const a=JSON.parse(v);if(!Array.isArray(a)||a.some(x=>typeof x!=='string'))throw Error('목록은 문자열 JSON 배열이어야 합니다.');return a;}return v.split('|').map(x=>x.trim()).filter(Boolean);};
export async function migrationId(kind:string,external:string){return 'bm-'+(await digest({source:'BOOKINGMETA',kind,external})).slice(0,32);}
export async function buildMigrationPlan(files:MigrationFile[],existing:CatalogTaxonomy=emptyTaxonomy(),transfers?:TransferImportSource,serviceAreas?:ServiceAreaImportSource):Promise<MigrationPlan>{
 const plan:MigrationPlan={version:2,products:[],models:[],productDays:[],poolDays:[],optionDays:[],assets:[],translations:[],references:[],errors:[],warnings:[],counts:{},sourceRows:0};
 const rows:{file:string;record:number;entity:MigrationEntity;v:Record<string,string>}[]=[];
 if(!Array.isArray(files)||!files.length||files.length>40)throw new AppError('CSV 파일 1~40개를 선택해 주세요.');
 if(files.some(f=>!f||typeof f!=='object'||typeof f.name!=='string'||!f.name.trim()||f.name.length>200||typeof f.text!=='string'))throw new AppError('CSV 파일 이름·유형·텍스트를 확인해 주세요.');
 const issue=(r:{file:string;record:number},message:string,warning=false)=>{const a=warning?plan.warnings:plan.errors;if(a.length<200)a.push({file:r.file,record:r.record,message});};
 for(const f of files){try{const parsed=mappedCsv(f);plan.sourceRows+=parsed.rows.length;if(parsed.unmapped.length)issue({file:f.name,record:1},'실행에 매핑되지 않은 열을 원본에 보존합니다: '+parsed.unmapped.join(', '),true);for(const r of parsed.rows)rows.push({file:f.name,record:r.record,entity:f.entity,v:r.values});}catch(e:any){issue({file:f.name,record:1},e.message);}}
 if(plan.sourceRows>10000)throw new AppError('한 배치는 최대 10,000행입니다. 상품과 연결 항목을 함께 나누어 주세요.');
 if(rows.filter(r=>r.entity==='products').length>200)throw new AppError('한 배치는 최대 200개 상품입니다.');
 const seen=new Set<string>();
 const unique=(kind:string,key:string)=>{if(seen.has(kind+':'+key))throw Error('중복 원본 ID 또는 일자/시간대입니다: '+key);seen.add(kind+':'+key);};
 const ref=async(kind:string,key:string)=>{unique(kind,key);const id=await migrationId(kind,key);plan.references.push({entity:kind,externalKey:key,targetId:id});return id;};
 for(const r of rows.filter(r=>r.entity==='products'))try{
  const v=r.v,external=text(v.externalId,200,'원본 상품 ID',true),id=await ref('product',external),currency=text(v.currency,3,'통화',true);
  if(!(currency in currencies)||!['PERSON','GROUP','VEHICLE'].includes(v.unit))throw Error('지원하는 통화와 PERSON/GROUP/VEHICLE 요금 기준을 확인해 주세요.');
  const includes=list(v.includes),excludes=list(v.excludes);if([...includes,...excludes].some(x=>x.length>500)||includes.length>30||excludes.length>30)throw Error('포함/불포함 목록은 각각 최대 30개, 항목당 500자입니다.');
  const rawDescription=text(v.description,100000,'설명',true),descriptionHtml=/<[a-z][^>]*>/i.test(rawDescription);
  const p:ImportProduct={id,sortOrder:num(v.sortOrder??'',0,-1000000,1000000,'상품 표시 순서'),title:text(v.title,200,'상품명',true),subtitle:text(v.subtitle,200,'부제'),region:text(v.region,80,'지역',true),category:text(v.category,80,'분류'),unit:v.unit as Product['unit'],currency,price:amount(v.price,currency),maxPeople:num(v.maxPeople,100,1,100,'최대 인원'),maxLuggage:num(v.maxLuggage,0,0,100,'수하물'),duration:text(v.duration,80,'소요시간'),description:descriptionHtml?(richPlainText(sanitizeProductHtml(rawDescription)).slice(0,10000)||text(v.title,200,'상품명',true)):text(rawDescription,10000,'설명',true),policy:text(v.policy,3000,'취소/예약 정책',true),includes,excludes,meetingPoint:text(v.meetingPoint,500,'픽업'),videoUrl:text(v.videoUrl,500,'동영상 URL'),revision:1,status:'DRAFT',tone:'navy',tag:'',demo:false,source:{system:'BOOKINGMETA',externalId:external,country:v.country,city:v.city,poi:v.poi,itinerary:v.itinerary,instructions:v.instructions,bookingInfo:v.bookingInfo,timezone:v.timezone}};
  if(v.sourceContentJson?.trim())p.source.sourceContentJson=JSON.stringify(sourceContentArchive(v.sourceContentJson));
  if(v.sourceLocale?.trim()){p.sourceLocale=normalizeSourceLocale(v.sourceLocale.trim());p.source.sourceLocale=p.sourceLocale;}
  p.timezone=productTimezone(v.timezone);p.bookingRules=normalizeBookingRules(v.bookingRulesJson?JSON.parse(v.bookingRulesJson):undefined);
  p.productType=normalizeProductType(v.productType);p.source.productType=v.productType??'';
  const sourceOperator=text(v.sourceOperator,160,'원본 Operator');
  const extras=v.contentJson?JSON.parse(v.contentJson):{};for(const k of ['country','city','instructions','bookingInfo']){if(v[k]&&extras[k]&&extras[k]!==v[k])throw Error('상세 JSON과 개별 열의 값이 다릅니다: '+k);if(v[k])extras[k]=v[k]}
  for(const key of productRichSectionKeys){const column=key+'Html';if(v[column]){if(extras.richSections&&Object.hasOwn(extras.richSections,key)&&extras.richSections[key]!==v[column])throw Error('상세 JSON과 개별 열의 값이 다릅니다: '+column);extras.richSections={...extras.richSections,[key]:v[column]}}}
  if(v.poi){if(extras.pois)throw Error('poi와 contentJson.pois 중 하나만 입력해 주세요.');extras.pois=v.poi.trim().startsWith('[')?JSON.parse(v.poi):list(v.poi).map(name=>({name}))}
  if(v.itinerary&&/<[a-z][^>]*>/i.test(v.itinerary)){if(extras.richHtml)throw Error('itinerary HTML과 contentJson.richHtml 중 하나만 입력해 주세요.');extras.richHtml=v.itinerary}else if(v.itinerary){if(extras.itinerary)throw Error('itinerary와 contentJson.itinerary 중 하나만 입력해 주세요.');extras.itinerary=v.itinerary.trim().startsWith('[')?JSON.parse(v.itinerary):[{title:sourceItineraryTitle(sourceLocaleOf(p)),description:v.itinerary}]}
  if(descriptionHtml){if(extras.richHtml!==rawDescription)extras.richHtml=rawDescription+(extras.richHtml??'');issue(r,'설명 HTML은 본문으로 보존하고 요약 설명은 텍스트 앞부분으로 구성합니다. 공개 전 전체 본문과 대조해 주세요.',true)}
  if(v.bookingRequirementsJson)p.bookingRequirements=normalizeBookingRequirements(JSON.parse(v.bookingRequirementsJson));
  p.content=normalizeProductContent(extras);
  if(p.content.pois.some(p=>p.library))throw new AppError('CSV POIs must use portable place fields; link reviewed local library IDs after import.');
  const retainedImages=new Set(productContentImages(p.content));if(productContentImages(extras).some(url=>!retainedImages.has(url)))throw Error('본문 이미지 주소가 제거되었습니다. 원본 이미지를 확인하고 지원하는 HTTPS 절대 주소로 보정해 주세요. 이미지 누락 상태로 이전하지 않습니다.');
  for(const url of new Set([...productContentImages(p.content),...sourceContentImages(p.source)])){if(url.startsWith('/'))throw Error('이전 본문 이미지는 원본 HTTPS 주소가 필요합니다.');const assetId=await migrationId('body-image',external+'/'+url);plan.assets.push({id:assetId,productId:p.id,sourceUrl:url,kind:'image',name:'본문 이미지',alt:'',sort:0,placement:'RICH_TEXT'});plan.references.push({entity:'body-asset',externalKey:external+'/'+url,targetId:assetId})}
  if(productContentHtmls(p.content).some(Boolean))issue(r,'본문 HTML을 허용 요소로 정리하여 보존합니다. 본문 이미지 URL은 이전 대기 목록에 남으며 이미지 파일의 로컬 저장·연결은 별도 검증이 필요합니다.',true);
  if(p.videoUrl){const u=new URL(p.videoUrl);if(u.protocol!=='https:'||!['youtube.com','www.youtube.com','youtu.be','vimeo.com','www.vimeo.com'].includes(u.hostname))throw Error('상품 동영상 링크는 YouTube/Vimeo HTTPS 주소여야 합니다. 기타 영상은 media CSV에 보존해 주세요.');}
  if(/<\/?[a-z][^>]*>/i.test(p.description+p.policy))issue(r,'HTML을 텍스트로 표시합니다. 원본 HTML은 CSV 원본에 보존하며 공개 전 편집 검토가 필요합니다.',true);
  if(Object.entries(p.source).some(([k,v])=>!['system','externalId'].includes(k)&&v))issue(r,'추가 콘텐츠·지역·시간대는 원본 보존과 상세/운영 필드로 이전합니다. bookingInfo의 자연어 규칙은 자동 실행되지 않으므로 공개 전 대조해 주세요.',true);
  plan.products.push(p);
  (plan.registrations??=[]).push({productId:id,sourceOperator});
 }catch(e:any){issue(r,e.message);}
 const undeclared=plan.products.filter(p=>p.sourceLocale===undefined).length;if(undeclared)issue({file:'products',record:0},'원문 언어 미지정 '+undeclared+'개: 기존 ko 규칙을 적용합니다. 실제 영어 등 원문은 sourceLocale 열로 명시한 뒤 이전해 주세요.',true);plan.counts.undeclaredSourceLocales=undeclared;
 const byExternal=new Map(plan.products.map(p=>[p.source.externalId,p]));
 const product=(v:Record<string,string>)=>{const p=byExternal.get(v.productExternalId);if(!p)throw Error('같은 배치의 products CSV에 없는 원본 상품입니다: '+v.productExternalId);return p;};
 const models=new Map<string,any>(),model=(p:Product)=>{if(!models.has(p.id))models.set(p.id,{enabled:true,pools:[],packages:[]});return models.get(p.id);};
 const keys=new Map<string,string>();
 const childRef=async(kind:string,v:Record<string,string>)=>{const key=v.productExternalId+'/'+text(v.externalId,200,'원본 ID',true),id=await ref(kind,key);keys.set(kind+':'+key,id);return id;};
 const child=(kind:string,pid:string,eid:string)=>{const id=keys.get(kind+':'+pid+'/'+eid);if(!id)throw Error(`연결할 ${kind} 원본 ID가 없습니다: ${eid}`);return id;};
 for(const entity of ['pools','slots','packages','options'] as const)for(const r of rows.filter(r=>r.entity===entity))try{
  const v=r.v,p=product(v),m=model(p),currency=p.currency!;
  if(entity==='pools'){m.pools.push({id:await childRef('pool',v),name:text(v.name,100,'재고 그룹명',true),scope:v.scope,unit:v.unit,unitLabel:text(v.unitLabel,20,'재고 단위'),countInfants:bool(v.countInfants),slots:[]});}
  if(entity==='slots'){const pool=m.pools.find((x:any)=>x.id===child('pool',v.productExternalId,v.poolExternalId));if(!pool)throw Error('재고 그룹을 먼저 확인해 주세요.');pool.slots.push({id:await childRef('slot',v),name:text(v.name,100,'시간대명',true),start:v.start,end:v.end,enabled:bool(v.enabled)});}
  if(entity==='packages'){const operations=v.operationsJson?normalizePackageOperations(JSON.parse(v.operationsJson)):undefined;if(operations?.voucherSource==='PER_ORDER')issue(r,'주문별 원본 설정은 초안에 보존합니다. supplierResourceId는 JHT 내부 ID이며 공개 전에 공급사 상품·옵션 연결을 확인해야 합니다.',true);if(operations?.voucherSource==='PRELOADED')issue(r,'공급사 사전 매입 설정은 초안에 보존합니다. supplierTemplateId는 JHT 내부 템플릿 ID이며 원본 ID를 자동 변환하지 않습니다. 공개 전에 현재 공급사 상품·옵션 연결과 티켓 단위를 확인해 주세요.',true);m.packages.push({id:await childRef('package',v),name:text(v.name,200,'패키지명',true),description:text(v.description,1000,'패키지 설명'),enabled:bool(v.enabled),...packageServiceCsvFields(v),...packagePickupCsvFields(v),...(operations?{operations}:{}),options:[]});}
  if(entity==='options'){
   const pkg=m.packages.find((x:any)=>x.id===child('package',v.productExternalId,v.packageExternalId));if(!pkg)throw Error('패키지를 먼저 확인해 주세요.');
   if(!['PAX','UNIT'].includes(v.pricingMode))throw Error('PAX 또는 UNIT 요금 기준을 확인해 주세요.');
   const hasFares=optionUsesFareRows(rows,v.productExternalId,v.externalId);if(hasFares&&(v.pricingMode!=='PAX'||['adultPrice','childPrice','infantPrice','unitPrice'].some(k=>v[k].trim()!=='')))throw Error('Fare CSV options require PAX and blank legacy adult/child/infant/unit price columns.');
   const rates={adultPrice:amount(v.adultPrice,currency,v.pricingMode==='PAX'&&!hasFares)??0,childPrice:amount(v.childPrice,currency),infantPrice:amount(v.infantPrice,currency),unitPrice:amount(v.unitPrice,currency,v.pricingMode==='UNIT'&&v.priceConfigured!=='false')??0};
   pkg.options.push({id:await childRef('option',v),name:text(v.name,100,'옵션명',true),description:text(v.description,1000,'옵션 설명'),enabled:bool(v.enabled),poolId:child('pool',v.productExternalId,v.poolExternalId),slotIds:list(v.slotExternalIds).map(s=>child('slot',v.productExternalId,s)),pricingMode:v.pricingMode,...rates,...(v.priceConfigured==='false'?{priceConfigured:false}:{}),childAllowed:rates.childPrice!==null,infantAllowed:rates.infantPrice!==null,unitsPerBooking:num(v.unitsPerBooking,1,1,100,'단위별 재고'),minAdults:num(v.minAdults,1,0,100,'최소 성인'),minPax:num(v.minPax,1,1,100,'최소 인원'),maxPax:num(v.maxPax,100,1,100,'최대 인원'),childMinAge:num(v.childMinAge,3,1,17,'아동 최소 나이'),childMaxAge:num(v.childMaxAge,12,1,17,'아동 최대 나이'),language:text(v.language,100,'서비스 언어'),pickup:text(v.pickup,500,'픽업'),...(v.bookingRulesJson?{bookingRules:normalizeBookingRules(JSON.parse(v.bookingRulesJson))}:{}),...(v.bookingRequirementsJson?{bookingRequirements:normalizeBookingRequirements(JSON.parse(v.bookingRequirementsJson))}:{})});
  }
 }catch(e:any){issue(r,e.message);}
 await attachMigrationFares(rows,plan.products,models,child,ref,issue);
 for(const p of plan.products)if(models.has(p.id))try{const document=normalizeModel(models.get(p.id),p.currency!);p.sellingModel=document;plan.models.push({productId:p.id,document});}catch(e:any){issue({file:p.source.externalId,record:0},'패키지/공유 재고 구조: '+e.message);}
 Object.assign(plan,await migrationAddons(rows,plan.products,child,ref,issue));
 const transfer=await migrationTransfers(rows,plan.products,child,migrationId,issue,transfers);if(transfer){plan.version=3;plan.transfer=transfer.plan;plan.references.push(...transfer.references);}plan.counts.transferRules=plan.transfer?.newRules.length??0;plan.counts.transferBindings=plan.transfer?.bindings.length??0;plan.counts.transferReusedRules=plan.transfer?.review.rules.filter(r=>r.reused).length??0;
 const regional=await migrationServiceAreas(rows,plan.products,child,migrationId,issue,serviceAreas);if(regional){plan.version=5;plan.serviceAreas=regional.plan;plan.references.push(...regional.references);}plan.counts.serviceAreaEntries=plan.serviceAreas?.entries.filter(e=>!e.reused).length??0;plan.counts.serviceAreaBindings=plan.serviceAreas?.bindings.length??0;plan.counts.serviceAreaReusedEntries=plan.serviceAreas?.entries.filter(e=>e.reused).length??0;
 const org=await organizationImport(rows,plan.products,existing,migrationId,(pid,eid)=>child('package',pid,eid));for(const p of plan.products)p.classification=org.classifications[p.id];plan.organization=org.organization;plan.tagLinks=org.tagLinks;plan.references.push(...org.references);plan.errors.push(...org.errors);Object.assign(plan.counts,org.counts);
 for(const r of rows.filter(r=>['product_calendar','pool_calendar','option_calendar','media','translations'].includes(r.entity)))try{
  const v=r.v,p=product(v),currency=p.currency!;
  if(r.entity.endsWith('_calendar')){
   const date=dateValue(v.date),base={productId:p.id,date,blackout:Number(bool(v.blackout,false)),note:text(v.note,300,'운영 메모')};
   if(r.entity==='product_calendar'){if(p.sellingModel?.enabled)throw Error('패키지 상품에는 product_calendar 대신 pool/option_calendar를 사용해 주세요.');unique('product-date',p.id+'/'+date);plan.productDays.push({...base,capacity:num(v.capacity,-1,0,100000,'재고'),price:v.price===''?null:minor(Number(v.price),currency)});}
   if(r.entity==='pool_calendar'){const poolId=child('pool',v.productExternalId,v.poolExternalId);unique('pool-date',poolId+'/'+date);plan.poolDays.push({...base,poolId,capacity:v.capacity==="'-1"?-1:num(v.capacity,-2,-1,100000,'공유 재고')});}
   if(r.entity==='option_calendar'){
    const optionId=child('option',v.productExternalId,v.optionExternalId),slotId=child('slot',v.productExternalId,v.slotExternalId),option=p.sellingModel?.packages.flatMap(x=>x.options).find(x=>x.id===optionId);if(!option?.slotIds.includes(slotId))throw Error('옵션에 연결되지 않은 시간대입니다.');unique('option-date',optionId+'/'+slotId+'/'+date);
    if(option.fareCategories&&['adultPrice','childPrice','infantPrice','unitPrice'].some(k=>v[k].trim()!==''))throw Error('Use fare_calendar for passenger fare prices; legacy option price columns must be blank.');
    const rates=Object.fromEntries(['adultPrice','childPrice','infantPrice','unitPrice'].map(k=>[k,v[k]===''?null:minor(Number(v[k]),currency)]));plan.optionDays.push({...base,optionId,slotId,...rates,quota:v.quota===''?null:num(v.quota,0,0,100000,'옵션 한도')});
   }
  }
  if(r.entity==='media'){
   const url=new URL(v.url),placement=v.placement||'GALLERY';if(!['GALLERY','RICH_TEXT'].includes(placement)||!(url.protocol==='https:'||placement==='RICH_TEXT'&&v.kind==='image'&&inlineSourcePng(v.url))||url.username||url.password||url.hash||!['image','video'].includes(v.kind))throw Error('이미지/동영상의 HTTPS 원본 URL을 확인해 주세요.');
   const id=await childRef('asset',v);plan.assets.push({id,productId:p.id,sourceUrl:url.href,kind:v.kind,name:text(v.name,150,'파일명')||v.externalId,alt:text(v.alt,200,'이미지 설명'),sort:num(v.sort,0,-10000,10000,'표시 순서'),...(placement==='RICH_TEXT'?{placement}:{} )});
   issue(r,'미디어 URL을 이전 대기 목록에 보존합니다. 파일 저장/검증 완료 전 공개 미디어로 연결되지 않습니다.',true);
  }
  if(r.entity==='translations'){
   if(!(translationLocales as readonly string[]).includes(v.locale)||v.locale===sourceLocaleOf(p))throw Error('지원하는 번역 대상 언어를 선택해 주세요. 원문 언어와 같을 수 없습니다.');unique('translation',p.id+'/'+v.locale);const source=productTextFields(p),fields=validateTranslation(JSON.parse(v.fieldsJson),source);plan.translations.push({productId:p.id,locale:v.locale,sourceHash:await digest(productTranslationSource(p)),fields});
  }
 }catch(e:any){issue(r,e.message);}
 if(files.some(f=>(fareCsvEntities as readonly string[]).includes(f.entity))){plan.fareDays=await migrationFareDays(rows,plan.products,child,key=>migrationId('fare',key),unique,issue);plan.errors.push(...fareCalendarRelationIssues(plan));plan.counts.fares=plan.models.reduce((n,m)=>n+m.document.packages.reduce((s:number,pkg:any)=>s+pkg.options.reduce((c:number,o:any)=>c+(o.fareCategories?.length??0),0),0),0);plan.counts.fareDays=plan.fareDays.length;}
 const poolDayKeys=new Set(plan.poolDays.map(d=>d.poolId+'/'+d.date));for(const d of plan.optionDays){const p=plan.products.find(p=>p.id===d.productId)!,o=p.sellingModel?.packages.flatMap(x=>x.options).find(o=>o.id===d.optionId);if(!o||!poolDayKeys.has(o.poolId+'/'+d.date))issue({file:p.source.externalId,record:0},'옵션 운영일에 대응하는 공유 재고일이 없습니다: '+d.date);}
 for(const p of plan.products)if(!plan.productDays.some(d=>d.productId===p.id)&&!plan.optionDays.some(d=>d.productId===p.id))issue({file:p.source.externalId,record:0},'판매일·재고 미등록: 초안은 이전할 수 있으나 예약을 받을 수 없습니다.',true);
 for(const k of ['products','models','productDays','poolDays','optionDays','assets','translations','references'] as const)plan.counts[k]=plan[k].length;
 for(const key of ['addonModels','addonDays','addonPoolDays'] as const)plan.counts[key]=plan[key]?.length??0;plan.counts.addons=plan.addonModels?.reduce((n,m)=>n+m.document.addons.length,0)??0;
 if(!plan.products.length)issue({file:'products',record:0},'products CSV에 유효한 상품이 없습니다.');
 if(new TextEncoder().encode(JSON.stringify(plan)).byteLength>1800000)throw new AppError('검증 계획이 1.8MB를 초과합니다. 상품 단위로 배치를 나눠 주세요.',413);
 if(fareMetadataPlan(plan))plan.version=12;else if(packagePickupMetadataPlan(plan))plan.version=11;else if(packageServiceMetadataPlan(plan))plan.version=10;else if(extendedLanguagePlan(plan))plan.version=8;else if(plan.products.some(p=>p.sourceLocale!==undefined))plan.version=7;
 return plan;
}
