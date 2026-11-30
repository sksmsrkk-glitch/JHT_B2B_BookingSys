import {AppError} from './booking-logic';
import type {MigrationPlan} from './migration-plan';
const transferFormat='JHT_TRANSFER_PLAN_V3';
const calendarFormat='JHT_CALENDAR_PLAN_V4';
const serviceAreaFormat='JHT_SERVICE_AREA_PLAN_V5';
const registrationFormat='JHT_PRODUCT_REGISTRATION_PLAN_V6';
export function encodeMigrationPlan(plan:MigrationPlan){return JSON.stringify(plan.registrations?{format:registrationFormat,plan:{...plan,version:6}}:plan.serviceAreas?{format:serviceAreaFormat,plan:{...plan,version:5}}:plan.calendarAppend?{format:calendarFormat,plan:{...plan,version:4}}:plan.transfer?{format:transferFormat,plan:{...plan,version:3}}:plan);}
export function decodeMigrationPlan(text:string):MigrationPlan{
 let value:any;try{value=JSON.parse(text);}catch{throw new AppError('보존된 CSV 계획 형식을 확인해 주세요.',409);}
 const calendar=value?.format===calendarFormat,regional=value?.format===serviceAreaFormat,registration=value?.format===registrationFormat,wrapped=value?.format===transferFormat||calendar||regional||registration,plan=wrapped?value.plan:value;
 if(!plan||typeof plan!=='object'||!Array.isArray(plan.products)||!Array.isArray(plan.errors)||registration&&(plan.version!==6||plan.calendarAppend||!Array.isArray(plan.registrations)||plan.registrations.length!==plan.products.length||new Set(plan.registrations.map((r:any)=>r?.productId)).size!==plan.products.length||plan.registrations.some((r:any)=>!r||typeof r.productId!=='string'||!plan.products.some((p:any)=>p.id===r.productId)||typeof r.sourceOperator!=='string'||r.sourceOperator.length>160))||!registration&&plan.registrations!==undefined||regional&&(plan.version!==5||!plan.serviceAreas||plan.calendarAppend)||calendar&&(plan.version!==4||!plan.calendarAppend||plan.transfer||plan.serviceAreas||plan.products.length||plan.models?.length||plan.assets?.length||plan.translations?.length||plan.references?.length)||wrapped&&!calendar&&!regional&&!registration&&(plan.version!==3||!plan.transfer||plan.calendarAppend||plan.serviceAreas)||!wrapped&&(![1,2].includes(plan.version)||plan.transfer||plan.calendarAppend||plan.serviceAreas)||value?.format&&!wrapped)throw new AppError('지원하지 않는 CSV 계획입니다. 현재 버전에서 다시 검증해 주세요.',409);
 return plan;
}
