export const money=(n:number,currency='KRW')=>new Intl.NumberFormat('ko-KR',{style:'currency',currency,maximumFractionDigits:['KRW','JPY'].includes(currency)?0:2}).format(n);
export const tomorrow=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(Date.now()+86400000);
export async function request<T=Record<string,any>>(path:string,body?:unknown,key?:string):Promise<T>{
 const response=await fetch(path,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json',...(key?{'Idempotency-Key':key}:{})}:{},body:body?JSON.stringify(body):undefined});
 const data:any=await response.json();
 if(!response.ok)throw new Error(data.error??'처리 중 문제가 발생했습니다.');
 return data as T;
}
