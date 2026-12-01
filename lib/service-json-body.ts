import {AppError} from './booking-logic';
export const ordinaryJsonLimits={bytes:320000,characters:160000} as const;
export const productJsonLimits={bytes:3000000,characters:1200000} as const;
export async function readServiceJsonBody(request:Request,limits:{bytes:number;characters:number}=ordinaryJsonLimits){
 if(Number(request.headers.get('content-length')??0)>limits.bytes){await request.body?.cancel().catch(()=>{});throw new AppError('요청이 너무 큽니다.',413)}
 if(!request.body)return '';
 const reader=request.body.getReader(),decoder=new TextDecoder(),parts:string[]=[];let bytes=0,characters=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>limits.bytes)throw new AppError('요청이 너무 큽니다.',413);const text=decoder.decode(value,{stream:true});characters+=text.length;if(characters>limits.characters)throw new AppError('요청이 너무 큽니다.',413);parts.push(text)}const tail=decoder.decode();characters+=tail.length;if(characters>limits.characters)throw new AppError('요청이 너무 큽니다.',413);parts.push(tail);return parts.join('')}
 catch(error){await reader.cancel().catch(()=>{});throw error}finally{reader.releaseLock()}
}
