import {env}from'cloudflare:workers';
import {AppError,digest}from'./booking-logic';
import {authorizedBatch,type AuthorizationGuard}from'./authorization-transaction';
import {readVehicleTargetProducts,vehicleProductKey,type VehicleProductRef}from'./transfer-vehicle-products';
import {transferSource}from'./transfer-rule-source';
import {applyVehicleChange,normalizeVehicleChange,vehicleCountry,vehicleId,vehicleVersion,externalVehicleCode,vehicleTarget,vehicleMappingReady,type VehicleDocument,type VehicleMapping,type VehicleChannel}from'./transfer-vehicle-core';
const db=()=>{if(!env.DB)throw new AppError('Database unavailable.',503);return env.DB};
const canonical=(v:any):any=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const guard=(authorization:AuthorizationGuard)=>{if(!authorization?.sql)throw new AppError('VM_SCOPE',403);return authorization};
async function sources(authorization:AuthorizationGuard,extraRefs:VehicleProductRef[]=[]){
 const auth=guard(authorization),state=await db().prepare("SELECT COALESCE((SELECT revision FROM commerce_state WHERE id='global'),0) AS revision,(SELECT document FROM transfer_vehicle_state WHERE id='global') AS document").first<any>();
 const transfer=await transferSource(),document=(state.document?JSON.parse(state.document):{channels:[],mappings:[]}) as VehicleDocument;
 const products=await readVehicleTargetProducts([...transfer.document.bindings,...document.mappings,...extraRefs]);
 const final=await db().prepare("SELECT (SELECT json_group_array(json_object('id',id,'code',code,'name',name,'status',status,'revision',revision)) FROM partner_agencies) AS agencies WHERE COALESCE((SELECT revision FROM commerce_state WHERE id='global'),0)=? AND ("+auth.sql+')').bind(state.revision,...auth.args).first<any>();
 if(!final||transfer.revision!==state.revision)throw new AppError('VM_CHANGED',409);
 return{revision:state.revision,document,products,transfer:transfer.document,agencies:JSON.parse(final.agencies??'[]') as any[]};
}
type Sources=Awaited<ReturnType<typeof sources>>;
function target(s:Sources,m:VehicleMapping){const product=s.products.get(vehicleProductKey(m));if(!product)throw new AppError('VM_TARGET',409);return vehicleTarget(product,m.optionId,s.transfer)}
function mappingView(s:Sources,m:VehicleMapping){const channel=s.document.channels.find(c=>c.id===m.channelId),agency=s.agencies.find(a=>a.id===channel?.agencyId);let sku=null;try{sku=target(s,m)}catch{}return{...m,target:sku,readiness:vehicleMappingReady(channel,agency,m,sku),providerConnected:false}}
function requiredAgency(s:Sources,channel:VehicleChannel,active:boolean){const agency=s.agencies.find(a=>a.id===channel.agencyId);if(!agency||active&&agency.status!=='APPROVED')throw new AppError('VM_AGENCY',409);return agency}
function validate(s:Sources,kind:'CHANNEL'|'MAPPING',value:any,onlyDisabling=false){
 if(kind==='CHANNEL')return requiredAgency(s,value,value.status==='ACTIVE');
 const channel=s.document.channels.find(c=>c.id===value.channelId);if(!channel)throw new AppError('VM_CHANNEL',409);
 const agency=requiredAgency(s,channel,!onlyDisabling&&value.status==='ACTIVE');
 if(!onlyDisabling){if(value.status==='ACTIVE'&&channel.status!=='ACTIVE')throw new AppError('VM_CHANNEL_INACTIVE',409);target(s,value)}return agency;
}
export async function readTransferVehicles(params:URLSearchParams,actor:string,authorization:AuthorizationGuard){
 const allowed=['mode','channelId','country','q','status','cursor','id','kind'];if([...params.keys()].some(k=>!allowed.includes(k))||[...new Set(params.keys())].some(k=>params.getAll(k).length!==1))throw new AppError('VM_INPUT');
 const mode=params.get('mode')??'list';if(!['list','choices','resolve','history'].includes(mode))throw new AppError('VM_INPUT');
 const s=await sources(authorization);
 if(mode==='choices'){
  const targets=[];for(const b of s.transfer.bindings){const product=s.products.get(vehicleProductKey(b));if(!product)continue;try{targets.push(vehicleTarget(product,b.optionId,s.transfer))}catch{}}
  return{viewerSubject:actor,revision:s.revision,agencies:s.agencies.map(a=>({id:a.id,code:a.code,name:a.name,status:a.status})),targets};
 }
 if(mode==='history'){
  const id=vehicleId(params.get('id')),kind=params.get('kind');if(kind!=='CHANNEL'&&kind!=='MAPPING')throw new AppError('VM_INPUT');const auth=guard(authorization);
  const history=await db().prepare('SELECT revision,operation,actor,reason,before_json,after_json,created_at FROM transfer_vehicle_events WHERE entity_kind=? AND entity_id=? AND ('+auth.sql+') ORDER BY revision DESC LIMIT 50').bind(kind,id,...auth.args).all<any>();
  return{viewerSubject:actor,revision:s.revision,history:history.results.map(e=>({revision:e.revision,operation:e.operation,actor:e.actor,reason:e.reason,before:JSON.parse(e.before_json),after:JSON.parse(e.after_json),createdAt:e.created_at}))};
 }
 const channelId=params.has('channelId')?vehicleId(params.get('channelId')):'',country=params.has('country')?vehicleCountry(params.get('country')):'',q=params.get('q')??'',status=params.get('status')??'';
 if(q.length>120||status&&!['ACTIVE','INACTIVE'].includes(status))throw new AppError('VM_INPUT');
 const channels=s.document.channels.map(c=>({...c,agencyName:s.agencies.find(a=>a.id===c.agencyId)?.name??'',agencyStatus:s.agencies.find(a=>a.id===c.agencyId)?.status??'MISSING',providerConnected:false}));
 if(mode==='resolve'){
  if(!channelId||!country)throw new AppError('VM_INPUT');const code=externalVehicleCode(q),mapping=s.document.mappings.find(m=>m.channelId===channelId&&m.country===country&&m.externalModelCode===code);if(!mapping)throw new AppError('VM_NOT_FOUND',404);const view=mappingView(s,mapping);if(view.readiness!=='READY')throw new AppError(view.readiness,409);return{viewerSubject:actor,revision:s.revision,mapping:view,providerConnected:false};
 }
 let rows=s.document.mappings.filter(m=>(!channelId||m.channelId===channelId)&&(!country||m.country===country)&&(!status||m.status===status)&&(!q||[m.externalModelCode,m.externalModelName,m.productId,m.optionId].some(v=>v.toLocaleLowerCase().includes(q.toLocaleLowerCase()))));rows.sort((a,b)=>a.id.localeCompare(b.id,'en'));
 const total=rows.length,cursor=params.get('cursor');if(cursor){vehicleId(cursor);rows=rows.filter(m=>m.id.localeCompare(cursor,'en')>0)}const page=rows.slice(0,100);
 return{viewerSubject:actor,revision:s.revision,channels,mappings:page.map(m=>mappingView(s,m)),total,nextCursor:rows.length>100?page.at(-1)!.id:null};
}
export async function editTransferVehicles(input:any,actor:string,authorization:AuthorizationGuard){
 const auth=guard(authorization),change=normalizeVehicleChange(input),expected=vehicleVersion(input.revision),phase=input.phase;
 if(phase!=='PREVIEW'&&phase!=='APPLY')throw new AppError('VM_INPUT');
 const reason=typeof input.reason==='string'?input.reason.trim():'',key=input.requestKey;
 if(phase==='APPLY'&&(input.reviewed!==true||reason.length<2||reason.length>500||typeof key!=='string'||key.length<8||key.length>100))throw new AppError('VM_REVIEW');
 const fingerprint=await digest(canonical({change,revision:expected,previewHash:input.previewHash??null,reason,reviewed:input.reviewed===true}));
 const replay=async()=>{const row=await db().prepare('SELECT fingerprint,result_json FROM transfer_vehicle_events WHERE actor=? AND request_key=? AND ('+auth.sql+')').bind(actor,key,...auth.args).first<any>();if(!row)return null;if(row.fingerprint!==fingerprint)throw new AppError('VM_KEY',409);return{...JSON.parse(row.result_json),replayed:true}};
 if(phase==='APPLY'){const existing=await replay();if(existing)return existing}
 const s=await sources(auth,change.op==='MAPPING'?[change.value]:[]);if(s.revision!==expected)throw new AppError('VM_CHANGED',409);
 const next=applyVehicleChange(s.document,change),candidate={...s,document:next.document},agency=validate(candidate,next.kind,next.after,change.op==='STATUS'&&change.status==='INACTIVE'),previewHash=await digest(canonical({revision:expected,change,before:next.before,after:next.after,agency:{id:agency.id,revision:agency.revision,status:agency.status}}));
 const readiness=next.kind==='MAPPING'?mappingView(candidate,next.after).readiness:next.after.status==='ACTIVE'?'READY':'VM_CHANNEL_INACTIVE';
 if(phase==='PREVIEW')return{preview:{revision:expected,kind:next.kind,before:next.before,after:next.after,agencyName:agency.name,readiness,previewHash,providerConnected:false}};
 if(input.previewHash!==previewHash)throw new AppError('VM_CHANGED',409);
 const revision=expected+1,result={revision,kind:next.kind,id:next.after.id},id=crypto.randomUUID(),marker=crypto.randomUUID(),now=Date.now();
 try{await authorizedBatch(db(),[
  db().prepare("INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN COALESCE((SELECT revision FROM commerce_state WHERE id='global'),0)=? AND EXISTS(SELECT 1 FROM partner_agencies WHERE id=? AND revision=? AND status=?) THEN 1 ELSE 0 END").bind(marker,expected,agency.id,agency.revision,agency.status),
  db().prepare("INSERT INTO transfer_vehicle_state(id,revision,document,updated_at) VALUES('global',?,?,?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,document=excluded.document,updated_at=excluded.updated_at").bind(revision,JSON.stringify(next.document),now),
  db().prepare('INSERT INTO transfer_vehicle_events(id,actor,request_key,fingerprint,revision,operation,entity_kind,entity_id,reason,before_json,after_json,result_json,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(id,actor,key,fingerprint,revision,change.op,next.kind,next.after.id,reason,JSON.stringify(next.before),JSON.stringify(next.after),JSON.stringify(result),now),
  db().prepare("INSERT INTO commerce_state(id,revision) VALUES('global',?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision").bind(revision),
  db().prepare('INSERT INTO commerce_audit(id,actor,operation,summary,created_at) VALUES(?,?,?,?,?)').bind(id,actor,'vehicle-mapping:'+change.op,reason,now),
  db().prepare('DELETE FROM mutation_guards WHERE id=?').bind(marker)
 ],auth)}catch(e){const existing=await replay();if(existing)return existing;if(String(e).includes('mutation_guard_valid'))throw new AppError('VM_CHANGED',409);throw e}
 return result;
}
