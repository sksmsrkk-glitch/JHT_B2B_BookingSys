import {currencyDigits} from './procurement-types';
export async function externalApi(path:string,body?:any,subject?:string):Promise<any>{
 if(body){const r=await fetch('/api/session'),session:any=await r.json();if(!r.ok||!subject||session.user?.id!==subject)throw Error('SIGN_IN_REQUIRED');}
 const r=await fetch(path,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json','X-JHT-Subject':subject!}:undefined,body:body?JSON.stringify(body):undefined}),data:any=await r.json();if(!r.ok)throw Error(data.error||'REQUEST_FAILED');return data;
}
export class ExternalMutationKey{
 private signature='';private key='';
 withKey(body:any){const signature=JSON.stringify(body);if(signature!==this.signature){this.signature=signature;this.key=crypto.randomUUID();}return {...body,requestKey:this.key};}
}
export function externalMoney(value:string|number,currency:string,locale:string){
 if(typeof value==='number'&&!Number.isSafeInteger(value))throw Error('INVALID_SOURCE');const text=String(value);if(!/^-?\d{1,30}$/.test(text)||!Object.hasOwn(currencyDigits,currency))throw Error('INVALID_SOURCE');const amount=BigInt(text),digits=currencyDigits[currency],base=BigInt(10)**BigInt(digits),negative=amount<BigInt(0),absolute=negative?-amount:amount,whole=absolute/base,fraction=(absolute%base).toString().padStart(digits,'0'),formatter=new Intl.NumberFormat(locale,{style:'currency',currency,minimumFractionDigits:digits,maximumFractionDigits:digits}),parts=formatter.formatToParts(negative?(whole===BigInt(0)?-BigInt(1):-whole):whole);
 return parts.map(p=>p.type==='fraction'?fraction:negative&&whole===BigInt(0)&&p.type==='integer'?new Intl.NumberFormat(locale,{useGrouping:false}).format(0):p.value).join('');
}
export const externalKstParts=(now=Date.now())=>{const value=new Date(now+9*3600000).toISOString();return {date:value.slice(0,10),time:value.slice(11,16)};};
export function externalKstTime(date:string,time:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw Error('INVALID_ACCESS_WINDOW');const result=Date.parse(date+'T'+time+':00+09:00');if(!Number.isFinite(result)||externalKstParts(result).date!==date)throw Error('INVALID_ACCESS_WINDOW');return result;}
