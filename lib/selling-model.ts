import {normalizeFareCategories,assertFareInventoryBindings} from './fare-categories';
import {packagePickupField} from './package-pickup';
import {packageServiceDetailsField} from './package-service-details';
import {normalizePackageOperations} from './package-operations';
import {normalizeBookingRules} from './product-rules';
import {normalizeBookingRequirements} from './booking-requirements';
import {AppError,clean} from './booking-logic';
import {minor,major} from './commerce-money';
import type {SellingModel,SaleOption,StockPool,TimeSlot,TourPackage} from './selling-types';
export const optionEntries=(m:SellingModel)=>m.packages.flatMap(pkg=>pkg.options.map(option=>({pkg,option})));
export function minute(value:unknown,end=false){const t=clean(value,5);if(end&&t==='24:00')return 1440;if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(t))throw new AppError('시간은 HH:mm 형식으로 입력해 주세요.');return Number(t.slice(0,2))*60+Number(t.slice(3));}
export function int(v:any,min:number,max:number,label:string){if(typeof v!=='number'||!Number.isSafeInteger(v)||v<min||v>max)throw new AppError(label+' 값을 확인해 주세요.');return v;}
export function id(v:any){const x=clean(v,80);if(!/^[A-Za-z0-9_-]{1,80}$/.test(x))throw new AppError('패키지·옵션·재고·시간대 ID를 확인해 주세요.');return x;}
export function name(v:any,label:string,max=150){const x=clean(v,max);if(!x)throw new AppError(label+' 이름을 입력해 주세요.');return x;}
export function array(v:any,max:number,label:string){if(!Array.isArray(v)||v.length>max)throw new AppError(`${label}: 최대 ${max}개를 사용할 수 있습니다.`);return v;}
export function unique(ids:string[],label:string){if(new Set(ids).size!==ids.length)throw new AppError(label+' ID가 중복됩니다.');}
export function normalizeModel(v:any,currency:string):SellingModel{
 if(!v||typeof v.enabled!=='boolean')throw new AppError('패키지 판매 설정을 확인해 주세요.');
 const pools:StockPool[]=array(v.pools,30,'공유 재고 그룹').map(p=>{
  if(!['DAY','TIME'].includes(p.scope)||!['PERSON','UNIT'].includes(p.unit))throw new AppError('재고 공유 방식과 단위를 확인해 주세요.');
  const slots:TimeSlot[]=array(p.slots,24,'시간대').map(s=>{if(minute(s.start)>=minute(s.end,true))throw new AppError('종료 시간은 시작 시간보다 늦어야 합니다.');return {id:id(s.id),name:name(s.name,'시간대'),start:clean(s.start,5),end:clean(s.end,5),enabled:!!s.enabled};});
  unique(slots.map(s=>s.id),'시간대');if(!slots.length)throw new AppError('재고 그룹에 시간대를 추가해 주세요.');
  return {id:id(p.id),name:name(p.name,'재고 그룹'),scope:p.scope,unit:p.unit,unitLabel:clean(p.unitLabel,20)||(p.unit==='PERSON'?'명':'개'),countInfants:p.countInfants!==false,slots};
 });unique(pools.map(p=>p.id),'재고 그룹');
 const packages:TourPackage[]=array(v.packages,20,'패키지').map(p=>({id:id(p.id),name:name(p.name,'패키지',200),description:clean(p.description,1000),enabled:!!p.enabled,...packageServiceDetailsField(p.serviceDetails),...packagePickupField(p.pickupSettings),...(p.operations===undefined||p.operations===null?{}:{operations:normalizePackageOperations(p.operations)}),options:array(p.options,30,'패키지별 옵션').map(o=>{
  const pool=pools.find(p=>p.id===o.poolId);if(!pool)throw new AppError('옵션에 연결할 재고 그룹을 선택해 주세요.');
  const slotIds=array(o.slotIds,24,'옵션 시간대').map(id);unique(slotIds,'옵션 시간대');if(!slotIds.length||slotIds.some(s=>!pool.slots.some(x=>x.id===s)))throw new AppError('재고 그룹에 속하는 시간대를 선택해 주세요.');
  if(!['PAX','UNIT'].includes(o.pricingMode))throw new AppError('요금 계산 기준을 선택해 주세요.');
  const rate=(n:any)=>major(minor(n,currency),currency),childAllowed=!!o.childAllowed,infantAllowed=!!o.infantAllowed;
  const minPax=int(o.minPax,1,100,'최소 인원'),maxPax=int(o.maxPax,1,100,'최대 인원'),minAdults=int(o.minAdults,0,100,'최소 성인');
  const childMinAge=int(o.childMinAge,1,17,'아동 최소 나이'),childMaxAge=int(o.childMaxAge,1,17,'아동 최대 나이');
  if(minPax>maxPax||minAdults>maxPax||childMinAge>childMaxAge)throw new AppError('인원·나이 범위를 확인해 주세요.');
  if(o.priceConfigured!==undefined&&o.priceConfigured!==false||o.priceConfigured===false&&(o.pricingMode!=='UNIT'||o.enabled||o.unitPrice!==0))throw new AppError('An unconfigured source price must remain disabled until a price is entered.');
  const normalized:SaleOption={id:id(o.id),name:name(o.name,'옵션'),description:clean(o.description,1000),enabled:!!o.enabled,poolId:pool.id,slotIds,pricingMode:o.pricingMode,adultPrice:rate(o.adultPrice??0),childAllowed,childPrice:childAllowed?rate(o.childPrice??0):null,infantAllowed,infantPrice:infantAllowed?rate(o.infantPrice??0):null,unitPrice:rate(o.unitPrice??0),...(o.priceConfigured===false?{priceConfigured:false}:{}),unitsPerBooking:int(o.unitsPerBooking,1,100,'예약 수량당 재고 차감량'),minAdults,minPax,maxPax,childMinAge,childMaxAge,language:clean(o.language,100),pickup:clean(o.pickup,500),...(o.bookingRules?{bookingRules:normalizeBookingRules(o.bookingRules)}:{}),...(o.bookingRequirements?{bookingRequirements:normalizeBookingRequirements(o.bookingRequirements)}:{})};
  const fareCategories=normalizeFareCategories(o.fareCategories,rate);if(fareCategories){if(normalized.pricingMode!=='PAX')throw new AppError('Passenger fare categories require per-person pricing.');assertFareInventoryBindings(fareCategories,normalized,pools);}return {...normalized,...(fareCategories?{fareCategories}:{})};
 })}));unique(packages.map(p=>p.id),'패키지');const opts=optionEntries({enabled:v.enabled,packages,pools});unique(opts.map(x=>x.option.id),'옵션');if(opts.length>100)throw new AppError('상품당 옵션은 최대 100개입니다.');
 if(v.enabled&&!packages.some(p=>p.options.length))throw new AppError('패키지와 옵션을 하나 이상 등록해 주세요.');
 return {enabled:v.enabled,packages,pools};
}
