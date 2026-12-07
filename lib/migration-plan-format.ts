import {sourceContentArchive} from './source-content-archive';
import {inlineSourcePng} from './inline-source-image';
import {fareAppendMetadataPlan,assertFareCalendarAppendPlan} from './migration-fare-calendar';
import {fareMetadataPlan,assertFareMigrationPlan} from './migration-fare-format';
import {normalizePackagePickupSettings} from './package-pickup';
import {normalizePackageServiceDetails} from './package-service-details';
import {AppError} from './booking-logic';
import {normalizeRichSections} from './product-sections';
import {normalizeSourceLocale,sourceLocaleOf,productSourceLocales,legacyProductLocales} from './product-language';
import type {MigrationPlan} from './migration-plan';
const transferFormat='JHT_TRANSFER_PLAN_V3',calendarFormat='JHT_CALENDAR_PLAN_V4',serviceAreaFormat='JHT_SERVICE_AREA_PLAN_V5',registrationFormat='JHT_PRODUCT_REGISTRATION_PLAN_V6',languageFormat='JHT_PRODUCT_LANGUAGE_PLAN_V7',contentFormat='JHT_PRODUCT_CONTENT_LOCALES_PLAN_V8',sectionFormat='JHT_PRODUCT_RICH_SECTIONS_PLAN_V9',serviceFormat='JHT_PACKAGE_SERVICE_PLAN_V10',pickupFormat='JHT_PACKAGE_PICKUP_PLAN_V11',fareFormat='JHT_PASSENGER_FARE_PLAN_V12',fareAppendFormat='JHT_FARE_CALENDAR_APPEND_PLAN_V13';
const packages=(value:any):any[]=>Array.isArray(value?.packages)?value.packages:[];
export const packageServiceMetadataPlan=(plan:MigrationPlan)=>plan.products.some((p:any)=>packages(p?.sellingModel).some(pkg=>pkg&&Object.hasOwn(pkg,'serviceDetails')))||Array.isArray(plan.models)&&plan.models.some((m:any)=>packages(m?.document).some(pkg=>pkg&&Object.hasOwn(pkg,'serviceDetails')));
function serviceMaterial(model:any){return packages(model).filter(pkg=>pkg&&Object.hasOwn(pkg,'serviceDetails')).map(pkg=>({id:pkg.id,serviceDetails:pkg.serviceDetails}));}
export const packagePickupMetadataPlan=(plan:MigrationPlan)=>plan.products.some((p:any)=>packages(p?.sellingModel).some(pkg=>pkg&&Object.hasOwn(pkg,'pickupSettings')))||Array.isArray(plan.models)&&plan.models.some((m:any)=>packages(m?.document).some(pkg=>pkg&&Object.hasOwn(pkg,'pickupSettings')));
function pickupMaterial(model:any){return packages(model).filter(pkg=>pkg&&Object.hasOwn(pkg,'pickupSettings')).map(pkg=>({id:pkg.id,pickupSettings:pkg.pickupSettings}));}
const richSectionPlan=(plan:MigrationPlan)=>plan.products.some((p:any)=>p?.content?.richSections!==undefined);
const languageAware=(plan:MigrationPlan)=>plan.products.some((p:any)=>p&&Object.hasOwn(p,'sourceLocale'))||Array.isArray(plan.translations)&&plan.translations.some(t=>t?.locale==='ko');
export const extendedLanguagePlan=(plan:MigrationPlan)=>plan.products.some((p:any)=>p?.sourceLocale!==undefined&&!(legacyProductLocales as readonly string[]).includes(p.sourceLocale))||Array.isArray(plan.translations)&&plan.translations.some(t=>t&&!(legacyProductLocales as readonly string[]).includes(t.locale));
function encodeExistingMigrationPlan(plan:MigrationPlan){return JSON.stringify(fareAppendMetadataPlan(plan)?{format:fareAppendFormat,plan:{...plan,version:13}}:fareMetadataPlan(plan)?{format:fareFormat,plan:{...plan,version:12}}:packagePickupMetadataPlan(plan)?{format:pickupFormat,plan:{...plan,version:11}}:packageServiceMetadataPlan(plan)?{format:serviceFormat,plan:{...plan,version:10}}:richSectionPlan(plan)?{format:sectionFormat,plan:{...plan,version:9}}:extendedLanguagePlan(plan)?{format:contentFormat,plan:{...plan,version:8}}:languageAware(plan)?{format:languageFormat,plan:{...plan,version:7}}:plan.registrations?{format:registrationFormat,plan:{...plan,version:6}}:plan.serviceAreas?{format:serviceAreaFormat,plan:{...plan,version:5}}:plan.calendarAppend?{format:calendarFormat,plan:{...plan,version:4}}:plan.transfer?{format:transferFormat,plan:{...plan,version:3}}:plan)}
function decodeExistingMigrationPlan(text:string,allowUnlimited=false):MigrationPlan{
 let value:any;try{value=JSON.parse(text)}catch{throw new AppError('보존된 CSV 계획 형식을 확인해 주세요.',409)}
 const fareAppend=value?.format===fareAppendFormat,fare=value?.format===fareFormat,pickup=value?.format===pickupFormat||fare,service=value?.format===serviceFormat||pickup,sections=value?.format===sectionFormat,extended=value?.format===contentFormat||sections,language=value?.format===languageFormat||extended,calendar=value?.format===calendarFormat||fareAppend,regional=value?.format===serviceAreaFormat,registration=value?.format===registrationFormat||language||service,wrapped=value?.format===transferFormat||calendar||regional||registration,plan=wrapped?value.plan:value;
 const invalid=()=>{throw new AppError('지원하지 않는 CSV 계획입니다. 현재 버전에서 다시 검증해 주세요.',409)};
 if(!plan||typeof plan!=='object'||!Array.isArray(plan.products)||!Array.isArray(plan.errors))invalid();
 if(registration&&(plan.version!==(fare?12:pickup?11:service?10:sections?9:extended?8:language?7:6)||plan.calendarAppend||!Array.isArray(plan.registrations)||plan.registrations.length!==plan.products.length||new Set(plan.registrations.map((r:any)=>r?.productId)).size!==plan.products.length||plan.registrations.some((r:any)=>!r||typeof r.productId!=='string'||!plan.products.some((p:any)=>p?.id===r.productId)||typeof r.sourceOperator!=='string'||r.sourceOperator.length>160)))invalid();
 if(!registration&&plan.registrations!==undefined||regional&&(plan.version!==5||!plan.serviceAreas||plan.calendarAppend)||calendar&&(plan.version!==(fareAppend?13:4)||!plan.calendarAppend||plan.transfer||plan.serviceAreas||plan.products.length||plan.models?.length||plan.assets?.length||plan.translations?.length||plan.references?.length)||wrapped&&!calendar&&!regional&&!registration&&(plan.version!==3||!plan.transfer||plan.calendarAppend||plan.serviceAreas)||!wrapped&&(![1,2].includes(plan.version)||plan.transfer||plan.calendarAppend||plan.serviceAreas)||value?.format&&!wrapped)invalid();
 // A new language must never masquerade as a plan understood by an older release.
 if(!fare&&!fareAppend&&fareMetadataPlan(plan))invalid();
 if(!fareAppend&&fareAppendMetadataPlan(plan))invalid();
 if(fareAppend){try{assertFareCalendarAppendPlan(plan)}catch{invalid()}}

 if(fare){try{assertFareMigrationPlan(plan)}catch{invalid()}}
 if(!pickup&&packagePickupMetadataPlan(plan))invalid();
 if(!service&&(packageServiceMetadataPlan(plan)||!language&&languageAware(plan)||!extended&&extendedLanguagePlan(plan)||!sections&&richSectionPlan(plan)))invalid();
 if(service){
  if(!(fare?fareMetadataPlan(plan):pickup?packagePickupMetadataPlan(plan):packageServiceMetadataPlan(plan))||!Array.isArray(plan.models))invalid();
  try{for(const model of [...plan.models.map((m:any)=>m?.document),...plan.products.map((p:any)=>p?.sellingModel)])for(const pkg of packages(model))if(pkg&&Object.hasOwn(pkg,'serviceDetails')){const normalized=normalizePackageServiceDetails(pkg.serviceDetails);if(!normalized||JSON.stringify(normalized)!==JSON.stringify(pkg.serviceDetails))invalid()}
   for(const p of plan.products){const linked=plan.models.filter((m:any)=>m.productId===p.id);if((serviceMaterial(p.sellingModel).length||linked.some((m:any)=>serviceMaterial(m.document).length))&&(linked.length!==1||JSON.stringify(serviceMaterial(p.sellingModel))!==JSON.stringify(serviceMaterial(linked[0].document))))invalid()}
   if(plan.models.some((m:any)=>serviceMaterial(m?.document).length&&!plan.products.some((p:any)=>p.id===m.productId)))invalid();
  }catch{invalid()}
 }
 if(pickup){try{
  for(const model of [...plan.models.map((m:any)=>m?.document),...plan.products.map((p:any)=>p?.sellingModel)])for(const pkg of packages(model))if(pkg&&Object.hasOwn(pkg,'pickupSettings')){const normalized=normalizePackagePickupSettings(pkg.pickupSettings);if(!normalized||JSON.stringify(normalized)!==JSON.stringify(pkg.pickupSettings))invalid()}
  for(const p of plan.products){const linked=plan.models.filter((m:any)=>m.productId===p.id);if((pickupMaterial(p.sellingModel).length||linked.some((m:any)=>pickupMaterial(m.document).length))&&(linked.length!==1||JSON.stringify(pickupMaterial(p.sellingModel))!==JSON.stringify(pickupMaterial(linked[0].document))))invalid()}
  if(plan.models.some((m:any)=>pickupMaterial(m?.document).length&&!plan.products.some((p:any)=>p.id===m.productId)))invalid();
 }catch{invalid()}}
 if(sections||service){if(sections&&!richSectionPlan(plan))invalid();try{for(const p of plan.products)if(p.content?.richSections!==undefined&&JSON.stringify(normalizeRichSections(p.content.richSections))!==JSON.stringify(p.content.richSections))invalid()}catch{invalid()}}
 if(language||service){
  if(!service&&!(sections?richSectionPlan(plan):extended?extendedLanguagePlan(plan):languageAware(plan))||!Array.isArray(plan.translations))invalid();
  try{for(const p of plan.products){if(!p||typeof p.id!=='string')invalid();if(Object.hasOwn(p,'sourceLocale'))normalizeSourceLocale(p.sourceLocale)}}catch{invalid()}
  for(const row of plan.translations){const product=plan.products.find((p:any)=>p.id===row?.productId);if(!product||!(productSourceLocales as readonly string[]).includes(row.locale)||row.locale===sourceLocaleOf(product))invalid()}
 }
 if(Array.isArray(plan.poolDays)&&plan.poolDays.some((r:any)=>!Number.isSafeInteger(r?.capacity)||r.capacity<(allowUnlimited?-1:0)||r.capacity>100000))invalid();
 for(const product of plan.products)if(product.source?.sourceContentJson){try{if(!allowUnlimited)invalid();sourceContentArchive(product.source.sourceContentJson)}catch{invalid()}}
 if(Array.isArray(plan.assets))for(const asset of plan.assets)if(typeof asset?.sourceUrl==='string'&&asset.sourceUrl.startsWith('data:')){try{if(!allowUnlimited||asset.kind!=='image'||!inlineSourcePng(asset.sourceUrl))invalid()}catch{invalid()}}
 return plan;
}

const unlimitedStockFormat='JHT_UNLIMITED_STOCK_PLAN_V14';
const unlimitedStockPlan=(plan:MigrationPlan)=>plan.models.some(m=>m.document?.pools?.length>20)||plan.models.some(m=>packages(m.document).some(p=>p.options?.some((o:any)=>o.priceConfigured===false||o.fareCategories?.some((f:any)=>f.priceConfigured===false))))||plan.models.some(m=>packages(m.document).some(p=>typeof p.name==='string'&&p.name.length>150))||plan.products.some(p=>!!p.source?.sourceContentJson)||Array.isArray(plan.poolDays)&&plan.poolDays.some(r=>r?.capacity===-1)||Array.isArray(plan.assets)&&plan.assets.some(a=>typeof a?.sourceUrl==='string'&&a.sourceUrl.startsWith('data:'));
export function encodeMigrationPlan(plan:MigrationPlan){const encoded=encodeExistingMigrationPlan(plan);return unlimitedStockPlan(plan)?JSON.stringify({format:unlimitedStockFormat,plan:JSON.parse(encoded)}):encoded;}
export function decodeMigrationPlan(text:string):MigrationPlan{
 let value:any;try{value=JSON.parse(text)}catch{throw new AppError('보존된 CSV 계획 형식을 확인해 주세요.',409)}
 if(value?.format!==unlimitedStockFormat)return decodeExistingMigrationPlan(text);
 if(Object.keys(value).sort().join(',')!=='format,plan'||!value.plan||typeof value.plan!=='object'||Array.isArray(value.plan))throw new AppError('지원하지 않는 CSV 계획입니다. 현재 버전에서 다시 검증해 주세요.',409);
 const plan=decodeExistingMigrationPlan(JSON.stringify(value.plan),true);if(!unlimitedStockPlan(plan))throw new AppError('지원하지 않는 CSV 계획입니다. 현재 버전에서 다시 검증해 주세요.',409);return plan;
}
