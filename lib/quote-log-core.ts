import {AppError} from './booking-logic';

export const quoteLogChannel='JHT_B2B' as const;
export const quoteServiceTypes=['PICKUP','DROPOFF','SINGLE'] as const;
export const quoteLogStates=['STARTED','SUCCEEDED','REJECTED','FAILED','UNKNOWN'] as const;
export type QuoteLogState=typeof quoteLogStates[number];
export type QuoteLogKind='SINGLE'|'ORDER';
export type QuoteLogMapping={productId:string;optionId:string;airportCode:string;serviceType:string;revision:number};
export type QuoteTrace={id:string;quoteId:string;kind:QuoteLogKind;subject:string;agencyId:string|null;persisting:boolean;failedPosition:number;createdAt:number};
export class QuoteLogError extends AppError{constructor(public logCode:string,status=400){super(logCode,status);}}
export const quoteLogId=(v:unknown)=>{if(typeof v!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(v))throw new QuoteLogError('INVALID_REFERENCE');return v;};
const object=(v:any,keys:string[])=>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!keys.includes(k)))throw new QuoteLogError('INVALID_FIELDS');};
export function normalizeQuoteMappings(input:any):QuoteLogMapping[]{
 if(!Array.isArray(input)||!input.length||input.length>200)throw new QuoteLogError('MAPPING_LIMIT');const seen=new Set<string>();
 return input.map(v=>{object(v,['productId','optionId','airportCode','serviceType','revision']);const productId=quoteLogId(v.productId),optionId=v.optionId===''?'':quoteLogId(v.optionId),key=JSON.stringify([productId,optionId]);if(seen.has(key))throw new QuoteLogError('DUPLICATE_MAPPING');seen.add(key);if(typeof v.airportCode!=='string'||v.airportCode!==''&&!/^[A-Z]{3}$/.test(v.airportCode)||typeof v.serviceType!=='string'||v.serviceType!==''&&!(quoteServiceTypes as readonly string[]).includes(v.serviceType)||!Number.isSafeInteger(v.revision)||v.revision<0||v.revision>1000000000)throw new QuoteLogError('INVALID_MAPPING');return {productId,optionId,airportCode:v.airportCode,serviceType:v.serviceType,revision:v.revision};});
}
const safeCount=(v:any)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<=100?v:null;
const safeDate=(v:any)=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v?v:'';
const safeClock=(v:any)=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v)?v:'';
export function quoteLogSelection(input:any,canonical:{productId:string;optionId:string;slotId:string;slotTime:string;timezone:string},position:number,mapping?:QuoteLogMapping){
 // Only these primitive fields cross the logging boundary. No copied objects,
 // raw request hashes, headers, coupon codes, answers, addresses or free text.
 const v=input&&typeof input==='object'?input:{},time=safeClock(v.transfer?.time)||safeClock(canonical.slotTime);
 return {position,productId:canonical.productId,optionId:canonical.optionId,slotId:canonical.slotId,serviceDate:safeDate(v.serviceDate),serviceTime:time,timezone:canonical.timezone,airportCode:mapping?.airportCode??'',serviceType:mapping?.serviceType??'',mappingRevision:mapping?.revision??0,adults:safeCount(v.adults),children:safeCount(v.children),infants:safeCount(v.infants),travelers:safeCount(v.travelers),quantity:safeCount(v.quantity),childSeats:safeCount(v.transfer?.childSeats),placards:safeCount(v.transfer?.placards),driverLanguage:typeof v.transfer?.driverLanguage==='string'&&/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(v.transfer.driverLanguage)?v.transfer.driverLanguage:''};
}
const money=(v:any)=>{if(typeof v!=='number'||!Number.isSafeInteger(v)||v<0||v>100000000000)throw new QuoteLogError('INVALID_SAVED_RESULT',409);return v;};
const positive=(v:any)=>{if(!Number.isSafeInteger(v)||v<=0)throw new QuoteLogError('INVALID_SAVED_RESULT',409);return v;};
export function projectQuoteLogResult(kind:QuoteLogKind,row:any){
 let doc:any;try{doc=JSON.parse(row.document);}catch{throw new QuoteLogError('INVALID_SAVED_RESULT',409);}
 const snapshots=kind==='SINGLE'?[doc]:Array.isArray(doc.items)?doc.items.map((i:any)=>i.snapshot):[];if(!snapshots.length||snapshots.length>20)throw new QuoteLogError('INVALID_SAVED_RESULT',409);
 const items=snapshots.map((s:any,index:number)=>{if(!s||s.currency!=='KRW')throw new QuoteLogError('INVALID_SAVED_RESULT',409);return {position:index+1,productId:quoteLogId(s.product?.id),optionId:s.selection?.optionId?quoteLogId(s.selection.optionId):'',slotId:s.selection?.slotId?quoteLogId(s.selection.slotId):'',total:money(s.total),sourceCurrency:typeof s.pricing?.sourceCurrency==='string'&&/^[A-Z]{3}$/.test(s.pricing.sourceCurrency)?s.pricing.sourceCurrency:'',serviceDate:safeDate(s.serviceDate),serviceTime:safeClock(s.transfer?.input?.time)||safeClock(s.selection?.start),startsAt:Number.isSafeInteger(s.transfer?.startsAt)?s.transfer.startsAt:null,travelers:safeCount(s.travelers),quantity:safeCount(s.quantity)};});
 const total=money(doc.total);if(items.reduce((n:number,x:any)=>n+x.total,0)!==total)throw new QuoteLogError('INVALID_SAVED_RESULT',409);
 return {currency:'KRW',total,expiresAt:positive(row.expires_at),commerceRevision:Number.isSafeInteger(row.commerce_revision)?row.commerce_revision:doc.commerceRevision,items};
}
export function quoteLogOutcome(trace:Pick<QuoteTrace,'persisting'>,error?:unknown,persisted=false){
 const httpStatus=error?(error instanceof AppError?error.status:500):200;
 if(persisted)return {status:'SUCCEEDED' as QuoteLogState,httpStatus,failureCode:error?'RESPONSE_ERROR':''};
 if(!error)return {status:'UNKNOWN' as QuoteLogState,httpStatus:200,failureCode:'RESULT_UNAVAILABLE'};
 if(error instanceof AppError&&httpStatus>=400&&httpStatus<500)return {status:'REJECTED' as QuoteLogState,httpStatus,failureCode:'HTTP_'+httpStatus};
 return {status:(trace.persisting?'UNKNOWN':'FAILED') as QuoteLogState,httpStatus:500,failureCode:trace.persisting?'PERSISTENCE_UNCERTAIN':'CALCULATION_FAILED'};
}
export function effectiveQuoteLogState(row:{status:string;deadline_at:number},now=Date.now()){return row.status==='STARTED'&&row.deadline_at<=now?'UNKNOWN':row.status;}
export function quoteLogFilters(params:URLSearchParams,now=Date.now()){
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(now),from=params.get('from')||new Date(Date.parse(today)-6*86400000).toISOString().slice(0,10),to=params.get('to')||today;
 if(!safeDate(from)||!safeDate(to)||to<from||(Date.parse(to)-Date.parse(from))/86400000>30)throw new QuoteLogError('INVALID_REQUEST_RANGE');
 const airport=params.get('airport')||'',serviceType=params.get('serviceType')||'',serviceDate=params.get('serviceDate')||'',serviceTime=params.get('serviceTime')||'',state=params.get('state')||'',channel=params.get('channel')||'',agencyId=params.get('agencyId')||'',traceId=params.get('traceId')||'';
 if(airport&&!/^[A-Z]{3}$/.test(airport)||serviceType&&!(quoteServiceTypes as readonly string[]).includes(serviceType)||serviceDate&&!safeDate(serviceDate)||serviceTime&&!safeClock(serviceTime)||state&&!(quoteLogStates as readonly string[]).includes(state)||channel&&channel!==quoteLogChannel)throw new QuoteLogError('INVALID_FILTER');
 if(agencyId&&agencyId!=='STAFF')quoteLogId(agencyId);if(traceId)quoteLogId(traceId);
 let cursor:null|{at:number;id:string}=null;if(params.get('cursor')){try{const x=JSON.parse(params.get('cursor')!);if(!Number.isSafeInteger(x.at)||x.at<1)throw Error();cursor={at:x.at,id:quoteLogId(x.id)};}catch{throw new QuoteLogError('INVALID_CURSOR');}}
 return {from,to,fromAt:Date.parse(from+'T00:00:00+09:00'),toAt:Date.parse(to+'T00:00:00+09:00')+86400000,airport,serviceType,serviceDate,serviceTime,state,channel,agencyId,traceId,cursor};
}
