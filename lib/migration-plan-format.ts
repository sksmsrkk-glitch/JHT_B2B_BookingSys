import {AppError} from './booking-logic';
import type {MigrationPlan} from './migration-plan';
const transferFormat='JHT_TRANSFER_PLAN_V3';
const calendarFormat='JHT_CALENDAR_PLAN_V4';
export function encodeMigrationPlan(plan:MigrationPlan){return JSON.stringify(plan.calendarAppend?{format:calendarFormat,plan:{...plan,version:4}}:plan.transfer?{format:transferFormat,plan:{...plan,version:3}}:plan);}
export function decodeMigrationPlan(text:string):MigrationPlan{
 let value:any;try{value=JSON.parse(text);}catch{throw new AppError('보존된 CSV 계획 형식을 확인해 주세요.',409);}
 const calendar=value?.format===calendarFormat,wrapped=value?.format===transferFormat||calendar,plan=wrapped?value.plan:value;
 if(!plan||typeof plan!=='object'||!Array.isArray(plan.products)||!Array.isArray(plan.errors)||calendar&&(plan.version!==4||!plan.calendarAppend||plan.transfer||plan.products.length||plan.models?.length||plan.assets?.length||plan.translations?.length||plan.references?.length)||wrapped&&!calendar&&(plan.version!==3||!plan.transfer||plan.calendarAppend)||!wrapped&&(![1,2].includes(plan.version)||plan.transfer||plan.calendarAppend)||value?.format&&!wrapped)throw new AppError('지원하지 않는 CSV 계획입니다. 현재 버전에서 다시 검증해 주세요.',409);
 return plan;
}
