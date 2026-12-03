import {AppError} from './booking-logic';
import {minorText,rateText,currencyDigits} from './procurement-types';
import {transactionCopy} from './booking-export-transaction-copy';
export const transactionFields=['reference','product','date','sourceId','sourceVersion','scope','basis','entity','entityName','categoryCode','effect','currency','amount','appliedKrw','fxRate','occurredOn','occurredAt','timezone','recordedAt','operator','state','review','channel'] as const;
export function transactionExportRows(source:any[],locale:string,onRow?:(row:(string|number)[])=>void){
 const copy=transactionCopy(locale),label=(s:string)=>copy[s as keyof typeof copy]??s,integer=(v:any)=>{if(!Number.isSafeInteger(v))throw new AppError('Stored financial export values require review.',409);return v;},instant=(value:any)=>{const n=integer(value);if(!n)return '';const d=new Date(n);if(!Number.isFinite(d.getTime()))throw new AppError('Stored financial export values require review.',409);return d.toISOString();};
 if(source.length>60000)throw new AppError('내보내기 데이터가 너무 큽니다. 조건·필드를 줄여 주세요.',413);
 const heading=transactionFields.map(k=>copy[k]);onRow?.(heading);
 return [heading,...source.map(r=>{
  if(!Object.hasOwn(currencyDigits,r.currency)||!['ACCRUAL','CASH','OPERATING'].includes(r.basis)||!['AGENT','SUPPLIER'].includes(r.entity)||!['BASE_CHARGE','PURCHASE_CHARGE','CHARGE_DEBIT','CHARGE_CREDIT','RECEIPT','REFUND','OPERATING_INCOME','OPERATING_COST','CASH_IN','CASH_OUT','PAYMENT'].includes(r.effect)||!['BOOKING','PURCHASE_ORDER'].includes(r.scope)||r.sourceVersion!==''&&integer(r.sourceVersion)<0||integer(r.fxMicros)<0||integer(r.voidedAt)<0||![0,1].includes(r.review))throw new AppError('Stored financial export values require review.',409);
  const values={...r,sourceVersion:r.sourceVersion===''?'':integer(r.sourceVersion),scope:label(r.scope),basis:label(r.basis),entity:label(r.entity),effect:label(r.effect),amount:minorText(integer(r.sourceMinor),r.currency),appliedKrw:integer(r.amountKrw),fxRate:r.fxMicros?rateText(integer(r.fxMicros)):'',occurredAt:instant(r.occurredAt),recordedAt:instant(r.createdAt),state:label(r.voidedAt?'VOIDED':'ACTIVE'),review:label(r.review?'REVIEW':'CURRENT')};
  const row=transactionFields.map(k=>{const v=values[k]??'';if(typeof v!=='string'&&typeof v!=='number'||typeof v==='number'&&!Number.isSafeInteger(v)||String(v).length>30000)throw new AppError('Export cell exceeds the supported size.',413);return v;});onRow?.(row);return row;
 })];
}
