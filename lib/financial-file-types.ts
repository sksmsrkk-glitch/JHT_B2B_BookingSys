import {AppError,digest} from './booking-logic';
import {discardBodyReader} from './request-body-discard';
import {productTimezone,localInstant} from './product-rules';
export const financialFileMax=1024*1024;
export const financialFileAccept='.pdf,.jpg,.jpeg,.png,.doc,.docx,.zip,.7z,.xls,.xlsx';
export const financialKinds=['AGENT','SUPPLIER'] as const;
export function financialKind(value:any):'AGENT'|'SUPPLIER'{if(!financialKinds.includes(value))throw new AppError('금융 증빙 대상을 확인해 주세요.');return value;}
export const financialReadPermission=(kind:string)=>kind==='AGENT'?'finance.read':'payables.read';
export const financialWritePermission=(kind:string)=>kind==='AGENT'?'finance.write':'payables.write';
export function financialIds(value:any):string[]{if(value===undefined)return [];if(!Array.isArray(value)||value.length>10||value.some(v=>typeof v!=='string'||!/^[-\w]{1,80}$/.test(v))||new Set(value).size!==value.length)throw new AppError('증빙 파일은 중복 없이 최대10개를 선택해 주세요.');return value;}
export function paymentMoment(input:any,occurredOn:string){const paymentTimezone=productTimezone(input.paymentTimezone??'Asia/Seoul');if(input.occurredTime===undefined||input.occurredTime==='')return {occurredAt:0,paymentTimezone};const time=input.occurredTime;if(typeof time!=='string'||!/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(time))throw new AppError('실제 처리 시각의 시·분·초를 확인해 주세요.');return {occurredAt:localInstant(occurredOn,time.slice(0,5),paymentTimezone)+Number(time.slice(6)||0)*1000,paymentTimezone};}
const office='application/vnd.openxmlformats-officedocument';
export function inspectFinancialFile(bytes:Uint8Array,mime:string,name:string){if(!bytes.length||bytes.length>financialFileMax)throw new AppError('증빙 파일당 최대1,024KB입니다.',413);const header=Array.from(bytes.subarray(0,12)),ascii=String.fromCharCode(...header),ext=name.toLowerCase().split('.').at(-1),ole=[208,207,17,224,161,177,26,225].every((n,i)=>header[i]===n),zip=header[0]===80&&header[1]===75&&[3,5,7].includes(header[2])&&[4,6,8].includes(header[3]);let accepted=false,normalized=mime;
 if(ext==='pdf')accepted=mime==='application/pdf'&&ascii.startsWith('%PDF-')&&new TextDecoder().decode(bytes.subarray(Math.max(0,bytes.length-2048))).includes('%%EOF');
 if(['jpg','jpeg'].includes(ext??'')){normalized='image/jpeg';accepted=['image/jpeg','image/jpg'].includes(mime)&&header[0]===255&&header[1]===216&&header[2]===255;}
 if(ext==='png')accepted=mime==='image/png'&&[137,80,78,71,13,10,26,10].every((n,i)=>header[i]===n);
 if(ext==='doc')accepted=['application/msword','application/octet-stream'].includes(mime)&&ole;
 if(ext==='docx')accepted=[office+'.wordprocessingml.document','application/zip','application/octet-stream'].includes(mime)&&zip;
 if(ext==='xls')accepted=['application/vnd.ms-excel','application/octet-stream'].includes(mime)&&ole;
 if(ext==='xlsx')accepted=[office+'.spreadsheetml.sheet','application/zip','application/octet-stream'].includes(mime)&&zip;
 if(ext==='zip')accepted=['application/zip','application/x-zip-compressed','application/octet-stream'].includes(mime)&&zip;
 if(ext==='7z')accepted=['application/x-7z-compressed','application/octet-stream'].includes(mime)&&[55,122,188,175,39,28].every((n,i)=>header[i]===n);
 if(!accepted||bytes.length<12)throw new AppError('지원하는 증빙 파일의 확장자·형식·내용을 확인해 주세요.');return normalized;}
export async function financialBytes(request:Request){if(Number(request.headers.get('content-length')??0)>financialFileMax)throw new AppError('증빙 파일당 최대1,024KB입니다.',413);if(!request.body)throw new AppError('증빙 파일 본문이 없습니다.');const reader=request.body.getReader(),chunks:Uint8Array[]=[];let size=0;try{while(true){const r=await reader.read();if(r.done)break;size+=r.value.length;if(size>financialFileMax)throw new AppError('증빙 파일당 최대1,024KB입니다.',413);chunks.push(r.value)}}catch(error){await discardBodyReader(reader,65536);throw error}finally{try{reader.releaseLock()}catch{}}const bytes=new Uint8Array(size);let offset=0;for(const b of chunks){bytes.set(b,offset);offset+=b.length}return bytes;}
export const financialHash=async(bytes:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes as Uint8Array<ArrayBuffer>))).map(x=>x.toString(16).padStart(2,'0')).join('');
export const financialFingerprint=(value:any)=>digest(value);
