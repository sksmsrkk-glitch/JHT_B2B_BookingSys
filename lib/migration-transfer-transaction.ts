import {env} from 'cloudflare:workers';
import {AppError,digest} from './booking-logic';
import {transferSource} from './transfer-rule-source';
import {transferImportAfter,transferImportBefore,type TransferImportSource,type TransferImportPlan} from './migration-transfers';
export async function transferImportSource():Promise<TransferImportSource>{
 const {document}=await transferSource(),refs=await env.DB!.prepare("SELECT external_key AS externalKey,target_id AS targetId FROM migration_references WHERE source='BOOKINGMETA' AND entity='transfer-rule'").all<{externalKey:string;targetId:string}>();return {document,references:refs.results};
}
export async function transferMigrationState(plan:TransferImportPlan|undefined,rollback=false){
 if(!plan)return null;const {document}=await transferSource();let next;
 if(rollback){next=transferImportBefore(document,plan);if(await digest(next)!==plan.baseHash)throw new AppError('Transfer rules cannot be safely restored. Current data is retained.',409);}
 else{if(await digest(document)!==plan.baseHash)throw new AppError('Transfer rules changed after CSV validation. Validate again.',409);try{next=transferImportAfter(document,plan);}catch(e:any){throw new AppError(e.message,409);}}
 return next;
}
export function transferMigrationStatements(document:any,plan:TransferImportPlan|undefined,operation:'IMPORT'|'ROLLBACK',revision:number,actor:string,jobId:string,fingerprint:string,now:number,guard:string,args:any[]){
 if(!plan||!document)return [];const delta={rules:plan.newRules,bindings:plan.bindings},empty={rules:[],bindings:[]};
 return [env.DB!.prepare("INSERT INTO transfer_rule_state(id,revision,document,updated_at) SELECT 'global',?,?,? WHERE "+guard+" ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,document=excluded.document,updated_at=excluded.updated_at").bind(revision,JSON.stringify(document),now,...args),env.DB!.prepare('INSERT INTO transfer_rule_events(id,actor,request_key,fingerprint,revision,operation,reason,before_json,after_json,created_at) SELECT ?,?,?,?,?,?,?,?,?,? WHERE '+guard).bind(crypto.randomUUID(),actor,'migration:'+jobId+':'+operation,fingerprint,revision,operation,'CSV '+operation.toLowerCase()+' '+jobId,JSON.stringify(operation==='IMPORT'?empty:delta),JSON.stringify(operation==='IMPORT'?delta:empty),now,...args)];
}
