import {AppError} from './booking-logic';
import {localInstant,productTimezone,shiftDate} from './product-rules';
export const voucherSources={SYSTEM:'JHT 서비스 이용 코드',PRELOADED:'공급사 사전 매입 티켓',PER_ORDER:'주문별 공급사 원본 파일'} as const;
export const confirmationModes={MANUAL:'운영자 수동 확정',AUTOMATIC:'자동 확정'} as const;
export const redeemMethods={ORDER:'예약 항목당 코드 1개',TRAVELER:'여행자마다 코드 1개'} as const;
export const transferModes={NONE:'픽업 없음',CITY_HOTEL:'시내 호텔 픽업',AREA_HOTEL:'지정 지역 호텔 픽업',MEETING_POINT:'미팅 지점 픽업'} as const;
export const ticketCategories={ADULT:'성인',CHILD:'아동',INFANT:'유아'} as const;
export type TicketCategory=keyof typeof ticketCategories;
export type TicketCounts=Record<TicketCategory,number>;
export type PackageOperations={voucherSource:'SYSTEM'|'PRELOADED'|'PER_ORDER';supplierTemplateId?:string;supplierResourceId?:string;confirmation:keyof typeof confirmationModes;redeemMethod:keyof typeof redeemMethods;validity:{mode:'SERVICE_DATE';fromMinute:number;untilMinute:number}|{mode:'DATE_RANGE';from:string;until:string};transfer:keyof typeof transferModes;transferInstructions:string};
export type FrozenPackageOperations={policy:PackageOperations;validFrom:number;validUntil:number;timezone:string;counts:TicketCounts};
export const emptyTicketCounts=():TicketCounts=>({ADULT:0,CHILD:0,INFANT:0});
export const totalTickets=(c:TicketCounts)=>c.ADULT+c.CHILD+c.INFANT;
const record=(v:any)=>v&&typeof v==='object'&&!Array.isArray(v);
const keys=(v:any,allowed:string[])=>{if(!record(v)||Object.keys(v).some(k=>!allowed.includes(k)))throw new AppError('지원하지 않는 패키지 운영 조건입니다. 원본 매핑을 재검토해 주세요.');};
const date=(v:any)=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
export function normalizePackageOperations(v:any):PackageOperations|undefined{
 if(v===undefined||v===null)return undefined;
 keys(v,['voucherSource','supplierTemplateId','supplierResourceId','confirmation','redeemMethod','validity','transfer','transferInstructions']);
 if(!['SYSTEM','PRELOADED','PER_ORDER'].includes(v.voucherSource))throw new AppError('지원하는 티켓 출처를 선택해 주세요.');
 if(v.voucherSource==='PRELOADED'&&(typeof v.supplierTemplateId!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(v.supplierTemplateId)))throw new AppError('사전 매입 공급사 티켓 템플릿을 선택해 주세요.');
 if(v.voucherSource!=='PRELOADED'&&v.supplierTemplateId!==undefined)throw new AppError('사전 매입 출처만 공급사 티켓 템플릿을 참조합니다.');
 if(v.voucherSource==='PER_ORDER'&&(typeof v.supplierResourceId!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(v.supplierResourceId)))throw new AppError('원본 파일을 제공하는 공급사 상품을 선택해 주세요.');
 if(v.voucherSource!=='PER_ORDER'&&v.supplierResourceId!==undefined)throw new AppError('주문별 원본 출처만 공급사 상품을 참조합니다.');
 if(!Object.hasOwn(confirmationModes,v.confirmation)||!Object.hasOwn(redeemMethods,v.redeemMethod)||!Object.hasOwn(transferModes,v.transfer))throw new AppError('확정 방식·검표 방식·픽업 방식을 선택해 주세요.');
 const a=v.validity;keys(a,a?.mode==='SERVICE_DATE'?['mode','fromMinute','untilMinute']:['mode','from','until']);let validity:PackageOperations['validity'];
 if(a.mode==='SERVICE_DATE'){if(!Number.isSafeInteger(a.fromMinute)||!Number.isSafeInteger(a.untilMinute)||a.fromMinute<0||a.untilMinute>4320||a.untilMinute<=a.fromMinute)throw new AppError('검표 유효 시간은 이용일 00:00 기준 0~4,320분이며 종료가 시작보다 늦어야 합니다.');validity={mode:a.mode,fromMinute:a.fromMinute,untilMinute:a.untilMinute};}
 else if(a.mode==='DATE_RANGE'){if(!date(a.from)||!date(a.until)||a.from>a.until)throw new AppError('검표 유효기간의 시작일·종료일을 확인해 주세요.');validity={mode:a.mode,from:a.from,until:a.until};}
 else throw new AppError('검표 유효기간 방식을 확인해 주세요.');
 if(typeof v.transferInstructions!=='string'||v.transferInstructions.length>1000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v.transferInstructions))throw new AppError('픽업 안내 형식·길이를 확인해 주세요.');const transferInstructions=v.transferInstructions.trim().normalize('NFC');if(v.transfer!=='NONE'&&transferInstructions.length<2)throw new AppError('픽업 범위·장소·확인 방법을 안내에 입력해 주세요.');
 return {voucherSource:v.voucherSource,...(v.voucherSource==='PRELOADED'?{supplierTemplateId:v.supplierTemplateId}:{}),...(v.voucherSource==='PER_ORDER'?{supplierResourceId:v.supplierResourceId}:{}),confirmation:v.confirmation,redeemMethod:v.redeemMethod,validity,transfer:v.transfer,transferInstructions};
}
function minuteInstant(day:string,minute:number,zone:string){const d=shiftDate(day,Math.floor(minute/1440)),m=minute%1440;return localInstant(d,String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'),zone)}
export function operationWindow(policy:PackageOperations,day:string,timezone:string){const zone=productTimezone(timezone),v=policy.validity;if(!date(day))throw new AppError('검표 서비스 날짜를 확인해 주세요.');if(v.mode==='DATE_RANGE'&&(day<v.from||day>v.until))throw new AppError('선택한 서비스 날짜가 패키지 검표 유효기간 밖입니다.',409);const validFrom=v.mode==='SERVICE_DATE'?minuteInstant(day,v.fromMinute,zone):localInstant(v.from,'00:00',zone),validUntil=v.mode==='SERVICE_DATE'?minuteInstant(day,v.untilMinute,zone):localInstant(v.until,'24:00',zone);if(validUntil<=validFrom)throw new AppError('검표 유효 시간대가 올바르지 않습니다.',409);return {validFrom,validUntil,timezone:zone}}
export function operationDateAvailable(policy:PackageOperations|undefined,day:string,zone:string){if(!policy)return true;try{operationWindow(policy,day,zone);return true}catch{return false}}
export function ticketCounts(v:any,allowZero=false):TicketCounts{keys(v,Object.keys(ticketCategories));const c=emptyTicketCounts();for(const k of Object.keys(c) as TicketCategory[]){if(!Number.isSafeInteger(v[k])||v[k]<0||v[k]>100)throw new AppError('성인·아동·유아 검표 수량을 확인해 주세요.');c[k]=v[k]}if(totalTickets(c)>100||!allowZero&&totalTickets(c)<1)throw new AppError('검표 대상은 실제 여행자 1~100명입니다.');return c}
export function freezeOperations(policy:PackageOperations|undefined,snapshot:any):FrozenPackageOperations|undefined{if(!policy)return undefined;const p=normalizePackageOperations(policy)!,s=snapshot.selection,counts=ticketCounts({ADULT:s?.adults??snapshot.travelers,CHILD:s?.children??0,INFANT:s?.infants??0});if(totalTickets(counts)!==snapshot.travelers)throw new AppError('검표 인원과 기록된 실제 여행자 수가 일치하지 않습니다.');return{policy:p,...operationWindow(p,snapshot.serviceDate,snapshot.timezone??'Asia/Seoul'),counts}}
export const defaultPackageOperations=():PackageOperations=>({voucherSource:'SYSTEM',confirmation:'MANUAL',redeemMethod:'ORDER',validity:{mode:'SERVICE_DATE',fromMinute:0,untilMinute:1440},transfer:'NONE',transferInstructions:''});
