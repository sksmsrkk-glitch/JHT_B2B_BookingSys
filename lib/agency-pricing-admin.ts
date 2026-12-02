import {env} from 'cloudflare:workers';
import {AppError,clean,digest} from './booking-logic';
import {authorizedBatch,type AuthorizationGuard} from './authorization-transaction';
import {listProducts} from './commerce';
import {agencyPriceSource} from './agency-pricing-source';
import {normalizeProductSale,saleKey} from './agency-sales-core';
import {optionPriceCategories} from './agency-price-categories';
import {normalizeAgencyPrices,normalizePriceGroup,normalizePriceRule,normalizeAdjustment,type AgencyPriceDocument} from './agency-pricing-core';
const db=()=>{if(!env.DB)throw new AppError('데이터베이스 연결이 필요합니다.',503);return env.DB};
const canonical=(v:any):any=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
export async function agencyPriceOverview(){
 const [context,agencies,products,events]=await Promise.all([agencyPriceSource(null),db().prepare('SELECT id,code,name,status FROM partner_agencies ORDER BY name LIMIT 1001').all<any>(),listProducts(true),db().prepare('SELECT id,operation,actor,reason,revision,created_at FROM agency_pricing_events ORDER BY revision DESC LIMIT 80').all<any>()]);
 return {document:context.document,revision:context.revision,agencies:agencies.results.slice(0,1000),agencyTruncated:agencies.results.length>1000,products:products.map(p=>({id:p.id,title:p.title,currency:p.currency??'KRW',status:p.status,packages:p.sellingModel?.packages.map(k=>({id:k.id,name:k.name,options:k.options.map(o=>({id:o.id,name:o.name,pricingMode:o.pricingMode,poolId:o.poolId,...(o.fareCategories?{fareCategories:o.fareCategories.map(f=>({kind:f.kind,enabled:f.enabled}))}:{})}))}))??[],pools:p.sellingModel?.pools.map(p=>({id:p.id,slots:p.slots.map(s=>({id:s.id,name:s.name}))}))??[]})),events:events.results};
}
async function proposal(before:AgencyPriceDocument,input:any){
 const next=structuredClone(before),values=input.values??{};
 if(input.op==='save-group'){
  const group=normalizePriceGroup(values);if(input.moveMembers===true)next.groups=next.groups.map(g=>g.id===group.id?g:{...g,agencyIds:g.agencyIds.filter(a=>!group.agencyIds.includes(a))});next.groups=next.groups.filter(g=>g.id!==group.id);next.groups.push(group);
 }else if(input.op==='copy-group'){
  const old=next.groups.find(g=>g.id===values.fromId);if(!old)throw new AppError('Pricing group not found.',404);const group=normalizePriceGroup({...old,id:values.id,name:values.name,active:false,agencyIds:[]});if(next.groups.some(g=>g.id===group.id))throw new AppError('Duplicate pricing identities.',409);next.groups.push(group);for(const r of before.rules.filter(r=>r.target==='GROUP'&&r.targetId===old.id))next.rules.push({...r,id:'copy_'+await digest([group.id,r.id]),targetId:group.id});
 }else if(input.op==='save-rule'||input.op==='bulk-rules'){
  const raw=input.op==='save-rule'?[values]:values;if(!Array.isArray(raw)||raw.length<1||raw.length>100)throw new AppError('Bulk pricing supports 1 to 100 rules.');const rules=raw.map(normalizePriceRule);
  if(input.replaceMatching===true)for(const r of rules){if(next.rules.some(old=>old.id===r.id))continue;const matches=next.rules.filter(old=>['target','targetId','productId','packageId','optionId','slotId','pax','from','to'].every(k=>(old as any)[k]===(r as any)[k])&&old.weekdays.join(',')===r.weekdays.join(',')).sort((a,b)=>Number(b.active)-Number(a.active));if(matches[0])r.id=matches[0].id;}
  if(new Set(rules.map(r=>r.id)).size!==rules.length)throw new AppError('Duplicate pricing identities.');next.rules=next.rules.filter(r=>!rules.some(n=>n.id===r.id));next.rules.push(...rules);
 }else if(input.op==='remove-rule'){
  if(!next.rules.some(r=>r.id===values.id))throw new AppError('Pricing rule not found.',404);next.rules=next.rules.filter(r=>r.id!==values.id);
 }else if(input.op==='sales-bulk'){
  if(!Array.isArray(values)||!values.length||values.length>1000)throw new AppError('Select 1 to 1,000 product sales changes.');
  const entries=values.map(v=>({...normalizeProductSale({...v,enabled:v?.enabled===null?true:v?.enabled}),enabled:v.enabled}));
  if(new Set(entries.map(saleKey)).size!==entries.length)throw new AppError('Check the product sales policy.');
  const keys=new Set(entries.map(saleKey));next.sales=(next.sales??[]).filter(s=>!keys.has(saleKey(s)));next.sales.push(...entries.filter(s=>s.enabled!==null));
 }else if(input.op==='save-defaults'){
  next.precision=values.precision;next.publicPrecision=values.publicPrecision;next.publicPlan=values.publicPlan===null?null:normalizeAdjustment(values.publicPlan);next.ungroupedPlan=values.ungroupedPlan===null?null:normalizeAdjustment(values.ungroupedPlan);
 }else throw new AppError('Check the pricing operation.');
 if(input.op==='copy-group')next.sales=[...(next.sales??[]),...(before.sales??[]).filter(s=>s.target==='GROUP'&&s.targetId===values.fromId).map(s=>({...s,targetId:values.id}))];
 return normalizeAgencyPrices(next);
}
async function references(document:AgencyPriceDocument,input:any){
 const agencyIds=[...new Set([...document.groups.flatMap(g=>g.agencyIds),...document.rules.filter(r=>r.target==='AGENCY').map(r=>r.targetId),...(document.sales??[]).filter(r=>r.target==='AGENCY').map(r=>r.targetId)])];if(agencyIds.length){const found=await db().prepare('SELECT id FROM partner_agencies WHERE id IN(SELECT value FROM json_each(?))').bind(JSON.stringify(agencyIds)).all<any>();if(found.results.length!==agencyIds.length)throw new AppError('Check the pricing group and members.');}
 if(input.op==='sales-bulk'){const products=new Set((await listProducts(true)).map(p=>p.id));if(input.values.some((v:any)=>!products.has(v.productId)))throw new AppError('Pricing product not found.',404);return;}
 if(!['save-rule','bulk-rules'].includes(input.op))return;
 const rules=(input.op==='save-rule'?[input.values]:input.values).map(normalizePriceRule),products=await listProducts(true);
 for(const r of rules){if(!r.active)continue;const p=products.find(p=>p.id===r.productId);if(!p)throw new AppError('Pricing product not found.',404);if(r.packageId){const k=p.sellingModel?.packages.find(k=>k.id===r.packageId);if(!k)throw new AppError('Check the pricing dates and scope.');if(r.optionId){const o=k.options.find(o=>o.id===r.optionId);if(!o||!optionPriceCategories(o).includes(r.pax))throw new AppError('Check the pricing dates and scope.');if(r.slotId&&!p.sellingModel?.pools.find(p=>p.id===o.poolId)?.slots.some(s=>s.id===r.slotId))throw new AppError('Check the pricing dates and scope.');}}}
}
export async function editAgencyPrices(input:any,actor:string,authorization:AuthorizationGuard){
 const revision=input.revision,phase=input.phase;if(!Number.isSafeInteger(revision)||revision<0||!['PREVIEW','APPLY'].includes(phase))throw new AppError('Check the pricing revision and review.');
 const key=clean(input.requestKey,100),reason=clean(input.reason,1000),fingerprint=await digest(canonical({...input,phase:'APPLY'}));
 const replay=async()=>{if(!key)return null;const previous=await db().prepare('SELECT fingerprint,revision FROM agency_pricing_events WHERE actor=? AND request_key=?').bind(actor,key).first<any>();if(!previous)return null;if(previous.fingerprint!==fingerprint)throw new AppError('The pricing request key was used for different content.',409);return {...await agencyPriceOverview(),replayed:true,appliedRevision:previous.revision};};
 if(phase==='APPLY'){if(key.length<8||reason.length<2||input.reviewed!==true)throw new AppError('Review the pricing change and enter a reason.');const previous=await replay();if(previous)return previous;}
 const source=await agencyPriceSource(null);if(source.revision!==revision)throw new AppError('Pricing changed. Refresh and review again.',409);
 const document=await proposal(source.document,input);await references(document,input);const previewHash=await digest({revision,document}),changed=JSON.stringify(source.document)!==JSON.stringify(document),summary={groups:document.groups.length,rules:document.rules.length,members:document.groups.reduce((n,g)=>n+g.agencyIds.length,0),changed,quotesInvalidated:changed};
 if(phase==='PREVIEW')return {preview:{document,summary,previewHash,revision}};
 if(input.previewHash!==previewHash)throw new AppError('Pricing preview does not match. Review again.',409);if(!changed)return {...await agencyPriceOverview(),changed:false};
 const eventId=crypto.randomUUID(),assertion=crypto.randomUUID(),now=Date.now(),statements=[
  db().prepare("INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN COALESCE((SELECT revision FROM commerce_state WHERE id='global'),0)=? THEN 1 ELSE 0 END").bind(assertion,revision),
  db().prepare("INSERT INTO agency_pricing_state(id,document,revision) VALUES('global',?,?) ON CONFLICT(id) DO UPDATE SET document=excluded.document,revision=excluded.revision").bind(JSON.stringify(document),revision+1),
  db().prepare('INSERT INTO agency_pricing_events(id,actor,request_key,fingerprint,operation,reason,revision,before_json,after_json,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(eventId,actor,key,fingerprint,input.op,reason,revision+1,JSON.stringify(source.document),JSON.stringify(document),now),
  db().prepare('INSERT INTO commerce_audit(id,actor,operation,summary,created_at) VALUES(?,?,?,?,?)').bind(eventId,actor,'agency-pricing:'+input.op,reason,now),
  db().prepare("INSERT INTO commerce_state(id,revision) VALUES('global',?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision").bind(revision+1),db().prepare('DELETE FROM mutation_guards WHERE id=?').bind(assertion)
 ];
 try{await authorizedBatch(db(),statements,authorization)}catch(e){const previous=await replay();if(previous)return previous;if(String(e).includes('mutation_guard_valid'))throw new AppError('Pricing changed. Refresh and review again.',409);throw e;}
 return {...await agencyPriceOverview(),changed:true,appliedRevision:revision+1};
}
