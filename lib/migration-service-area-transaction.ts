import {AppError,digest} from './booking-logic';
import {serviceAreaDatabase,serviceAreaSource} from './service-area-state';
import {serviceAreaBindingGuard} from './service-area-bindings';
import {serviceAreaImportAfter,serviceAreaImportBefore,serviceAreaImportDelta,type ServiceAreaImportEntity,type ServiceAreaImportPlan,type ServiceAreaImportSource} from './migration-service-areas';
export async function serviceAreaImportSource():Promise<ServiceAreaImportSource>{
 const source=await serviceAreaSource(),references=await serviceAreaDatabase().prepare("SELECT entity,external_key AS externalKey,target_id AS targetId FROM migration_references WHERE source='BOOKINGMETA' AND entity IN('service-city','service-area','service-airport','service-route')").all<{entity:ServiceAreaImportEntity;externalKey:string;targetId:string}>();return {document:source.document,stateRevision:source.stateRevision,references:references.results};
}
export async function serviceAreaMigrationState(plan:ServiceAreaImportPlan|undefined,rollback=false){
 if(!plan)return null;const source=await serviceAreaSource(),expected=plan.baseStateRevision+(rollback?1:0);if(source.stateRevision!==expected)throw new AppError('Service areas changed after CSV validation. Validate again.',409);
 let document;try{document=rollback?serviceAreaImportBefore(source.document,plan):serviceAreaImportAfter(source.document,plan);}catch(error:any){throw new AppError(error.message,409);}
 if(await digest(rollback?document:source.document)!==plan.baseHash)throw new AppError('Service areas cannot be safely restored or applied. Current data is retained.',409);
 return {document,expectedStateRevision:expected,stateRevision:expected+1};
}
/** Append to the existing product import/rollback D1 batch. A late region or binding conflict aborts every prior write. */
export function serviceAreaMigrationStatements(state:Awaited<ReturnType<typeof serviceAreaMigrationState>>,plan:ServiceAreaImportPlan|undefined,operation:'IMPORT'|'ROLLBACK',commerceRevision:number,actor:string,jobId:string,fingerprint:string,now:number,guard:string,args:any[],reason?:string){
 if(!plan||!state)return [];const database=serviceAreaDatabase(),marker=crypto.randomUUID(),eventId=crypto.randomUUID(),binding=serviceAreaBindingGuard(state.document),delta=serviceAreaImportDelta(plan),empty={cities:[],areas:[],airports:[],routes:[],bindings:[]},result={eventId,revision:commerceRevision,stateRevision:state.stateRevision,batchId:jobId,operation};
 return [
  database.prepare("INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN COALESCE((SELECT revision FROM service_area_state WHERE id='global'),0)=? AND "+binding.sql+' THEN 1 ELSE 0 END WHERE '+guard).bind(marker,state.expectedStateRevision,...binding.args,...args),
  database.prepare("INSERT INTO service_area_state(id,revision,document,updated_at) SELECT 'global',?,?,? WHERE "+guard+" ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,document=excluded.document,updated_at=excluded.updated_at").bind(state.stateRevision,JSON.stringify(state.document),now,...args),
  database.prepare('INSERT INTO service_area_events(id,actor,request_key,fingerprint,revision,commerce_revision,operation,target,reason,before_json,after_json,result,created_at) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,? WHERE '+guard).bind(eventId,actor,'migration:'+jobId+':'+operation,fingerprint,state.stateRevision,commerceRevision,operation,JSON.stringify({batchId:jobId}),reason??'CSV import '+jobId,JSON.stringify(operation==='IMPORT'?empty:delta),JSON.stringify(operation==='IMPORT'?delta:empty),JSON.stringify(result),now,...args),
  database.prepare('DELETE FROM mutation_guards WHERE id=? AND '+guard).bind(marker,...args),
 ];
}
