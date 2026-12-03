import {catalog} from './catalog';
import {productTimezone,localDate} from './product-rules';
export type AppErrorDetails={code:'STOCK_CAPACITY_BELOW_USED';date:string;used:number;unitLabel:string};
export class AppError extends Error{constructor(public code:string,public status=400,public details?:AppErrorDetails){super(code)}}
export const clean=(v:unknown,max=200)=>typeof v==='string'?v.trim().slice(0,max):'';
const positive=(v:unknown,max=100)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>0&&v<=max;
export function selection(input:any,now=Date.now(),products=catalog){
 const product=products.find(p=>p.id===input.productId);if(!product)throw new AppError('상품을 찾을 수 없습니다.',404);
 if(product.price===null)throw new AppError('이 상품은 담당자 견적 확인이 필요합니다.');
 const timezone=productTimezone(product.timezone),date=clean(input.serviceDate,10),today=localDate(now,timezone);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||date<today)throw new AppError('서비스 날짜를 다시 확인해 주세요.');
 if(!positive(input.quantity,100)||!positive(input.travelers,100))throw new AppError('수량과 실제 여행자 수를 확인해 주세요.');
 if(product.unit==='PERSON'&&input.quantity!==input.travelers)throw new AppError('인당 상품의 수량과 여행자 수가 일치해야 합니다.');
 if(product.unit!=='PERSON'&&input.travelers>product.maxPeople*input.quantity)throw new AppError('선택한 수량의 승객 정원을 초과했습니다.');
 if(product.unit==='PERSON'&&input.travelers>product.maxPeople)throw new AppError('인원 한도를 초과했습니다.');
 const luggage=Number(input.luggage??0);if(!Number.isSafeInteger(luggage)||luggage<0||luggage>100)throw new AppError('수하물 수량을 확인해 주세요.');
 if(product.unit==='VEHICLE'&&luggage>product.maxLuggage*input.quantity)throw new AppError('차량의 수하물 정원을 초과했습니다.');
 return {product:structuredClone(product),serviceDate:date,quantity:input.quantity,travelers:input.travelers,luggage,currency:'KRW',total:product.price*input.quantity,timezone};
}
export function contact(input:any){
 const contactName=clean(input.contactName,80),contactEmail=clean(input.contactEmail,160).toLowerCase();
 if(!contactName||!/^\S+@\S+\.\S+$/.test(contactEmail))throw new AppError('담당자 이름과 이메일을 확인해 주세요.');
 return {contactName,contactEmail,partnerReference:clean(input.partnerReference,80),note:clean(input.note,1000)};
}
export async function digest(input:unknown){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(input)));return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')}
export function outputText(response:any){return (response.output??[]).filter((x:any)=>x.type==='message').flatMap((x:any)=>x.content??[]).filter((x:any)=>x.type==='output_text').map((x:any)=>x.text).join('\n')}
