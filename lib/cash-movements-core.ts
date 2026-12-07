import {AppError} from './booking-logic';
import {strictCountDate} from './statistics-period';
import {isLocale,type Locale} from './i18n-data';
import {currencyDigits} from './procurement-types';

export type CashFilters={from:string;to:string;basis:'OCCURRED'|'RECORDED'|'UNDATED';party:'ALL'|'CUSTOMER'|'SUPPLIER'|'OTHER';state:'ACTIVE'|'ALL'|'VOIDED';q:string};
export function defaultCashFilters():CashFilters{const d=new Date(Date.now()+9*3600000).toISOString().slice(0,10);return {from:d.slice(0,7)+'-01',to:d,basis:'OCCURRED',party:'ALL',state:'ACTIVE',q:''};}
export function parseCashFilters(p:URLSearchParams){
 const allowed=['from','to','basis','party','state','q','page','locale','format'];
 if([...p.keys()].some(k=>!allowed.includes(k)||p.getAll(k).length!==1))throw new AppError('CASH_INPUT');
 const defaults=defaultCashFilters(),f={...defaults,...Object.fromEntries([...p].filter(([k])=>k in defaults))} as CashFilters;
 try{strictCountDate(f.from);strictCountDate(f.to)}catch{throw new AppError('CASH_INPUT')}
 const start=Date.parse(f.from)-9*3600000,end=Date.parse(f.to)+15*3600000;
 const page=p.get('page')??'1',locale=p.get('locale')??'ko';
 if(!['OCCURRED','RECORDED','UNDATED'].includes(f.basis)||!['ALL','CUSTOMER','SUPPLIER','OTHER'].includes(f.party)||!['ACTIVE','ALL','VOIDED'].includes(f.state)||end<=start||end-start>366*86400000||f.q.length>150||/[\x00-\x1f\x7f]/.test(f.q)||!isLocale(locale)||!/^([1-9]\d{0,3})$/.test(page)||(p.has('format')&&p.get('format')!=='csv'))throw new AppError('CASH_INPUT');
 return {filters:f,start,end,page:Number(page),locale:locale as Locale};
}
export type CashRow={source:string;bookingId:string;reference:string;product:string;counterparty:string;party:CashFilters['party'];effect:string;currency:string;sourceMinor:number;amountKrw:number;occurredOn:string;occurredAt:number;timezone:string;createdAt:number;voidedAt:number;channel:string};
const safe=(v:unknown)=>typeof v==='number'&&Number.isSafeInteger(v);
export function cashRow(raw:any):CashRow{
 if(!raw.bookingId||!raw.reference||raw.linkBroken||!Object.hasOwn(currencyDigits,raw.currency)||!['CUSTOMER','SUPPLIER','OTHER'].includes(raw.party)||!(raw.party==='CUSTOMER'?['RECEIPT','REFUND']:raw.party==='SUPPLIER'?['PAYMENT','REFUND']:['CASH_IN','CASH_OUT']).includes(raw.effect)||!(raw.party==='SUPPLIER'?['OFFLINE','ACCOUNT_BALANCE']:['OFFLINE']).includes(raw.channel)||typeof raw.timezone!=='string'||!raw.timezone||!safe(raw.sourceMinor)||raw.sourceMinor<0||!safe(raw.amountKrw)||raw.amountKrw<0||![raw.occurredAt,raw.createdAt,raw.voidedAt].every(safe)||raw.createdAt<0||raw.voidedAt<0||Math.abs(raw.occurredAt)>8640000000000000||raw.createdAt>8640000000000000)throw new AppError('CASH_REVIEW',409);
 try{strictCountDate(raw.occurredOn);new Intl.DateTimeFormat('en',{timeZone:raw.timezone}).format()}catch{throw new AppError('CASH_REVIEW',409)}
 const negative=raw.party==='CUSTOMER'?raw.effect==='REFUND':raw.party==='SUPPLIER'?raw.effect==='PAYMENT':raw.effect==='CASH_OUT';
 return Object.fromEntries(Object.keys({source:0,bookingId:0,reference:0,product:0,counterparty:0,party:0,effect:0,currency:0,sourceMinor:0,amountKrw:0,occurredOn:0,occurredAt:0,timezone:0,createdAt:0,voidedAt:0,channel:0}).map(k=>[k,k==='sourceMinor'||k==='amountKrw'?(negative?-raw[k]:raw[k]):raw[k]])) as CashRow;
}
export function cashSummary(rows:CashRow[]){
 let inflow=BigInt(0),outflow=BigInt(0),balance=BigInt(0),voided=0;
 for(const row of rows){if(row.voidedAt){voided++;continue}const value=BigInt(row.amountKrw);if(row.channel==='ACCOUNT_BALANCE')balance+=value;else if(value>=BigInt(0))inflow+=value;else outflow-=value;}
 const integer=(n:bigint)=>{if(n>BigInt(Number.MAX_SAFE_INTEGER)||n<BigInt(Number.MIN_SAFE_INTEGER))throw new AppError('CASH_OVERFLOW',413);return Number(n)};
 return {inflow:integer(inflow),outflow:integer(outflow),net:integer(inflow-outflow),balance:integer(balance),voided};
}
