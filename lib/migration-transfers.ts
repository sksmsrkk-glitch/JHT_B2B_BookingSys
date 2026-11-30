import {digest} from './booking-logic';
import {normalizeTransferRule,type TransferRule,type TransferBinding,type TransferRuleSet,emptyTransferRules} from './transfer-rule-core';

type Row={file:string;record:number;entity:string;v:Record<string,string>};
export type TransferImportSource={document:TransferRuleSet;references:{externalKey:string;targetId:string}[]};
export type TransferImportPlan={baseHash:string;newRules:TransferRule[];bindings:TransferBinding[];review:{rules:{externalId:string;reused:boolean;rule:TransferRule}[];bindings:{productExternalId:string;optionExternalId:string;ruleExternalId:string;productId:string;optionId:string;ruleId:string;productTitle:string;optionName:string;ruleName:string}[]}};
const canonical=(v:any):any=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const value=(v:unknown,label:string)=>{if(typeof v!=='string'||!v.trim()||v.length>200||/[\u0000-\u001f\u007f]/.test(v))throw Error('Check the transfer CSV '+label+'.');return v.trim();};
const number=(v:string,label:string,optional=false)=>{if(v==null||v.trim()===''){if(optional)return 0;throw Error('Transfer CSV requires an explicit '+label+'.');}if(!/^\d+(?:\.\d+)?$/.test(v.trim()))throw Error('Check the transfer CSV decimal '+label+'.');return Number(v);};
const languages=(v:string)=>v?.trim().startsWith('[')?JSON.parse(v):v?.split('|').map(s=>s.trim()).filter(Boolean)??[];
export function transferImportAfter(before:TransferRuleSet,plan:TransferImportPlan):TransferRuleSet{
 const next={rules:[...before.rules,...plan.newRules],bindings:[...before.bindings,...plan.bindings]};
 if(new Set(next.rules.map(r=>r.id)).size!==next.rules.length||new Set(next.bindings.map(b=>JSON.stringify([b.productId,b.optionId]))).size!==next.bindings.length)throw Error('Transfer import references conflict with existing rules or bindings.');
 if(next.rules.length>200||next.bindings.length>1000||new TextEncoder().encode(JSON.stringify(next)).length>1500000)throw Error('The transfer rule set exceeds its size limit.');return next;
}
export function transferImportBefore(current:TransferRuleSet,plan:TransferImportPlan):TransferRuleSet{
 const newIds=new Set(plan.newRules.map(r=>r.id)),links=new Set(plan.bindings.map(b=>JSON.stringify([b.productId,b.optionId])));
 return {rules:current.rules.filter(r=>!newIds.has(r.id)),bindings:current.bindings.filter(b=>!links.has(JSON.stringify([b.productId,b.optionId])))};
}
export async function migrationTransfers(rows:Row[],products:any[],child:(kind:string,pid:string,eid:string)=>string,makeId:(kind:string,key:string)=>Promise<string>,issue:(row:any,message:string,warning?:boolean)=>void,existing:TransferImportSource={document:emptyTransferRules(),references:[]}){
 if(!rows.some(r=>['transfer_rules','transfer_bindings'].includes(r.entity)))return undefined;
 const plan:TransferImportPlan={baseHash:await digest(existing.document),newRules:[],bindings:[],review:{rules:[],bindings:[]}},rules=new Map<string,TransferRule>(),seen=new Set<string>();
 const refs=new Map(existing.references.map(r=>[r.externalKey,r.targetId]));
 const resolve=(ext:string)=>{const staged=rules.get(ext);if(staged)return staged;const id=refs.get(ext),old=existing.document.rules.find(r=>r.id===id);if(!old)throw Error('Transfer rule source ID must be defined in this batch or already imported: '+ext);if(!plan.review.rules.some(r=>r.externalId===ext))plan.review.rules.push({externalId:ext,reused:true,rule:old});return old;};
 const references:any[]=[];
 for(const r of rows.filter(r=>r.entity==='transfer_rules'))try{
  const v=r.v,ext=value(v.externalId,'rule source ID');if(seen.has('rule:'+ext))throw Error('Duplicate transfer rule source ID.');seen.add('rule:'+ext);
  if(v.nightMode==='AMOUNT'&&!v.nightCurrency||['childSeat','placard'].some(p=>v[p+'Mode']==='CHARGE'&&!v[p+'Currency']))throw Error('Charged transfer services require an explicit currency.');
  const id=refs.get(ext)??await makeId('transfer-rule',ext),service=(prefix:string)=>({mode:v[prefix+'Mode'],start:v[prefix+'Start']||(v[prefix+'Mode']==='ALL_DAY'?'00:00':''),end:v[prefix+'End']||(v[prefix+'Mode']==='ALL_DAY'?'23:59':'')}),extra=(prefix:string)=>({mode:v[prefix+'Mode'],max:number(v[prefix+'Max'],prefix+'Max',v[prefix+'Mode']==='UNAVAILABLE'),currency:v[prefix+'Currency']||'KRW',price:number(v[prefix+'Price'],prefix+'Price',v[prefix+'Mode']!=='CHARGE')});
  const rule=normalizeTransferRule({id,name:v.name,status:v.status,service:service('service'),business:service('business'),advanceMinutes:number(v.advanceMinutes,'advanceMinutes'),night:{mode:v.nightMode,start:v.nightStart||(v.nightMode==='NONE'?'00:00':''),end:v.nightEnd||(v.nightMode==='NONE'?'00:00':''),currency:v.nightCurrency||'KRW',value:number(v.nightValue,'nightValue',v.nightMode==='NONE')},cancellation:{mode:v.cancellationMode,minutes:number(v.cancellationMinutes,'cancellationMinutes',v.cancellationMode==='NON_REFUNDABLE')},driverLanguages:languages(v.driverLanguages),schedulingLanguages:languages(v.schedulingLanguages),childSeat:extra('childSeat'),placard:extra('placard')});
  const old=existing.document.rules.find(r=>r.id===id);if(old){if(!refs.has(ext)||JSON.stringify(canonical(rule))!==JSON.stringify(canonical(old)))throw Error('Existing transfer rule differs from the CSV. It will not be overwritten.');}else{if(refs.has(ext))throw Error('Imported transfer rule reference is unavailable. Reconcile it before importing.');plan.newRules.push(rule);references.push({entity:'transfer-rule',externalKey:ext,targetId:id});}
  rules.set(ext,rule);plan.review.rules.push({externalId:ext,reused:!!old,rule});
 }catch(e:any){issue(r,e.message);}
 for(const r of rows.filter(r=>r.entity==='transfer_bindings'))try{
  const v=r.v,p=products.find(p=>p.source.externalId===v.productExternalId);if(!p)throw Error('Transfer binding requires a product in the same batch.');
  const optionExternalId=v.optionExternalId?.trim()??'',optionId=optionExternalId?child('option',v.productExternalId,optionExternalId):'',o=optionId?p.sellingModel?.packages.flatMap((k:any)=>k.options).find((o:any)=>o.id===optionId):null;
  if(optionId?(!p.sellingModel?.enabled||o?.pricingMode!=='UNIT'):(p.sellingModel?.enabled||p.unit!=='VEHICLE'))throw Error('Transfer binding requires a basic VEHICLE product or an explicit unit-priced option.');
  const key=JSON.stringify([p.id,optionId]);if(seen.has('link:'+key))throw Error('Duplicate product/option transfer binding.');seen.add('link:'+key);
  const ext=value(v.ruleExternalId,'linked rule source ID'),rule=resolve(ext),binding={productId:p.id,optionId,ruleId:rule.id};plan.bindings.push(binding);
  plan.review.bindings.push({productExternalId:v.productExternalId,optionExternalId,ruleExternalId:ext,...binding,productTitle:p.title,optionName:o?.name??'',ruleName:rule.name});
  references.push({entity:'transfer-binding',externalKey:JSON.stringify([v.productExternalId,optionExternalId]),targetId:await makeId('transfer-binding',JSON.stringify([v.productExternalId,optionExternalId]))});
  if(rule.status!=='ACTIVE')issue(r,'The imported transfer rule is inactive. Booking remains blocked until the rule is explicitly reviewed and activated.',true);
 }catch(e:any){issue(r,e.message);}
 try{transferImportAfter(existing.document,plan);}catch(e:any){issue({file:'transfer_rules',record:0},e.message);}
 for(const r of plan.newRules)if(!plan.bindings.some(b=>b.ruleId===r.id))issue({file:'transfer_rules',record:0},'Unbound transfer rule is retained without changing any product: '+r.name,true);
 return {plan,references};
}
