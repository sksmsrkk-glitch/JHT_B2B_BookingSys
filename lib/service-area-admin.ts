import {AppError,digest} from './booking-logic';
import {authorizedBatch,type AuthorizationGuard} from './authorization-transaction';
import {areaCommand,canonicalAreaValue,planServiceAreaChange} from './service-area-changes';
import {serviceAreaDatabase,serviceAreaSource} from './service-area-state';
import {assertServiceAreaBindings,serviceAreaBindingGuard} from './service-area-bindings';
import {listProducts} from './commerce';
export async function serviceAreaOverview(authorization:AuthorizationGuard){
 const database=serviceAreaDatabase();
 // Read the live authorization and the data in one SQLite snapshot, even after an async role change.
 const results=await authorizedBatch<any>(database,[database.prepare("SELECT COALESCE((SELECT revision FROM commerce_state WHERE id='global'),0) AS revision,COALESCE((SELECT revision FROM service_area_state WHERE id='global'),0) AS state_revision,(SELECT document FROM service_area_state WHERE id='global') AS document"),database.prepare('SELECT id,revision,commerce_revision,operation,target,actor,reason,created_at FROM service_area_events ORDER BY revision DESC LIMIT 50')],authorization),row=results[0].results[0];
 return {revision:row.revision,stateRevision:row.state_revision,document:row.document?JSON.parse(row.document):{cities:[],areas:[],airports:[],routes:[],bindings:[]},events:results[1].results};
}
export async function serviceAreaChoices(authorization:AuthorizationGuard){const products=await listProducts(true),result={products:products.map(p=>({id:p.id,title:p.title,status:p.status,basic:!p.sellingModel?.enabled&&p.unit==='VEHICLE',options:p.sellingModel?.enabled?p.sellingModel.packages.flatMap(k=>k.options.filter(o=>o.pricingMode==='UNIT').map(o=>({id:o.id,name:k.name+' / '+o.name}))):[]}))};await authorizedBatch(serviceAreaDatabase(),[serviceAreaDatabase().prepare('SELECT 1')],authorization);return result;}
export async function serviceAreaEvent(id:string,authorization:AuthorizationGuard){
 if(typeof id!=='string'||!/^[a-zA-Z0-9_-]{8,100}$/.test(id))throw new AppError('AREA_EVENT_NOT_FOUND',404);
 const results=await authorizedBatch<any>(serviceAreaDatabase(),[serviceAreaDatabase().prepare('SELECT * FROM service_area_events WHERE id=?').bind(id)],authorization),event=results[0].results[0];if(!event)throw new AppError('AREA_EVENT_NOT_FOUND',404);return {...event,before:JSON.parse(event.before_json),after:JSON.parse(event.after_json),result:JSON.parse(event.result),before_json:undefined,after_json:undefined,fingerprint:undefined};
}
export async function editServiceAreas(input:any,actor:string,authorization:AuthorizationGuard){
 const command=areaCommand(input),database=serviceAreaDatabase(),fingerprint=await digest(canonicalAreaValue({...command,previewHash:input.previewHash??null,reviewed:input.reviewed===true}));
 const replay=async()=>{if(input.phase!=='APPLY')return null;const result=await authorizedBatch<any>(database,[database.prepare('SELECT fingerprint,result FROM service_area_events WHERE actor=? AND request_key=?').bind(actor,input.requestKey)],authorization),event=result[0].results[0];if(!event)return null;if(event.fingerprint!==fingerprint)throw new AppError('AREA_REQUEST_KEY_CONFLICT',409);return {...JSON.parse(event.result),replayed:true};};
 const already=await replay();if(already)return already;
 const state=await serviceAreaSource();if(state.revision!==command.revision||state.stateRevision!==command.stateRevision)throw new AppError('AREA_CONDITIONS_CHANGED',409);
 const plan=planServiceAreaChange(state.document,command);await assertServiceAreaBindings(plan.document);
 const preview={revision:state.revision,stateRevision:state.stateRevision,op:command.op,target:command.target,before:plan.before,after:plan.after,impact:plan.impact,reason:command.reason},previewHash=await digest(canonicalAreaValue(preview));
 if(input.phase==='PREVIEW'){await authorizedBatch(database,[database.prepare('SELECT 1')],authorization);return {preview:{...preview,previewHash}};}
 if(input.previewHash!==previewHash)throw new AppError('AREA_PREVIEW_CHANGED',409);
 const id=crypto.randomUUID(),marker=crypto.randomUUID(),revision=state.stateRevision+1,commerceRevision=state.revision+1,at=Date.now(),result={eventId:id,revision:commerceRevision,stateRevision:revision},binding=serviceAreaBindingGuard(plan.document);
 try{await authorizedBatch(database,[
  database.prepare("INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN COALESCE((SELECT revision FROM commerce_state WHERE id='global'),0)=? AND COALESCE((SELECT revision FROM service_area_state WHERE id='global'),0)=? AND "+binding.sql+' THEN 1 ELSE 0 END').bind(marker,state.revision,state.stateRevision,...binding.args),
  database.prepare("INSERT INTO service_area_state(id,revision,document,updated_at) VALUES('global',?,?,?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,document=excluded.document,updated_at=excluded.updated_at").bind(revision,JSON.stringify(plan.document),at),
  database.prepare('INSERT INTO service_area_events(id,actor,request_key,fingerprint,revision,commerce_revision,operation,target,reason,before_json,after_json,result,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(id,actor,input.requestKey,fingerprint,revision,commerceRevision,command.op,JSON.stringify(command.target),command.reason,JSON.stringify(plan.before),JSON.stringify(plan.after),JSON.stringify(result),at),
  database.prepare("INSERT INTO commerce_state(id,revision) VALUES('global',?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision").bind(commerceRevision),
  database.prepare('INSERT INTO commerce_audit(id,actor,operation,summary,created_at) VALUES(?,?,?,?,?)').bind(id,actor,'service-area:'+command.op,command.reason,at),
  database.prepare('DELETE FROM mutation_guards WHERE id=?').bind(marker)
 ],authorization);}catch(error){const again=await replay();if(again)return again;const current=await serviceAreaSource();if(current.revision!==state.revision||current.stateRevision!==state.stateRevision)throw new AppError('AREA_CONDITIONS_CHANGED',409);if(String(error).includes('mutation_guard_valid'))throw new AppError('AREA_PRODUCT_BINDING_INVALID',409);throw error;}
 return result;
}
