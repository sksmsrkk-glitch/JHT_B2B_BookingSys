import {fareAgeEligible,fareForTraveler} from './fare-categories';
import {normalizePackagePickupAnswers,PackagePickupValidationError,type PackagePickupAnswers} from './package-pickup';
import {AppError} from './booking-logic';
export const requirementLevels=['REQUIRED','OPTIONAL','NOT_COLLECTED'] as const;
export type RequirementLevel=typeof requirementLevels[number];
type FieldDefinition={id:string;label:string;kind:'TEXT'|'EMAIL'|'DATE'|'NUMBER'|'INTEGER'|'BRANCH';max:number};
export const travelerFieldDefinitions:FieldDefinition[]=[
 {id:'nameZh',label:'중문 이름',kind:'TEXT',max:200},{id:'nameEn',label:'영문 이름',kind:'TEXT',max:200},{id:'gender',label:'성별',kind:'TEXT',max:40},{id:'birthDate',label:'생년월일',kind:'DATE',max:10},
 {id:'heightCm',label:'키 (cm)',kind:'NUMBER',max:20},{id:'weightKg',label:'체중 (kg)',kind:'NUMBER',max:20},{id:'identityNumber',label:'신분증 번호',kind:'TEXT',max:100},{id:'passportNumber',label:'여권 번호',kind:'TEXT',max:100},
 {id:'hongKongMacauPermit',label:'홍콩·마카오 통행증',kind:'TEXT',max:100},{id:'taiwanEntryPermit',label:'대만 입국 허가증',kind:'TEXT',max:100},{id:'mobilePhone',label:'휴대전화',kind:'TEXT',max:80},{id:'overseasPhone',label:'해외 연락처',kind:'TEXT',max:80},
 {id:'email',label:'여행자 이메일',kind:'EMAIL',max:160},{id:'wechatId',label:'WeChat ID',kind:'TEXT',max:100},{id:'qq',label:'QQ',kind:'TEXT',max:100},{id:'deliveryAddress',label:'배송 주소',kind:'TEXT',max:1000},
 {id:'specialRequirements',label:'여행자 요청 사항',kind:'TEXT',max:1000},{id:'eyesight',label:'시력',kind:'TEXT',max:80},{id:'shoeSize',label:'신발 크기',kind:'TEXT',max:80},{id:'passportIssuedLocation',label:'여권 발급 지역',kind:'TEXT',max:150},
 {id:'nationality',label:'국적',kind:'TEXT',max:100},{id:'passportIssuedOn',label:'여권 발급일',kind:'DATE',max:10},{id:'passportExpiresOn',label:'여권 만료일',kind:'DATE',max:10},{id:'clothingSize',label:'의류 크기',kind:'TEXT',max:80}
];
export const orderFieldDefinitions:FieldDefinition[]=[
 {id:'flightNumber',label:'항공편명',kind:'TEXT',max:80},{id:'reservationTime',label:'희망 예약 시각',kind:'TEXT',max:80},{id:'flightDepartureTime',label:'항공편 출발 시각',kind:'TEXT',max:80},{id:'flightArrivalTime',label:'항공편 도착 시각',kind:'TEXT',max:80},
 {id:'totalPassengers',label:'총 승객 수',kind:'INTEGER',max:10},{id:'totalBags',label:'총 수하물 수',kind:'INTEGER',max:10},{id:'branch',label:'지점 선택',kind:'BRANCH',max:80},{id:'departureCity',label:'출발 도시',kind:'TEXT',max:150},
 {id:'alternateDate',label:'대체 날짜',kind:'DATE',max:10},{id:'alternateTime',label:'대체 시각',kind:'TEXT',max:80}
];
export type BookingRequirements={travelerMode:'NONE'|'AT_LEAST_ONE'|'EACH';contactMode:'NONE'|'REQUIRED';travelerFields:Record<string,RequirementLevel>;orderFields:Record<string,RequirementLevel>;branches:{id:string;name:string}[]};
export type BookingAnswers={travelers:Record<string,string>[];order:Record<string,string>;contact?:{name:string;phone:string;email:string};pickup?:PackagePickupAnswers};
export type IntakeIssue={scope:'travelers'|'order'|'contact'|'intake'|'pickup';index?:number;field:string;code:'REQUIRED'|'INVALID'|'NOT_COLLECTED'|'COUNT'|'TOO_LARGE'};
export class IntakeValidationError extends AppError{constructor(public issues:IntakeIssue[]){super('여행자·예약 정보의 누락 또는 형식을 확인해 주세요.');}}
function object(v:any){return v&&typeof v==='object'&&!Array.isArray(v)}
function keys(v:any,allowed:string[]){if(!object(v)||Object.keys(v).some(k=>!allowed.includes(k)))throw new AppError('예약 입력 항목의 형식과 매핑을 확인해 주세요.');}
function levels(v:unknown,definitions:FieldDefinition[]){const input=(v??{}) as any;keys(input,definitions.map(d=>d.id));const result:Record<string,RequirementLevel>={};for(const d of definitions){const level=input[d.id]??'NOT_COLLECTED';if(!(requirementLevels as readonly string[]).includes(level))throw new AppError('필수·선택·미수집 상태를 확인해 주세요.');result[d.id]=level}return result;}
export function normalizeBookingRequirements(value?:unknown):BookingRequirements{
 const v=(value??{}) as any;keys(v,['travelerMode','contactMode','travelerFields','orderFields','branches']);const travelerMode=v.travelerMode??'NONE',contactMode=v.contactMode??'NONE';
 if(!['NONE','AT_LEAST_ONE','EACH'].includes(travelerMode)||!['NONE','REQUIRED'].includes(contactMode)||v.branches!==undefined&&!Array.isArray(v.branches)||(v.branches?.length??0)>50)throw new AppError('여행자·연락처 수집 방식과 지점 목록을 확인해 주세요.');
 const seen=new Set<string>(),branches=(v.branches??[]).map((b:any,i:number)=>{if(typeof b==='string')b={id:'branch-'+(i+1),name:b};keys(b,['id','name']);const id=b.id,name=b.name;if(typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(id)||seen.has(id)||typeof name!=='string'||!name.trim()||name.length>150)throw new AppError('지점 ID·이름·중복을 확인해 주세요.');seen.add(id);return {id,name:name.trim()}}),orderFields=levels(v.orderFields,orderFieldDefinitions);
 if(orderFields.branch!=='NOT_COLLECTED'&&!branches.length)throw new AppError('지점을 수집하려면 선택 가능한 지점을 하나 이상 등록해 주세요.');
 return {travelerMode,contactMode,travelerFields:levels(v.travelerFields,travelerFieldDefinitions),orderFields,branches};
}
export function hasBookingIntake(r:BookingRequirements){return r.contactMode==='REQUIRED'||r.travelerMode!=='NONE'&&travelerFieldDefinitions.some(d=>r.travelerFields[d.id]!=='NOT_COLLECTED')||orderFieldDefinitions.some(d=>r.orderFields[d.id]!=='NOT_COLLECTED');}
export function effectiveBookingRequirements(product:{bookingRequirements?:BookingRequirements},option?:{bookingRequirements?:BookingRequirements}){const r=normalizeBookingRequirements(option?.bookingRequirements??product.bookingRequirements);return hasBookingIntake(r)?r:undefined;}
const email=(v:string)=>/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(v);
const date=(v:string)=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const nonempty=(v:any):boolean=>v!==undefined&&v!==null&&v!==''&&(typeof v!=='object'||Object.values(v).some(nonempty));
export function normalizeBookingAnswers(value:unknown,configuration:unknown,travelers:number,serviceDate:string):BookingAnswers|undefined{
 const r=normalizeBookingRequirements(configuration),v=(value??{}) as any;if(!object(v)||Object.keys(v).some(k=>!['travelers','order','contact'].includes(k)))throw new IntakeValidationError([{scope:'intake',field:'',code:'INVALID'}]);
 if(JSON.stringify(v).length>60000)throw new IntakeValidationError([{scope:'intake',field:'',code:'TOO_LARGE'}]);
 if(!hasBookingIntake(r)){if(nonempty(v))throw new IntakeValidationError([{scope:'intake',field:'',code:'NOT_COLLECTED'}]);return undefined;}
 const issues:IntakeIssue[]=[],add=(scope:IntakeIssue['scope'],field:string,code:IntakeIssue['code'],index?:number)=>{if(issues.length<100)issues.push({scope,field,code,...(index===undefined?{}:{index})})};
 const group=(raw:any,definitions:FieldDefinition[],rules:Record<string,RequirementLevel>,scope:'travelers'|'order',index?:number)=>{
  const input=raw??{},result:Record<string,string>={};if(!object(input)){add(scope,'', 'INVALID',index);return result}for(const key of Object.keys(input))if(!definitions.some(d=>d.id===key))add(scope,key,'INVALID',index);
  for(const d of definitions){const level=rules[d.id],raw=input[d.id];if(level==='NOT_COLLECTED'){if(nonempty(raw))add(scope,d.id,'NOT_COLLECTED',index);continue}if(raw===undefined||raw===null||raw===''){if(level==='REQUIRED')add(scope,d.id,'REQUIRED',index);continue}if(typeof raw!=='string'){add(scope,d.id,'INVALID',index);continue}const text=raw.trim();if(!text){if(level==='REQUIRED')add(scope,d.id,'REQUIRED',index);continue}
   const invalid=text.length>d.max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text)||d.kind==='EMAIL'&&!email(text)||d.kind==='DATE'&&!date(text)||d.kind==='NUMBER'&&(!Number.isFinite(Number(text))||Math.abs(Number(text))>1000000)||d.kind==='INTEGER'&&(!/^\d+$/.test(text)||Number(text)>10000)||d.kind==='BRANCH'&&!r.branches.some(b=>b.id===text);
   if(invalid)add(scope,d.id,'INVALID',index);else result[d.id]=text;
  }return result;
 };
 const rawTravelers=v.travelers??[],activeTravelerFields=r.travelerMode!=='NONE'&&travelerFieldDefinitions.some(d=>r.travelerFields[d.id]!=='NOT_COLLECTED');let answers:Record<string,string>[]=[];
 if(!Array.isArray(rawTravelers)||rawTravelers.length>100)add('travelers','','COUNT');else if(!activeTravelerFields){if(nonempty(rawTravelers))add('travelers','','NOT_COLLECTED')}else{
  if(r.travelerMode==='EACH'&&rawTravelers.length!==travelers||r.travelerMode==='AT_LEAST_ONE'&&(rawTravelers.length<1||rawTravelers.length>travelers))add('travelers','','COUNT');
  answers=rawTravelers.slice(0,100).map((guest:any,index:number)=>{const result=group(guest,travelerFieldDefinitions,r.travelerFields,'travelers',index);if(result.birthDate&&result.birthDate>serviceDate)add('travelers','birthDate','INVALID',index);if(result.passportIssuedOn&&result.passportExpiresOn&&result.passportIssuedOn>result.passportExpiresOn)add('travelers','passportExpiresOn','INVALID',index);return result});
 }
 const order=group(v.order,orderFieldDefinitions,r.orderFields,'order');if(order.totalPassengers!==undefined&&Number(order.totalPassengers)!==travelers)add('order','totalPassengers','INVALID');let contact:BookingAnswers['contact'];
 if(r.contactMode==='NONE'){if(nonempty(v.contact))add('contact','','NOT_COLLECTED')}else{const c=v.contact??{};if(!object(c))add('contact','','INVALID');else{for(const key of Object.keys(c))if(!['name','phone','email'].includes(key))add('contact',key,'INVALID');const read=(key:string,max:number,required=false)=>{const raw=c[key];if(raw===undefined||raw===null||raw===''){if(required)add('contact',key,'REQUIRED');return ''}if(typeof raw!=='string'||raw.length>max||/[\r\n\u0000-\u001f\u007f]/.test(raw)){add('contact',key,'INVALID');return ''}const text=raw.trim();if(required&&!text)add('contact',key,'REQUIRED');return text};contact={name:read('name',80,true),phone:read('phone',80,true),email:read('email',160)};if(contact.email&&!email(contact.email))add('contact','email','INVALID')}}
 if(issues.length)throw new IntakeValidationError(issues);return {travelers:answers,order,...(contact?{contact}:{})};
}
export function validateAnswerSelection(answers:BookingAnswers|undefined,snapshot:any){
 if(answers?.order.totalBags!==undefined&&!snapshot.selection&&snapshot.product?.unit==='VEHICLE'&&Number(answers.order.totalBags)!==Number(snapshot.luggage??0))throw new IntakeValidationError([{scope:'order',field:'totalBags',code:'INVALID'}]);return answers;
}

export function normalizeSnapshotBookingAnswers(value:unknown,snapshot:any,travelers=snapshot.travelers,serviceDate=snapshot.serviceDate):BookingAnswers|undefined{
 if(object(value)&&Object.hasOwn(value as object,'pickup')&&JSON.stringify(value).length>60000)throw new IntakeValidationError([{scope:'intake',field:'',code:'TOO_LARGE'}]);
 const ordinary=object(value)?Object.fromEntries(Object.entries(value as Record<string,unknown>).filter(([key])=>key!=='pickup')):value;
 const base=normalizeBookingAnswers(ordinary,snapshot.bookingRequirements,travelers,serviceDate);if(snapshot.selection?.fares&&base?.travelers?.length){const issues:IntakeIssue[]=[];base.travelers.forEach((guest,index)=>{if(guest.birthDate&&!fareAgeEligible(fareForTraveler(snapshot.selection.fares,index).age,guest.birthDate,serviceDate))issues.push({scope:'travelers',field:'birthDate',code:'INVALID',index})});if(issues.length)throw new IntakeValidationError(issues);}let pickup;
 try{pickup=normalizePackagePickupAnswers(object(value)?(value as any).pickup:undefined,snapshot.selection?.pickupSettings)}catch(error){if(error instanceof PackagePickupValidationError)throw new IntakeValidationError(error.issues);throw error}
 return pickup?{...(base??{travelers:[],order:{}}),pickup}:base;
}
