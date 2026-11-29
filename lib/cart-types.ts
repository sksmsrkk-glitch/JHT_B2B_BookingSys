import {AppError,clean} from './booking-logic';
import {normalizeBookingRequirements,travelerFieldDefinitions,orderFieldDefinitions,hasBookingIntake} from './booking-requirements';
import {selectionFromSnapshot} from './change-request-types';
export const CART_TTL=30*86400000;
export type CartLine={key:string;snapshot:any;bookingAnswers?:any};
export type CartDocument={lines:CartLine[];contact:{contactName:string;contactEmail:string;partnerReference:string;note:string}};
export const emptyCart=():CartDocument=>({lines:[],contact:{contactName:'',contactEmail:'',partnerReference:'',note:''}});
export function cartKey(v:any){if(typeof v!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(v))throw new AppError('주문함 항목 키를 확인해 주세요.');return v;}
export function cartRevision(v:any){if(!Number.isSafeInteger(v)||v<0)throw new AppError('주문함 버전을 확인해 주세요.');return v;}
export const cartSignature=(lines:CartLine[])=>JSON.stringify(lines.map(l=>({key:l.key,selection:selectionFromSnapshot(l.snapshot),commerceRevision:l.snapshot.commerceRevision,total:l.snapshot.total,bookingRequirements:l.snapshot.bookingRequirements??null,operations:l.snapshot.operations??null})));
export function cartSnapshot(s:any,quotedAt=Date.now(),quoteExpiresAt=0){return {product:{id:s.product.id,title:s.product.title,unit:s.product.unit,currency:s.product.currency},serviceDate:s.serviceDate,timezone:s.timezone,travelers:s.travelers,quantity:s.quantity,luggage:s.luggage??0,total:s.total,commerceRevision:s.commerceRevision,currency:'KRW',selection:s.selection,stock:s.stock,pricing:s.pricing,...(s.addOns?.length?{addOns:s.addOns,locale:s.locale}:{}),bookingRequirements:s.bookingRequirements,...(s.operations?{operations:s.operations}:{}),lastQuotedAt:quotedAt,lastQuoteExpiresAt:quoteExpiresAt};}
function record(v:any){return !!v&&typeof v==='object'&&!Array.isArray(v);}
function readText(v:any,max:number){if(v===undefined||v===null)return '';if(typeof v!=='string'||v.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v))throw new AppError('입력 초안의 길이와 형식을 확인해 주세요.');return v;}
export function cartContact(v:any){if(!record(v)||Object.keys(v).some(k=>!['contactName','contactEmail','partnerReference','note'].includes(k)))throw new AppError('주문함 연락처 초안을 확인해 주세요.');return {contactName:readText(v.contactName,80),contactEmail:readText(v.contactEmail,160),partnerReference:readText(v.partnerReference,80),note:readText(v.note,1000)};}
// A draft permits incomplete required/date/email values. Final order intake is strict.
export function cartAnswers(value:any,snapshot:any,project=false):any{
 if(value===undefined||value===null)return undefined;const r=normalizeBookingRequirements(snapshot.bookingRequirements);if(!record(value)||JSON.stringify(value).length>60000)throw new AppError('여행자 입력 초안의 크기와 형식을 확인해 주세요.');
 if(!project&&Object.keys(value).some(k=>!['travelers','order','contact'].includes(k)))throw new AppError('예약 입력 초안 항목을 확인해 주세요.');
 const nonempty=(x:any):boolean=>x!==undefined&&x!==null&&x!==''&&(typeof x!=='object'||Object.values(x).some(nonempty));if(!hasBookingIntake(r)){if(!project&&nonempty(value))throw new AppError('이 상품은 여행자 정보를 수집하지 않습니다.');return undefined;}
 const group=(v:any,defs:any[],levels:Record<string,string>)=>{v??={};if(!record(v))throw new AppError('예약 입력 초안의 형식을 확인해 주세요.');const result:Record<string,string>={};for(const [key,raw]of Object.entries(v)){const d=defs.find(d=>d.id===key);if(!d||levels[key]==='NOT_COLLECTED'){if(!project&&nonempty(raw))throw new AppError('수집하지 않는 예약 입력 초안입니다.');continue;}const text=readText(raw,d.max);if(text)result[key]=text;}return result;};
 const raw=value.travelers??[];if(!Array.isArray(raw)||raw.length>100||raw.length>snapshot.travelers)throw new AppError('여행자 입력 초안의 인원 수를 확인해 주세요.');const active=r.travelerMode!=='NONE'&&travelerFieldDefinitions.some(d=>r.travelerFields[d.id]!=='NOT_COLLECTED');if(!active&&!project&&nonempty(raw))throw new AppError('여행자 정보를 수집하지 않습니다.');const travelers=active?raw.map(v=>group(v,travelerFieldDefinitions,r.travelerFields)):[],order=group(value.order,orderFieldDefinitions,r.orderFields);let contact;
 if(r.contactMode==='NONE'){if(!project&&nonempty(value.contact))throw new AppError('현장 연락처를 수집하지 않습니다.');}else if(value.contact!==undefined){if(!record(value.contact)||!project&&Object.keys(value.contact).some(k=>!['name','phone','email'].includes(k)))throw new AppError('현장 연락처 초안을 확인해 주세요.');contact={name:readText(value.contact.name,80),phone:readText(value.contact.phone,80),email:readText(value.contact.email,160)};}
 return {travelers,order,...(contact?{contact}:{})};
}
export function checkedCart(doc:CartDocument){if(doc.lines.length>20)throw new AppError('주문함에는 최대 20개 항목을 담을 수 있습니다.',409);if(new TextEncoder().encode(JSON.stringify(doc)).length>1500000)throw new AppError('주문함 입력이 너무 큽니다. 주문을 나누어 주세요.',413);return doc;}
export function cartFingerprintValue(v:any,depth=0):any{if(depth>6)throw new AppError('주문함 입력 구조를 확인해 주세요.');if(Array.isArray(v))return v.map(x=>cartFingerprintValue(x,depth+1));if(v&&typeof v==='object')return Object.fromEntries(Object.keys(v).sort().map(k=>[k,cartFingerprintValue(v[k],depth+1)]));return v;}
