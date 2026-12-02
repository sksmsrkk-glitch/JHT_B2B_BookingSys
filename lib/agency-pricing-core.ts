import {AppError} from './booking-logic';
import {normalizeProductSale,saleKey,type AgencyProductSale} from './agency-sales-core';

export const priceCurrencies:Record<string,number>={KRW:0,USD:2,EUR:2,JPY:0,CNY:2,THB:2,SGD:2,TWD:2,HKD:2};
export const adjustmentKinds=['INCREASE_PERCENT','DECREASE_PERCENT','INCREASE_AMOUNT','DECREASE_AMOUNT'] as const;
export type PriceAdjustment={kind:typeof adjustmentKinds[number];value:number;currency:string};
export type AgencyPriceGroup={id:string;name:string;active:boolean;agencyIds:string[];adjustment:PriceAdjustment};
export type AgencyPriceRule={id:string;target:'GROUP'|'AGENCY'|'PUBLIC';targetId:string;productId:string;packageId:string;optionId:string;slotId:string;pax:'ALL'|'PAX'|'ADULT'|'CHILD'|'SENIOR'|'YOUTH'|'STUDENT'|'INFANT'|'UNIT';from:string;to:string;weekdays:number[];active:boolean;adjustment:PriceAdjustment};
export type AgencyPriceDocument={precision:number|null;publicPrecision:number|null;publicPlan:PriceAdjustment|null;ungroupedPlan:PriceAdjustment|null;groups:AgencyPriceGroup[];rules:AgencyPriceRule[];sales?:AgencyProductSale[]};
export type AgencyPriceContext={document:AgencyPriceDocument;agencyId:string|null;publicOnly:boolean;revision:number;rates:any[];bookingDate:string};
export const defaultAgencyPrices=():AgencyPriceDocument=>({precision:null,publicPrecision:null,publicPlan:null,ungroupedPlan:null,groups:[],rules:[],sales:[]});
const error=(m:string):never=>{throw new AppError(m,400)};
function id(v:unknown,empty=false){if(empty&&(v===undefined||v===''))return '';if(typeof v!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(v))error('Check the pricing identity.');return v as string;}
function flag(v:unknown){if(typeof v!=='boolean')error('Check the pricing status.');return v as boolean;}
function date(v:unknown){if(v===undefined||v==='')return '';if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v)error('Check the pricing dates.');return v as string;}
export function normalizeAdjustment(v:any):PriceAdjustment{
 if(!v||!adjustmentKinds.includes(v.kind)||typeof v.value!=='number'||!Number.isFinite(v.value)||v.value<0||v.value>100000000)error('Check the pricing adjustment.');
 const percent=v.kind.endsWith('PERCENT'),currency=percent?'':v.currency;
 if(!percent&&!Object.hasOwn(priceCurrencies,currency))error('Check the pricing currency.');
 const factor=percent?100:10**priceCurrencies[currency],n=v.value*factor;
 if(!Number.isSafeInteger(Math.round(n))||Math.abs(n-Math.round(n))>0.00001||v.kind==='DECREASE_PERCENT'&&v.value>100||percent&&v.value>100000)error('Check the pricing adjustment.');
 return {kind:v.kind,value:Math.round(n)/factor,currency};
}
export function normalizePriceGroup(v:any):AgencyPriceGroup{
 const name=typeof v?.name==='string'?v.name.trim():'';
 if(name.length<2||name.length>120||/[\u0000-\u001f]/.test(name)||!Array.isArray(v.agencyIds)||v.agencyIds.length>1000)error('Check the pricing group and members.');
 const agencyIds=v.agencyIds.map((x:any)=>id(x)).sort();if(new Set(agencyIds).size!==agencyIds.length)error('Check the pricing group and members.');
 return {id:id(v.id),name,active:flag(v.active),agencyIds,adjustment:normalizeAdjustment(v.adjustment)};
}
export function normalizePriceRule(v:any):AgencyPriceRule{
 if(!v||!['GROUP','AGENCY','PUBLIC'].includes(v.target)||!['ALL','PAX','ADULT','CHILD','SENIOR','YOUTH','STUDENT','INFANT','UNIT'].includes(v.pax))error('Check the pricing rule.');
 const targetId=v.target==='PUBLIC'?'':id(v.targetId),productId=id(v.productId),packageId=id(v.packageId,true),optionId=id(v.optionId,true),slotId=id(v.slotId,true),from=date(v.from),to=date(v.to);
 if((!from)!==(!to)||from&&from>to||optionId&&!packageId||slotId&&!optionId||!Array.isArray(v.weekdays)||v.weekdays.length<1||v.weekdays.some((d:any)=>!Number.isInteger(d)||d<0||d>6)||new Set(v.weekdays).size!==v.weekdays.length)error('Check the pricing dates and scope.');
 return {id:id(v.id),target:v.target,targetId,productId,packageId,optionId,slotId,pax:v.pax,from,to,weekdays:[...v.weekdays].sort(),active:flag(v.active),adjustment:normalizeAdjustment(v.adjustment)};
}
const ruleScope=(r:AgencyPriceRule)=>JSON.stringify([r.target,r.targetId,r.productId,r.packageId,r.optionId,r.slotId,r.pax,!!r.from]);
export function normalizeAgencyPrices(v:any):AgencyPriceDocument{
 if(!v||[v.precision,v.publicPrecision].some(p=>p!==null&&(!Number.isInteger(p)||p<0||p>2))||!Array.isArray(v.groups)||v.groups.length>200||!Array.isArray(v.rules)||v.rules.length>1000)error('Check the pricing configuration.');
 const groups=v.groups.map(normalizePriceGroup) as AgencyPriceGroup[],rules=v.rules.map(normalizePriceRule) as AgencyPriceRule[],members=new Set<string>();
 if(new Set(groups.map(g=>g.id)).size!==groups.length||new Set(groups.map(g=>g.name.toLocaleLowerCase('en-US'))).size!==groups.length||new Set(rules.map(r=>r.id)).size!==rules.length)error('Duplicate pricing identities.');
 for(const g of groups)for(const a of g.agencyIds){if(members.has(a))error('An agency can belong to only one pricing group.');members.add(a);}
 const buckets=new Map<string,AgencyPriceRule[]>(),groupIds=new Set(groups.map(g=>g.id));
 if(v.sales!==undefined&&(!Array.isArray(v.sales)||v.sales.length>3000))error('Check the product sales policy.');
 const sales=(v.sales??[]).map(normalizeProductSale) as AgencyProductSale[];
 if(new Set(sales.map(saleKey)).size!==sales.length||sales.some(s=>s.target==='GROUP'&&!groupIds.has(s.targetId)))error('Check the product sales policy.');
 for(const r of rules){
  if(r.target==='GROUP'&&!groupIds.has(r.targetId))error('Check the pricing rule group.');
  if(r.active){const key=ruleScope(r),bucket=buckets.get(key)??[];bucket.push(r);buckets.set(key,bucket);}
 }
 for(const bucket of buckets.values())for(let weekday=0;weekday<7;weekday++){
  const intervals=bucket.filter(r=>r.weekdays.includes(weekday)).sort((a,b)=>(a.from||'0000-01-01').localeCompare(b.from||'0000-01-01'));
  let until='';for(const r of intervals){const start=r.from||'0000-01-01';if(until&&start<=until)error('Overlapping pricing rules require review.');until=r.to||'9999-12-31';}
 }
 const result={precision:v.precision,publicPrecision:v.publicPrecision,publicPlan:v.publicPlan===null?null:normalizeAdjustment(v.publicPlan),ungroupedPlan:v.ungroupedPlan===null?null:normalizeAdjustment(v.ungroupedPlan),groups:groups.sort((a,b)=>a.id.localeCompare(b.id)),rules:rules.sort((a,b)=>a.id.localeCompare(b.id)),sales:sales.sort((a,b)=>saleKey(a).localeCompare(saleKey(b)))};
 if(new TextEncoder().encode(JSON.stringify(result)).byteLength>500000)error('Pricing configuration is too large.');
 return result;
}
function rounded(n:bigint,d:bigint){if(n<BigInt(0)||d<=BigInt(0))error('Check the pricing calculation.');return (n+d/BigInt(2))/d;}
function micros(currency:string,context:AgencyPriceContext){if(currency==='KRW')return BigInt(1000000);const r=context.rates.find(r=>r.currency===currency);if(!r||typeof r.rate!=='number'||!Number.isFinite(r.rate)||r.rate<=0||context.bookingDate<r.from||context.bookingDate>r.to||!Number.isSafeInteger(Math.round(r.rate*1000000)))throw new AppError('A valid exchange rate is required for agency pricing.',409);return BigInt(Math.round(r.rate*1000000));}
export type AgencyPriceLine={type:string;label:string;count:number;unitPrice:number;total?:number};
export function applyAgencyUnitPricing(context:AgencyPriceContext|undefined,subject:{productId:string;packageId?:string;optionId?:string;slotId?:string;date:string;currency:string},lines:AgencyPriceLine[]){
 if(!Object.hasOwn(priceCurrencies,subject.currency))error('Check the pricing currency.');if(!date(subject.date))error('Check the pricing dates.');const digits=priceCurrencies[subject.currency];
 const group=context&&!context.publicOnly?context.document.groups.find(g=>g.active&&g.agencyIds.includes(context.agencyId??'')):undefined;
 let changed=false;const result=lines.map(line=>{
  if(!Number.isSafeInteger(line.count)||line.count<0||!Number.isFinite(line.unitPrice)||line.unitPrice<0||line.unitPrice>100000000)error('Check the pricing quantity and amount.');
  const rawMinor=line.unitPrice*10**digits;if(Math.abs(rawMinor-Math.round(rawMinor))>0.00001)error('Check the pricing currency.');const base=BigInt(Math.round(rawMinor));
  let adjustment:PriceAdjustment|null=null,source='BASE',ruleId='';
  if(context){
   const rules=context.document.rules.filter(r=>r.active&&r.productId===subject.productId&&(!r.packageId||r.packageId===subject.packageId)&&(!r.optionId||r.optionId===subject.optionId)&&(!r.slotId||r.slotId===subject.slotId)&&(r.pax==='ALL'||r.pax===line.type)&&(!r.from||subject.date>=r.from&&subject.date<=r.to)&&r.weekdays.includes(new Date(subject.date).getUTCDay())&&(r.target==='PUBLIC'||!context.publicOnly&&(r.target==='AGENCY'&&r.targetId===context.agencyId||r.target==='GROUP'&&r.targetId===group?.id)));
   const rank=(r:AgencyPriceRule)=>(r.target==='AGENCY'?300:r.target==='GROUP'?200:0)+(r.optionId?32:r.packageId?16:8)+(r.slotId?4:0)+(r.pax!=='ALL'?2:0)+(r.from?1:0);
   rules.sort((a,b)=>rank(b)-rank(a));
   if(rules.length>1&&rank(rules[0])===rank(rules[1]))throw new AppError('Overlapping pricing rules require review.',409);
   // A group default replaces all public-product plans; an explicit agency or group rule replaces that default.
   const top=rules[0];if(top&&(context.publicOnly||top.target!=='PUBLIC'||!group&&!context.document.ungroupedPlan)){adjustment=top.adjustment;source=top.target;ruleId=top.id;}
   else if(group){adjustment=group.adjustment;source='GROUP';ruleId=group.id;}
   else if(!context.publicOnly&&context.document.ungroupedPlan){adjustment=context.document.ungroupedPlan;source='UNGROUPED';}
   else {adjustment=context.document.publicPlan;source=adjustment?'PUBLIC':'BASE';}
  }
  let numerator=base,denominator=BigInt(1);
  if(adjustment){
   const decrease=adjustment.kind.startsWith('DECREASE');
   if(adjustment.kind.endsWith('PERCENT')){denominator=BigInt(10000);numerator=base*(denominator+(decrease?-BigInt(1):BigInt(1))*BigInt(Math.round(adjustment.value*100)));}
   else {let amount=BigInt(Math.round(adjustment.value*10**priceCurrencies[adjustment.currency]));if(adjustment.currency!==subject.currency){amount*=micros(adjustment.currency,context!)*BigInt(10)**BigInt(digits);denominator=BigInt(10)**BigInt(priceCurrencies[adjustment.currency])*micros(subject.currency,context!);}numerator=base*denominator+(decrease?-amount:amount);if(numerator<BigInt(0))numerator=BigInt(0);}
  }
  const precision=context?.publicOnly?context.document.publicPrecision:context?.document.precision,quantum=BigInt(10)**BigInt(Math.max(0,digits-(precision??digits))),current=rounded(numerator,denominator*quantum)*quantum;
  const total=current*BigInt(line.count);if(current>BigInt(100000000*10**digits)||total>BigInt(Number.MAX_SAFE_INTEGER))error('Agency price exceeds the allowed amount.');
  const applied=!!adjustment||current!==base;changed=changed||applied;
  return {...line,unitPrice:Number(current)/10**digits,total:Number(total)/10**digits,...(applied?{baseUnitPrice:line.unitPrice,agencyPrice:{source,ruleId,adjustment,precision:Math.min(digits,precision??digits)}}:{})};
 });
 const gross=result.reduce((n,l)=>n+Math.round(l.total*10**digits),0),baseGross=lines.reduce((n,l)=>n+Math.round(l.unitPrice*10**digits)*l.count,0);if(!Number.isSafeInteger(gross)||!Number.isSafeInteger(baseGross))error('Agency price exceeds the allowed amount.');
 return {lines:result,grossMinor:gross,agencyPricing:changed?{baseGross:baseGross/10**digits,adjustment:(gross-baseGross)/10**digits,revision:context?.revision??0,rounding:'HALF_UP_PER_UNIT',precision:Math.min(digits,(context?.publicOnly?context.document.publicPrecision:context?.document.precision)??digits)}:null};
}
