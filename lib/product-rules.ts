import {AppError} from './booking-logic';
export type BookingRules={cutoff:{mode:'SERVICE_START'|'DAYS_BEFORE';days:number;time:string};cancellation:{mode:'MANUAL'|'TIERS';tiers:{daysBefore:number;time:string;feePercent:number}[];lateFeePercent:number}};
export function productTimezone(value:unknown='Asia/Seoul'){
 if(value===undefined||value==='')return 'Asia/Seoul';if(typeof value!=='string'||value.length>80)throw new AppError('상품 운영 시간대를 확인해 주세요.');
 try{return new Intl.DateTimeFormat('en',{timeZone:value}).resolvedOptions().timeZone}catch{throw new AppError('올바른 IANA 시간대가 필요합니다. 예: Asia/Seoul');}
}
const integer=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const clock=(v:unknown)=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
function known(value:any,keys:string[]){if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!keys.includes(k)))throw new AppError('지원하지 않는 예약 규칙 필드가 있습니다. 원본과 매핑을 재검토해 주세요.');}
export function normalizeBookingRules(value:unknown):BookingRules{
 const v=value as any;if(v===undefined||v===null)return {cutoff:{mode:'SERVICE_START',days:0,time:'00:00'},cancellation:{mode:'MANUAL',tiers:[],lateFeePercent:100}};
 if(!v||typeof v!=='object'||Array.isArray(v))throw new AppError('예약 규칙 형식을 확인해 주세요.');
 known(v,['cutoff','cancellation']);
 const c=v.cutoff??{mode:'SERVICE_START',days:0,time:'00:00'},p=v.cancellation??{mode:'MANUAL',tiers:[],lateFeePercent:100};
 known(c,['mode','days','time']);known(p,['mode','tiers','lateFeePercent']);
 if(!['SERVICE_START','DAYS_BEFORE'].includes(c.mode)||!integer(c.days,0,730)||!clock(c.time))throw new AppError('예약 마감 일수·시각을 확인해 주세요.');
 if(!['MANUAL','TIERS'].includes(p.mode)||!Array.isArray(p.tiers)||p.tiers.length>12||!integer(p.lateFeePercent,0,100))throw new AppError('취소료 구간과 비율을 확인해 주세요.');
 const seen=new Set<string>(),tiers=p.tiers.map((t:any)=>{known(t,['daysBefore','time','feePercent']);if(!integer(t.daysBefore,0,730)||!clock(t.time)||!integer(t.feePercent,0,100))throw new AppError('취소료 구간은 0~730일·시각·0~100%로 입력해 주세요.');const key=t.daysBefore+'/'+t.time;if(seen.has(key))throw new AppError('취소료 기준 시각이 중복됩니다.');seen.add(key);return {daysBefore:t.daysBefore as number,time:t.time as string,feePercent:t.feePercent as number}}).sort((a:any,b:any)=>b.daysBefore-a.daysBefore||a.time.localeCompare(b.time));
 if(p.mode==='TIERS'&&!tiers.length)throw new AppError('취소료 구간을 하나 이상 입력해 주세요.');
 if(tiers.some((t:any,i:number)=>t.feePercent>(tiers[i+1]?.feePercent??p.lateFeePercent)))throw new AppError('출발이 가까워질수록 취소료가 낮아지지 않도록 구간을 확인해 주세요.');
 return {cutoff:{mode:c.mode,days:c.days,time:c.time},cancellation:{mode:p.mode,tiers,lateFeePercent:p.lateFeePercent}};
}
const formatters=new Map<string,Intl.DateTimeFormat>();
function parts(at:number,timezone:string){let f=formatters.get(timezone);if(!f){f=new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});if(formatters.size<300)formatters.set(timezone,f)}const p=Object.fromEntries(f.formatToParts(at).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]));return {date:p.year+'-'+p.month+'-'+p.day,time:p.hour+':'+p.minute,stamp:Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second)};}
export const localDate=(at:number,timezone='Asia/Seoul')=>parts(at,timezone).date;
export const shiftDate=(date:string,days:number)=>new Date(Date.parse(date+'T00:00:00Z')+days*86400000).toISOString().slice(0,10);
// Resolve a local wall time from offsets on both sides of a DST transition.
// Repeated times use the earlier occurrence; nonexistent wall times are rejected.
export function localInstant(date:string,time:string,timezone:string):number{
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||!clock(time)&&time!=='24:00')throw new AppError('운영 날짜·시각을 확인해 주세요.');
 if(time==='24:00'){date=shiftDate(date,1);time='00:00'}
 const target=Date.parse(date+'T'+time+':00Z'),offsets=new Set([-36,-12,0,12,36].map(h=>{const stamp=target+h*3600000;return parts(stamp,timezone).stamp-stamp}));
 const candidates=[...offsets].map(offset=>target-offset).filter(stamp=>{const p=parts(stamp,timezone);return p.date===date&&p.time===time}).sort((a,b)=>a-b);
 if(!candidates.length)throw new AppError('현지 시간대에서 존재하지 않는 운영 시각입니다. 날짜·시간을 재검토해 주세요.',409);return candidates[0];
}
export function bookingWindow(product:{timezone?:string;bookingRules?:BookingRules},date:string,start='24:00',now=Date.now()){
 const timezone=productTimezone(product.timezone),rules=normalizeBookingRules(product.bookingRules),serviceStartsAt=localInstant(date,start,timezone),cutoffAt=rules.cutoff.mode==='DAYS_BEFORE'?Math.min(serviceStartsAt,localInstant(shiftDate(date,-rules.cutoff.days),rules.cutoff.time,timezone)):serviceStartsAt;
 return {timezone,serviceStartsAt,cutoffAt,open:now<cutoffAt,bookingRules:rules};
}
export function assertBookingWindow(product:{timezone?:string;bookingRules?:BookingRules},date:string,start='24:00',now=Date.now()){
 const result=bookingWindow(product,date,start,now);if(!result.open)throw new AppError('상품의 현지 시간 기준 예약 접수가 마감되었습니다.',409);return result;
}
export function cancellationEstimate(policy:BookingRules['cancellation'],date:string,timezone:string,now=Date.now()){
 if(policy.mode==='MANUAL')return {feePercent:null,cutoffs:[]};const cutoffs=policy.tiers.map(t=>({...t,at:localInstant(shiftDate(date,-t.daysBefore),t.time,timezone)}));return {feePercent:cutoffs.find(t=>now<t.at)?.feePercent??policy.lateFeePercent,cutoffs};
}
