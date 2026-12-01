import {normalizeBookingRules,cancellationEstimate,productTimezone} from './product-rules';
import {AppError} from './booking-logic';

export type CancellationPolicyBasis={bookingId:string;bookingVersion:number;bookingStatus:string;serviceDate:string;total:number;currency:string;timezone:unknown;policy:unknown;policyPresent:boolean;snapshotDate:unknown};
export type CancellationPolicyEstimate={version:1;bookingId:string;bookingVersion:number;bookingStatus:string;serviceDate:string;timezone:string|null;currency:string;total:number;asOf:number;expiresAt:number;mode:'TIERS'|'MANUAL'|'UNAVAILABLE';reason:string|null;feePercent:number|null;amount:number|null;nextChangeAt:number|null;boundary:'AT_CUTOFF_NEXT_RATE';policy:ReturnType<typeof normalizeBookingRules>['cancellation']|null;cutoffs:{daysBefore:number;time:string;feePercent:number;at:number}[]};

// This vector contains only the booked commercial basis, without guest/contact data.
// Both preview and request creation use this exact SQL and current tenancy guards.
export const cancellationPolicySourceSql=(alias='b')=>`json_object('bookingId',${alias}.id,'bookingVersion',${alias}.status_version,'bookingStatus',${alias}.status,'serviceDate',${alias}.service_date,'snapshotDate',json_extract(${alias}.snapshot,'$.serviceDate'),'total',${alias}.total,'currency',${alias}.currency,'timezone',COALESCE(json_extract(${alias}.snapshot,'$.timezone'),json_extract(${alias}.snapshot,'$.product.timezone')),'policy',CASE WHEN json_type(${alias}.snapshot,'$.bookingRules.cancellation') IS NOT NULL THEN json_extract(${alias}.snapshot,'$.bookingRules.cancellation') ELSE json_extract(${alias}.snapshot,'$.product.bookingRules.cancellation') END,'policyPresent',CASE WHEN json_type(${alias}.snapshot,'$.bookingRules.cancellation') IS NOT NULL OR json_type(${alias}.snapshot,'$.product.bookingRules.cancellation') IS NOT NULL THEN 1 ELSE 0 END)`;

export function cancellationPolicyEstimate(basis:CancellationPolicyBasis,asOf:number):CancellationPolicyEstimate{
 if(!Number.isSafeInteger(asOf)||asOf<1||!Number.isFinite(new Date(asOf+300000).getTime())||!Number.isSafeInteger(basis.bookingVersion)||basis.bookingVersion<0||!Number.isSafeInteger(basis.total)||basis.total<0||!basis.bookingId||!['REQUESTED','CONFIRMED'].includes(basis.bookingStatus))throw new AppError('CPE_INPUT',409);
 const result:CancellationPolicyEstimate={version:1,bookingId:basis.bookingId,bookingVersion:basis.bookingVersion,bookingStatus:basis.bookingStatus,serviceDate:basis.serviceDate,timezone:null,currency:basis.currency,total:basis.total,asOf,expiresAt:asOf+300000,mode:'UNAVAILABLE',reason:null,feePercent:null,amount:null,nextChangeAt:null,boundary:'AT_CUTOFF_NEXT_RATE',policy:null,cutoffs:[]};
 const unavailable=(reason:string)=>({...result,reason});
 if(basis.currency!=='KRW')return unavailable('UNSUPPORTED_BOOKED_CURRENCY');
 if(!basis.policyPresent)return unavailable('LEGACY_POLICY_UNKNOWN');
 let policy:ReturnType<typeof normalizeBookingRules>['cancellation'];
 try{policy=normalizeBookingRules({cancellation:basis.policy}).cancellation;}catch{return unavailable('INVALID_BOOKED_POLICY');}
 // A missing/null recorded policy must not become a synthetic MANUAL default.
 if(!basis.policy||typeof basis.policy!=='object')return unavailable('INVALID_BOOKED_POLICY');
 if(policy.mode==='MANUAL'){let timezone:string|null=null;if(typeof basis.timezone==='string'&&basis.timezone)try{timezone=productTimezone(basis.timezone);}catch{}return {...result,timezone,mode:'MANUAL',reason:'OPERATOR_REVIEW',policy};}
 if(typeof basis.timezone!=='string'||!basis.timezone)return unavailable('BOOKED_TIMEZONE_MISSING');
 let timezone:string;try{timezone=productTimezone(basis.timezone);}catch{return unavailable('INVALID_BOOKED_TIMEZONE');}
 if(typeof basis.serviceDate!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(basis.serviceDate)||!Number.isFinite(Date.parse(basis.serviceDate))||new Date(basis.serviceDate).toISOString().slice(0,10)!==basis.serviceDate||basis.snapshotDate!==basis.serviceDate)return unavailable('INVALID_BOOKED_DATE');
 try{
  const calculated=cancellationEstimate(policy,basis.serviceDate,timezone,asOf),rate=calculated.feePercent!;
  const amount=Number((BigInt(basis.total)*BigInt(rate)+BigInt(50))/BigInt(100)),next=calculated.cutoffs.find(t=>t.at>asOf)?.at??null;
  if(!Number.isSafeInteger(amount)||amount<0||amount>basis.total)throw Error('Invalid policy amount');
  return {...result,timezone,mode:'TIERS',policy,feePercent:rate,amount,cutoffs:calculated.cutoffs,nextChangeAt:next,expiresAt:Math.min(result.expiresAt,next??result.expiresAt)};
 }catch{return unavailable('UNRESOLVABLE_POLICY_TIME');}
}
