import {captureReferralFromUrl} from './referral-client';
export const money=(n:number,currency='KRW',locale='ko-KR')=>new Intl.NumberFormat(locale,{style:'currency',currency,maximumFractionDigits:['KRW','JPY'].includes(currency)?0:2}).format(n);
export const tomorrow=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(Date.now()+86400000);
export function startingPrice(p:any):number|null{if(!p.sellingModel?.enabled)return p.price;const rates=p.sellingModel.packages.filter((x:any)=>x.enabled).flatMap((x:any)=>x.options.filter((o:any)=>o.enabled).map((o:any)=>o.pricingMode==='PAX'?o.adultPrice:o.unitPrice));return rates.length?Math.min(...rates):null;}
export async function request<T=Record<string,any>>(path:string,body?:unknown,key?:string,subject?:string):Promise<T>{
 if(body&&['/api/quotes','/api/orders/quote','/api/bookings','/api/orders'].includes(path.split('?')[0]))await captureReferralFromUrl();
 const response=await fetch(path,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json',...(key?{'Idempotency-Key':key}:{})}:{}),...(subject?{'X-JHT-Subject':subject}:{})},body:body?JSON.stringify(body):undefined});
 const data:any=await response.json();
 if(!response.ok)throw Object.assign(new Error(data.error??'처리 중 문제가 발생했습니다.'),{status:response.status,issues:data.issues,lineKey:data.lineKey,details:data.details});
 return data as T;
}
