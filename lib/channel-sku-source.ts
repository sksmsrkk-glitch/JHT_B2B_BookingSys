import {env} from 'cloudflare:workers';
import {AppError,digest} from './booking-logic';
import {authorizedBatch,type AuthorizationGuard} from './authorization-transaction';
import {agencyPriceSource} from './agency-pricing-source';
import {productSaleAllowed} from './agency-sales-core';
import {channelCanonical,channelId,channelRevision,channelTextValue,normalizeChannelChange,channelIdentity,channelProductChoices,channelTarget,channelReadiness,type ChannelValue,type ChannelSkuValue,type ChannelChange,type ChannelTarget} from './channel-sku-core';
import type {Product} from './catalog';
import {channelProductSources} from './channel-sku-products';

const db=()=>{if(!env.DB)throw new AppError('CM_UNAVAILABLE',503);return env.DB};
const required=(guard:AuthorizationGuard)=>{if(!guard?.sql)throw new AppError('CM_SCOPE',403);return guard};
const tables={CHANNEL:'sales_channels',MAPPING:'channel_sku_mappings'} as const;
export function channelRow(r:any):ChannelValue{return{id:r.id,agencyId:r.agency_id,code:r.code,name:r.name,protocol:r.protocol,status:r.status}}
export function channelSkuRow(r:any):ChannelSkuValue{return{id:r.id,channelId:r.channel_id,externalProductId:r.external_product_id,externalSkuId:r.external_sku_id,label:r.label,productId:r.product_id,packageId:r.package_id,optionId:r.option_id,slotId:r.slot_id,fareId:r.fare_id,status:r.status}}
const view=(kind:ChannelChange['kind'],r:any)=>({...(kind==='CHANNEL'?channelRow(r):channelSkuRow(r)),revision:r.revision,createdAt:r.created_at,updatedAt:r.updated_at});
async function entity(kind:ChannelChange['kind'],id:string){return db().prepare('SELECT * FROM '+tables[kind]+' WHERE id=?').bind(id).first<any>()}
async function agency(id:string){return db().prepare('SELECT id,name,code,status,revision FROM partner_agencies WHERE id=?').bind(id).first<any>()}
async function commerceRevision(){return Number((await db().prepare("SELECT revision FROM commerce_state WHERE id='global'").first<any>())?.revision??0)}
async function assertRead(authorization:AuthorizationGuard,revision?:number){const auth=required(authorization),r=await db().prepare('SELECT 1 AS valid WHERE ('+auth.sql+')'+(revision===undefined?'':" AND COALESCE((SELECT revision FROM commerce_state WHERE id='global'),0)=?")).bind(...auth.args,...(revision===undefined?[]:[revision])).first();if(!r)throw new AppError('CM_CHANGED',409)}
/** Read a stored target only; fallback demo records cannot acquire external identities. */
async function targetSource(value:ChannelSkuValue){
 const source=(await channelProductSources([value.productId],[value])).get(value.productId);if(!source)return{target:null,product:null,productRevision:0,modelRevision:0};let target:ChannelTarget|null=null;try{target=channelTarget(source.product,value)}catch(e){if(!(e instanceof AppError)||e.message!=='CM_TARGET')throw e}return{target,...source};
}
async function mappingView(row:any){
 const mapping=channelSkuRow(row),c=await entity('CHANNEL',mapping.channelId),a=c?await agency(c.agency_id):null,t=await targetSource(mapping),audience=a?await agencyPriceSource(a.id):undefined,saleAllowed=!!a&&productSaleAllowed(audience,mapping.productId);
 return{...view('MAPPING',row),channelName:c?.name??'',channelRevision:c?.revision??0,agencyId:a?.id??'',agencyName:a?.name??'',agencyRevision:a?.revision??0,productRevision:t.productRevision,modelRevision:t.modelRevision,target:t.target,readiness:channelReadiness(c,a,mapping,t.target,saleAllowed),externalTransport:'NOT_CONFIGURED' as const};
}
async function mappingPage(rows:any[]){
 if(!rows.length)return[];const c=await entity('CHANNEL',rows[0].channel_id),a=c?await agency(c.agency_id):null,values=rows.map(channelSkuRow),sources=await channelProductSources(values.map(v=>v.productId),values),audience=a?await agencyPriceSource(a.id):undefined;
 return rows.map((row,i)=>{const mapping=values[i],source=sources.get(mapping.productId);let target:ChannelTarget|null=null;if(source)try{target=channelTarget(source.product,mapping)}catch(e){if(!(e instanceof AppError)||e.message!=='CM_TARGET')throw e}return{...view('MAPPING',row),channelName:c?.name??'',agencyId:a?.id??'',agencyName:a?.name??'',target,readiness:channelReadiness(c,a,mapping,target,!!a&&productSaleAllowed(audience,mapping.productId)),externalTransport:'NOT_CONFIGURED' as const}});
}
export async function resolveChannelSku(channelIdValue:string,externalSkuId:string,externalProductId:string|undefined,authorization:AuthorizationGuard){
 const id=channelId(channelIdValue),sku=channelTextValue(externalSkuId,128),product=externalProductId===undefined?undefined:channelTextValue(externalProductId,128,true),start=await commerceRevision();
 const rows=(await db().prepare('SELECT * FROM channel_sku_mappings WHERE channel_id=? AND external_sku_id=?'+(product===undefined?'':' AND external_product_id=?')+' ORDER BY id LIMIT 2').bind(id,sku,...(product===undefined?[]:[product])).all<any>()).results;
 if(rows.length!==1)throw new AppError(rows.length?'CM_AMBIGUOUS':'CM_NOT_FOUND',rows.length?409:404);
 const row=rows[0],data=await mappingView(row);if(data.readiness!=='CM_VALID')throw new AppError(data.readiness,409);
 const auth=required(authorization),unique='(SELECT COUNT(*) FROM channel_sku_mappings WHERE channel_id=? AND external_sku_id=?'+(product===undefined?'':' AND external_product_id=?')+')=1';
 const final=await db().prepare("SELECT 1 FROM channel_sku_mappings m JOIN sales_channels c ON c.id=m.channel_id JOIN partner_agencies a ON a.id=c.agency_id WHERE m.id=? AND m.revision=? AND m.status='ACTIVE' AND c.id=? AND c.revision=? AND c.status='ACTIVE' AND a.id=? AND a.revision=? AND a.status='APPROVED' AND COALESCE((SELECT revision FROM commerce_state WHERE id='global'),0)=? AND EXISTS(SELECT 1 FROM products WHERE id=? AND revision=?) AND COALESCE((SELECT revision FROM selling_models WHERE product_id=?),0)=? AND "+unique+' AND ('+auth.sql+')').bind(row.id,row.revision,id,data.channelRevision,data.agencyId,data.agencyRevision,start,row.product_id,data.productRevision,row.product_id,data.modelRevision,id,sku,...(product===undefined?[]:[product]),...auth.args).first();
 if(!final)throw new AppError('CM_CHANGED',409);return{mapping:data,channelRevision:data.channelRevision,agencyRevision:data.agencyRevision,commerceRevision:start,canAcceptExternalOrders:false};
}
export async function readChannelSkus(params:URLSearchParams,actor:string,authorization:AuthorizationGuard){
 const allowed=['mode','q','status','channelId','cursor','productId','id','kind','externalSkuId','externalProductId'];if([...params.keys()].some(k=>!allowed.includes(k))||[...new Set(params.keys())].some(k=>params.getAll(k).length!==1))throw new AppError('CM_INPUT');
 const mode=params.get('mode')??'CHANNELS',q=params.get('q')??'',status=params.get('status')??'',cursor=params.get('cursor')??'',keys:Record<string,string[]>={CHANNELS:['q','status','cursor'],MAPPINGS:['channelId','q','status','cursor'],AGENCIES:['q','status','cursor'],PRODUCTS:['q','status','cursor'],TARGET:['productId'],HISTORY:['kind','id','cursor'],RESOLVE:['channelId','externalSkuId','externalProductId']};if(!Object.hasOwn(keys,mode)||[...params.keys()].some(k=>k!=='mode'&&!keys[mode].includes(k)))throw new AppError('CM_INPUT');channelTextValue(q,160,true);const states=mode==='PRODUCTS'?['DRAFT','PUBLISHED','ARCHIVED']:mode==='AGENCIES'?['PENDING','APPROVED','REJECTED','SUSPENDED']:['ACTIVE','INACTIVE'];if(status&&!states.includes(status))throw new AppError('CM_INPUT');if(cursor){if(mode==='HISTORY'){if(!/^[1-9][0-9]{0,15}$/.test(cursor)||!Number.isSafeInteger(Number(cursor)))throw new AppError('CM_INPUT')}else channelId(cursor)}const auth=required(authorization);
 if(mode==='RESOLVE'){const result=await resolveChannelSku(params.get('channelId')??'',params.get('externalSkuId')??'',params.has('externalProductId')?params.get('externalProductId')!:undefined,auth);return{viewerSubject:actor,...result}}
 if(mode==='TARGET'){
  const start=await commerceRevision(),id=channelId(params.get('productId')),source=(await channelProductSources([id])).get(id);if(!source)throw new AppError('CM_TARGET',404);const result=channelProductChoices(source.product);await assertRead(auth,start);return{viewerSubject:actor,product:result};
 }
 if(mode==='HISTORY'){
  const id=channelId(params.get('id')),kind=params.get('kind');if(kind!=='CHANNEL'&&kind!=='MAPPING')throw new AppError('CM_INPUT');const rows=(await db().prepare('SELECT id,kind,entity_id,revision,actor,reason,before_json,after_json,created_at FROM channel_mapping_events WHERE kind=? AND entity_id=? AND (?=\'\' OR revision<?) ORDER BY revision DESC LIMIT 51').bind(kind,id,cursor,Number(cursor)||0).all<any>()).results;
  await assertRead(auth);return{viewerSubject:actor,history:rows.slice(0,50).map(r=>({...r,before:JSON.parse(r.before_json),after:JSON.parse(r.after_json),before_json:undefined,after_json:undefined})),nextCursor:rows.length>50?String(rows[49].revision):null};
 }
 if(!['CHANNELS','MAPPINGS','AGENCIES','PRODUCTS'].includes(mode))throw new AppError('CM_INPUT');
 const where:string[]=[],args:any[]=[];let table:string,columns:string;
 if(mode==='CHANNELS'){table='sales_channels';columns='*';if(q){where.push('(instr(name,?)>0 OR instr(code,?)>0)');args.push(q,q)}}
 else if(mode==='AGENCIES'){table='partner_agencies';columns='id,name,code,status,revision';if(q){where.push('(instr(name,?)>0 OR instr(code,?)>0)');args.push(q,q)}}
 else if(mode==='PRODUCTS'){table='products';where.push("COALESCE(json_extract(document,'$.status'),'PUBLISHED')<>'DELETED'");columns="id,revision,json_extract(document,'$.title') AS title,json_extract(document,'$.status') AS status";if(q){where.push("(instr(json_extract(document,'$.title'),?)>0 OR instr(id,?)>0)");args.push(q,q)}}
 else{table='channel_sku_mappings';columns='*';where.push('channel_id=?');args.push(channelId(params.get('channelId')));if(q){where.push('(instr(external_sku_id,?)>0 OR instr(external_product_id,?)>0 OR instr(label,?)>0)');args.push(q,q,q)}}
 if(status){where.push(mode==='PRODUCTS'?"json_extract(document,'$.status')=?":'status=?');args.push(status)}const filtered=where.length?where.join(' AND '):'1=1';const start=await commerceRevision();
 const [count,page]=await db().batch<any>([db().prepare('SELECT COUNT(*) AS total FROM '+table+' WHERE '+filtered).bind(...args),db().prepare('SELECT '+columns+' FROM '+table+' WHERE '+filtered+' AND id>? ORDER BY id LIMIT 51').bind(...args,cursor)]);
 const rows=page.results.slice(0,50);let items:any[]=rows;if(mode==='CHANNELS'){const agencies=(await db().prepare('SELECT id,name FROM partner_agencies WHERE id IN(SELECT value FROM json_each(?))').bind(JSON.stringify([...new Set(rows.map(r=>r.agency_id))])).all<any>()).results;items=rows.map(r=>({...view('CHANNEL',r),agencyName:agencies.find(a=>a.id===r.agency_id)?.name??'',externalTransport:'NOT_CONFIGURED'}))}if(mode==='MAPPINGS')items=await mappingPage(rows);
 await assertRead(auth,start);return{viewerSubject:actor,mode,channelId:params.get('channelId')??'',items,total:count.results[0].total,nextCursor:page.results.length>50?rows[49].id:null};
}

export async function editChannelSkus(input:any,actor:string,authorization:AuthorizationGuard){
 const change=normalizeChannelChange(input),expected=channelRevision(input.revision),auth=required(authorization);if(input.phase!=='PREVIEW'&&input.phase!=='APPLY')throw new AppError('CM_INPUT');
 const apply=input.phase==='APPLY',key=apply?channelTextValue(input.requestKey,100):'',reason=apply?channelTextValue(input.reason,500):'';if(apply&&(input.reviewed!==true||key.length<8||reason.length<2))throw new AppError('CM_REVIEW');
 const fingerprint=await digest(channelCanonical({change,revision:expected,previewHash:input.previewHash??null,reviewed:input.reviewed===true,reason}));
 const replay=async()=>{const row=await db().prepare('SELECT fingerprint,result_json FROM channel_mapping_events WHERE actor=? AND request_key=? AND ('+auth.sql+')').bind(actor,key,...auth.args).first<any>();if(!row)return null;if(row.fingerprint!==fingerprint)throw new AppError('CM_KEY',409);return{...JSON.parse(row.result_json),replayed:true}};
 if(apply){const old=await replay();if(old)return old}
 const start=await commerceRevision(),row=await entity(change.kind,change.value.id);if((row?.revision??0)!==expected)throw new AppError('CM_CHANGED',409);const before=row?(change.kind==='CHANNEL'?channelRow(row):channelSkuRow(row)):null;channelIdentity(change,before);
 let c:any,a:any,t:Awaited<ReturnType<typeof targetSource>>|null=null,readiness='CM_VALID';
 if(change.kind==='CHANNEL'){c=change.value;a=await agency(c.agencyId);if(!a||c.status==='ACTIVE'&&a.status!=='APPROVED')throw new AppError('CM_AGENCY',409)}
 else{
  c=await entity('CHANNEL',change.value.channelId);if(!c)throw new AppError('CM_CHANNEL_INACTIVE',409);a=await agency(c.agency_id);if(!a)throw new AppError('CM_AGENCY',409);t=await targetSource(change.value);
  const sameTarget=before&&['productId','packageId','optionId','slotId','fareId'].every(k=>(before as any)[k]===(change.value as any)[k]);
  if(!t.target&&!(row&&sameTarget&&change.value.status==='INACTIVE'))throw new AppError('CM_TARGET',409);
  const audience=await agencyPriceSource(a.id);readiness=channelReadiness(c,a,change.value,t.target,productSaleAllowed(audience,change.value.productId));if(change.value.status==='ACTIVE'&&readiness!=='CM_VALID')throw new AppError(readiness,409);
 }
 const previewHash=await digest(channelCanonical({change,before,revision:expected,commerceRevision:start,agency:{id:a.id,revision:a.revision,status:a.status},channelRevision:change.kind==='MAPPING'?c.revision:null,target:t?.target??null,productRevision:t?.productRevision??0,modelRevision:t?.modelRevision??0}));
 await assertRead(auth,start);if(!apply)return{preview:{kind:change.kind,revision:expected,before,after:change.value,agencyName:a.name,target:t?.target??null,readiness,previewHash}};
 if(input.previewHash!==previewHash)throw new AppError('CM_CHANGED',409);
 const now=Date.now(),revision=expected+1,result={kind:change.kind,id:change.value.id,revision,viewerSubject:actor},marker=crypto.randomUUID(),values=change.value;let write:D1PreparedStatement;
 if(change.kind==='CHANNEL'){
  const v=values as ChannelValue;write=row?db().prepare('UPDATE sales_channels SET name=?,protocol=?,status=?,revision=?,updated_at=? WHERE id=? AND revision=?').bind(v.name,v.protocol,v.status,revision,now,v.id,expected):db().prepare('INSERT INTO sales_channels(id,agency_id,code,name,protocol,status,revision,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,1,?,?,?)').bind(v.id,v.agencyId,v.code,v.name,v.protocol,v.status,actor,now,now);
 }else{
  const v=values as ChannelSkuValue;write=row?db().prepare('UPDATE channel_sku_mappings SET label=?,product_id=?,package_id=?,option_id=?,slot_id=?,fare_id=?,status=?,revision=?,updated_at=? WHERE id=? AND revision=?').bind(v.label,v.productId,v.packageId,v.optionId,v.slotId,v.fareId,v.status,revision,now,v.id,expected):db().prepare('INSERT INTO channel_sku_mappings(id,channel_id,external_product_id,external_sku_id,label,product_id,package_id,option_id,slot_id,fare_id,status,revision,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,1,?,?,?)').bind(v.id,v.channelId,v.externalProductId,v.externalSkuId,v.label,v.productId,v.packageId,v.optionId,v.slotId,v.fareId,v.status,actor,now,now);
 }
 const entityGuard=row?'EXISTS(SELECT 1 FROM '+tables[change.kind]+' WHERE id=? AND revision=?)':'NOT EXISTS(SELECT 1 FROM '+tables[change.kind]+' WHERE id=?)',entityArgs=row?[values.id,expected]:[values.id];
 const sourceGuard="COALESCE((SELECT revision FROM commerce_state WHERE id='global'),0)=? AND EXISTS(SELECT 1 FROM partner_agencies WHERE id=? AND revision=? AND status=?) AND "+entityGuard+(change.kind==='MAPPING'?' AND EXISTS(SELECT 1 FROM sales_channels WHERE id=? AND revision=?)':'')+(t?.product?' AND EXISTS(SELECT 1 FROM products WHERE id=? AND revision=?) AND COALESCE((SELECT revision FROM selling_models WHERE product_id=?),0)=?':'');
 const sourceArgs=[start,a.id,a.revision,a.status,...entityArgs,...(change.kind==='MAPPING'?[c.id,c.revision]:[]),...(t?.product?[t.product.id,t.productRevision,t.product.id,t.modelRevision]:[])];
 try{await authorizedBatch(db(),[db().prepare('INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN '+sourceGuard+' THEN 1 ELSE 0 END').bind(marker,...sourceArgs),write,db().prepare('INSERT INTO mutation_guards(id,valid) VALUES(?,CASE WHEN changes()=1 THEN 1 ELSE 0 END)').bind(marker+'-written'),db().prepare('INSERT INTO channel_mapping_events(id,actor,request_key,fingerprint,kind,entity_id,revision,reason,before_json,after_json,result_json,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),actor,key,fingerprint,change.kind,values.id,revision,reason,JSON.stringify(before),JSON.stringify(values),JSON.stringify(result),now),db().prepare('DELETE FROM mutation_guards WHERE id IN (?,?)').bind(marker,marker+'-written')],auth)}catch(e){const recovered=await replay();if(recovered)return recovered;if(String(e).includes('UNIQUE constraint failed'))throw new AppError('CM_DUPLICATE',409);if(String(e).includes('mutation_guard_valid'))throw new AppError('CM_CHANGED',409);throw e}
 return result;
}
