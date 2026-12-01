import {AppError} from './booking-logic';
import {normalizeRichSections} from './product-sections';
import {normalizeSourceLocale,sourceLocaleOf,productSourceLocales,legacyProductLocales} from './product-language';
import type {MigrationPlan} from './migration-plan';
const transferFormat='JHT_TRANSFER_PLAN_V3',calendarFormat='JHT_CALENDAR_PLAN_V4',serviceAreaFormat='JHT_SERVICE_AREA_PLAN_V5',registrationFormat='JHT_PRODUCT_REGISTRATION_PLAN_V6',languageFormat='JHT_PRODUCT_LANGUAGE_PLAN_V7',contentFormat='JHT_PRODUCT_CONTENT_LOCALES_PLAN_V8',sectionFormat='JHT_PRODUCT_RICH_SECTIONS_PLAN_V9';
const richSectionPlan=(plan:MigrationPlan)=>plan.products.some(p=>p?.content?.richSections!==undefined);
const languageAware=(plan:MigrationPlan)=>plan.products.some(p=>p&&Object.hasOwn(p,'sourceLocale'))||Array.isArray(plan.translations)&&plan.translations.some(t=>t?.locale==='ko');
export const extendedLanguagePlan=(plan:MigrationPlan)=>plan.products.some(p=>p?.sourceLocale!==undefined&&!(legacyProductLocales as readonly string[]).includes(p.sourceLocale))||Array.isArray(plan.translations)&&plan.translations.some(t=>t&&!(legacyProductLocales as readonly string[]).includes(t.locale));
export function encodeMigrationPlan(plan:MigrationPlan){return JSON.stringify(richSectionPlan(plan)?{format:sectionFormat,plan:{...plan,version:9}}:extendedLanguagePlan(plan)?{format:contentFormat,plan:{...plan,version:8}}:languageAware(plan)?{format:languageFormat,plan:{...plan,version:7}}:plan.registrations?{format:registrationFormat,plan:{...plan,version:6}}:plan.serviceAreas?{format:serviceAreaFormat,plan:{...plan,version:5}}:plan.calendarAppend?{format:calendarFormat,plan:{...plan,version:4}}:plan.transfer?{format:transferFormat,plan:{...plan,version:3}}:plan)}
export function decodeMigrationPlan(text:string):MigrationPlan{
 let value:any;try{value=JSON.parse(text)}catch{throw new AppError('보존된 CSV 계획 형식을 확인해 주세요.',409)}
 const sections=value?.format===sectionFormat,extended=value?.format===contentFormat||sections,language=value?.format===languageFormat||extended,calendar=value?.format===calendarFormat,regional=value?.format===serviceAreaFormat,registration=value?.format===registrationFormat||language,wrapped=value?.format===transferFormat||calendar||regional||registration,plan=wrapped?value.plan:value;
 const invalid=()=>{throw new AppError('지원하지 않는 CSV 계획입니다. 현재 버전에서 다시 검증해 주세요.',409)};
 if(!plan||typeof plan!=='object'||!Array.isArray(plan.products)||!Array.isArray(plan.errors))invalid();
 if(registration&&(plan.version!==(sections?9:extended?8:language?7:6)||plan.calendarAppend||!Array.isArray(plan.registrations)||plan.registrations.length!==plan.products.length||new Set(plan.registrations.map((r:any)=>r?.productId)).size!==plan.products.length||plan.registrations.some((r:any)=>!r||typeof r.productId!=='string'||!plan.products.some((p:any)=>p?.id===r.productId)||typeof r.sourceOperator!=='string'||r.sourceOperator.length>160)))invalid();
 if(!registration&&plan.registrations!==undefined||regional&&(plan.version!==5||!plan.serviceAreas||plan.calendarAppend)||calendar&&(plan.version!==4||!plan.calendarAppend||plan.transfer||plan.serviceAreas||plan.products.length||plan.models?.length||plan.assets?.length||plan.translations?.length||plan.references?.length)||wrapped&&!calendar&&!regional&&!registration&&(plan.version!==3||!plan.transfer||plan.calendarAppend||plan.serviceAreas)||!wrapped&&(![1,2].includes(plan.version)||plan.transfer||plan.calendarAppend||plan.serviceAreas)||value?.format&&!wrapped)invalid();
 // A new language must never masquerade as a plan understood by an older release.
 if(!language&&languageAware(plan)||!extended&&extendedLanguagePlan(plan)||!sections&&richSectionPlan(plan))invalid();
 if(sections){if(!richSectionPlan(plan))invalid();try{for(const p of plan.products)if(p.content?.richSections!==undefined&&JSON.stringify(normalizeRichSections(p.content.richSections))!==JSON.stringify(p.content.richSections))invalid()}catch{invalid()}}
 if(language){
  if(!(sections?richSectionPlan(plan):extended?extendedLanguagePlan(plan):languageAware(plan))||!Array.isArray(plan.translations))invalid();
  try{for(const p of plan.products){if(!p||typeof p.id!=='string')invalid();if(Object.hasOwn(p,'sourceLocale'))normalizeSourceLocale(p.sourceLocale)}}catch{invalid()}
  for(const row of plan.translations){const product=plan.products.find((p:any)=>p.id===row?.productId);if(!product||!(productSourceLocales as readonly string[]).includes(row.locale)||row.locale===sourceLocaleOf(product))invalid()}
 }
 return plan;
}
