import {AppError} from './booking-logic';
import {normalizeProductType,productTypes} from './product-discovery';

export type ReferencePolicy={enabled:boolean;dateBasis:'BOOKED_AT'|'SERVICE_DATE'};
export type ReferenceItem={kind:'BOOKING'|'ORDER';key:string;serviceDate?:string;productType?:string|null};
export type ReferenceIntent={kind:'SINGLE'|'ORDER';requestKey:string;quoteId:string;fingerprint:string;items:ReferenceItem[]};
export type ReferenceRuleMutation={op:'SAVE';requestKey:string;revision:number;reviewed:true;policy:ReferencePolicy};
export const defaultReferencePolicy:ReferencePolicy={enabled:false,dateBasis:'BOOKED_AT'};
export const referenceSequenceLimit=999_999_999_999;
export const categoryReferencePrefixes={TOUR:'D',ACTIVITY:'E',TICKET:'T',EVENT:'S',FOOD:'F',TRANSFER:'TC',TRANSPORT:'TT',STAY:'H',UNCLASSIFIED:'B'} as const;

function object(v:any,keys:string[]){if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!keys.includes(k)))throw new AppError('NUMBER_INPUT');}
export function referenceText(v:unknown,max:number,required=true){if(typeof v!=='string'||v.length>max||/[\u0000-\u001f\u007f]/.test(v)||v!==v.trim()||required&&!v)throw new AppError('NUMBER_INPUT');return v;}
export function referencePolicy(v:any):ReferencePolicy{object(v,['enabled','dateBasis']);if(typeof v.enabled!=='boolean'||!['BOOKED_AT','SERVICE_DATE'].includes(v.dateBasis))throw new AppError('NUMBER_INPUT');return {enabled:v.enabled,dateBasis:v.dateBasis};}
export function referenceRuleMutation(v:any):ReferenceRuleMutation{object(v,['op','requestKey','revision','reviewed','policy']);if(v.op!=='SAVE'||v.reviewed!==true||!Number.isSafeInteger(v.revision)||v.revision<0)throw new AppError('NUMBER_INPUT');const requestKey=referenceText(v.requestKey,100);if(!/^[A-Za-z0-9_-]{16,100}$/.test(requestKey))throw new AppError('NUMBER_INPUT');return {op:'SAVE',requestKey,revision:v.revision,reviewed:true,policy:referencePolicy(v.policy)};}
export function referenceDate(v:unknown){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v)throw new AppError('NUMBER_DATE');return v;}
export function referenceIssueDate(now=Date.now()){if(!Number.isSafeInteger(now)||now<=0)throw new AppError('NUMBER_DATE');return referenceDate(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(now));}
export function referenceIntent(v:any):ReferenceIntent{
 object(v,['kind','requestKey','quoteId','fingerprint','items']);if(!['SINGLE','ORDER'].includes(v.kind)||!Array.isArray(v.items))throw new AppError('NUMBER_INPUT');const requestKey=referenceText(v.requestKey,100),quoteId=referenceText(v.quoteId,80),fingerprint=referenceText(v.fingerprint,64);if(!/^[a-f0-9]{64}$/.test(fingerprint))throw new AppError('NUMBER_INPUT');
 if(v.kind==='SINGLE'&&(v.items.length!==1||v.items[0]?.kind!=='BOOKING'||v.items[0]?.key!=='single')||v.kind==='ORDER'&&(v.items.length<2||v.items.length>21||v.items[0]?.kind!=='ORDER'||v.items[0]?.key!==''||v.items.slice(1).some((i:any)=>i.kind!=='BOOKING')))throw new AppError('NUMBER_INPUT');
 const seen=new Set<string>(),items=v.items.map((i:any)=>{object(i,['kind','key','serviceDate','productType']);if(!['BOOKING','ORDER'].includes(i.kind))throw new AppError('NUMBER_INPUT');const key=referenceText(i.key,80,i.kind==='BOOKING'),identity=i.kind+':'+key;if(seen.has(identity))throw new AppError('NUMBER_INPUT');seen.add(identity);if(i.kind==='ORDER'){if(i.serviceDate!==undefined||i.productType!==undefined)throw new AppError('NUMBER_INPUT');return {kind:'ORDER' as const,key};}let type;try{type=normalizeProductType(i.productType??'')}catch{throw new AppError('NUMBER_INPUT');}return {kind:'BOOKING' as const,key,serviceDate:referenceDate(i.serviceDate),productType:type};});
 return {kind:v.kind,requestKey,quoteId,fingerprint,items};
}
export function referenceShape(policyValue:unknown,item:ReferenceItem,now=Date.now()){
 const policy=referencePolicy(policyValue),issueDay=referenceIssueDate(now).replaceAll('-',''),configured=policy.enabled&&item.kind==='BOOKING',day=configured&&policy.dateBasis==='SERVICE_DATE'?referenceDate(item.serviceDate).replaceAll('-',''):issueDay;let type;try{type=normalizeProductType(item.productType??'')}catch{throw new AppError('NUMBER_INPUT')}const group=type?productTypes[type]:null,prefix=configured?categoryReferencePrefixes[group??'UNCLASSIFIED']:item.kind==='ORDER'?'JO':'JT';return {base:configured?prefix+day:prefix+'-'+day+'-',width:configured?3:12};
}
export function referencePreview(policyValue:unknown,item:ReferenceItem,now=Date.now()){const s=referenceShape(policyValue,item,now);return renderReference(s.base,1,s.width);}
export function referencePlan(policyValue:unknown,items:ReferenceItem[],now=Date.now()){
 const policy=referencePolicy(policyValue);
 const rows=items.map((item,index)=>({index,entityId:crypto.randomUUID(),kind:item.kind,key:item.key,...referenceShape(policy,item,now)}));
 const counts=new Map<string,number>();for(const r of rows)counts.set(r.base,(counts.get(r.base)??0)+1);const positions=new Map<string,number>();
 return {policy,rows:rows.map(r=>{const offset=(positions.get(r.base)??0)+1;positions.set(r.base,offset);return {...r,offset:offset-counts.get(r.base)!};}),scopes:[...counts].map(([base,count])=>({base,count}))};
}
export function renderReference(base:string,sequence:number,width:number){if(!/^[A-Z]{1,3}-?\d{8}-?$/.test(base)||!Number.isSafeInteger(sequence)||sequence<1||sequence>referenceSequenceLimit||![3,12].includes(width))throw new AppError('NUMBER_INPUT');return base+String(sequence).padStart(width,'0');}
export function referenceMentions(message:string){return [...new Set((message.match(/\b(?:JT-\d{8}-[A-Z0-9]{6,12}|JO-\d{8}-[A-Z0-9]{8,12}|(?:TC|TT|D|E|T|S|F|H|B)\d{11,20})\b/gi)??[]).map(v=>v.toUpperCase()))].slice(0,10);}
