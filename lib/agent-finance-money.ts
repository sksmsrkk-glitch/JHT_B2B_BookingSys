import {currencyDigits,convertCost} from './procurement-types';
export const isAgentCash=(effect:string)=>['RECEIPT','REFUND','CASH_IN','CASH_OUT'].includes(effect);
const integer=(v:any,label:string,max=1000000000000,min=0)=>{if(!Number.isSafeInteger(v)||v<min||v>max)throw Error(label+' 금액·정수 범위를 확인해 주세요.');return v as number;};
export type AgentMoney={sourceCurrency:string;sourceMinor:number;fxMicros:number;convertedKrw:number;appliedKrw:number;actualKrw:number|null;fxVarianceKrw:number};
export function agentMoney(input:any):AgentMoney{
 const currency=input.currency;if(typeof currency!=='string'||!Object.hasOwn(currencyDigits,currency))throw Error('지원하는 원본 통화를 선택해 주세요.');
 const sourceMinor=integer(input.sourceAmountMinor??(currency==='KRW'?input.amount:undefined),'원본 통화',1000000000000,1),fxMicros=integer(input.fxMicros??(currency==='KRW'?1000000:undefined),'저장 환율',1000000000000,1);
 if(currency==='KRW'&&fxMicros!==1000000)throw Error('KRW 환율은 1이어야 합니다.');const convertedKrw=convertCost(sourceMinor,currency,fxMicros),cash=isAgentCash(input.effect),appliedKrw=cash?integer(input.actualKrw??(currency==='KRW'?sourceMinor:undefined),'확인된 실제 원화',10000000000,1):integer(convertedKrw,'원화 환산',10000000000,1);
 if(currency==='KRW'&&appliedKrw!==sourceMinor)throw Error('원화 원본 금액과 적용 금액이 다릅니다.');
 if(input.amount!==undefined&&input.amount!==appliedKrw)throw Error('제출한 적용 원화액이 계산·실제 금액과 다릅니다.');
 if(!cash&&input.actualKrw!==undefined)throw Error('비현금 기록에는 실제 입출금액을 지정할 수 없습니다.');
 return {sourceCurrency:currency,sourceMinor,fxMicros,convertedKrw,appliedKrw,actualKrw:cash?appliedKrw:null,fxVarianceKrw:cash?appliedKrw-convertedKrw:0};
}
// Round the aggregate once, then distribute integer remainders by descending fraction.
// Input order must be the server's immutable order-item position; it breaks exact ties.
export function allocateAgentAmount(total:number,weights:number[]):number[]{
 integer(total,'배분 합계');if(!weights.length||weights.length>20)throw Error('배분 대상은 1~20개입니다.');weights.forEach(w=>integer(w,'배분 기준'));const sum=weights.reduce((n,w)=>n+BigInt(w),BigInt('0'));if(sum===BigInt('0'))throw Error('배분 기준 합계가 0입니다. 균등·직접 배분을 선택해 주세요.');
 const rows=weights.map((w,index)=>{const n=BigInt(total)*BigInt(w);return {index,amount:Number(n/sum),remainder:n%sum};}),remaining=total-rows.reduce((n,r)=>n+r.amount,0);
 const ranked=[...rows].sort((a,b)=>a.remainder===b.remainder?a.index-b.index:a.remainder>b.remainder?-1:1);for(let i=0;i<remaining;i++)ranked[i].amount++;
 return rows.map(r=>r.amount);
}
export function allocateAgentConverted(parts:number[],currency:string,fxMicros:number):number[]{
 const total=convertCost(parts.reduce((n,p)=>n+p,0),currency,fxMicros),denominator=BigInt('10')**BigInt(currencyDigits[currency])*BigInt('1000000'),rows=parts.map((p,index)=>{const raw=BigInt(p)*BigInt(fxMicros);return {index,amount:Number(raw/denominator),remainder:raw%denominator};}),remaining=total-rows.reduce((n,r)=>n+r.amount,0),ranked=[...rows].sort((a,b)=>a.remainder===b.remainder?a.index-b.index:a.remainder>b.remainder?-1:1);
 for(let i=0;i<remaining;i++)ranked[i].amount++;return rows.map(r=>r.amount);
}
