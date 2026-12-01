import {AppError,digest} from './booking-logic';
import {authorizedBatch,type AuthorizationGuard} from './authorization-transaction';
import {defaultReferencePolicy,referenceIntent,referencePlan,referencePolicy,referenceText,type ReferenceIntent} from './reference-number-core';

export type AllocatedReference={id:string;kind:'BOOKING'|'ORDER';key:string;reference:string;sequence:number;base:string;ruleRevision:number};
export type ReferenceAllocation={id:string;references:AllocatedReference[];replayed:boolean};

export async function readReferencePolicy(database:D1Database){
 const row=await database.prepare("SELECT revision,document,updated_by,updated_at FROM reference_rules WHERE id='global'").first<any>();
 if(!row)return {revision:0,policy:{...defaultReferencePolicy},updatedAt:null as number|null,updatedBy:''};
 try{if(!Number.isSafeInteger(row.revision)||row.revision<1)throw Error();return {revision:row.revision,policy:referencePolicy(JSON.parse(row.document)),updatedAt:row.updated_at as number|null,updatedBy:row.updated_by as string};}catch{throw new AppError('NUMBER_STORAGE',503);}
}

async function lookup(database:D1Database,actor:string,intent:ReferenceIntent,fingerprint:string,guard:AuthorizationGuard):Promise<ReferenceAllocation|null>{
 const where='actor=? AND kind=? AND (request_key=? OR quote_id=?)',args=[actor,intent.kind,intent.requestKey,intent.quoteId];
 const rows=await database.batch<any>([
  database.prepare('SELECT 1 allowed WHERE '+guard.sql).bind(...guard.args),
  database.prepare('SELECT id,quote_id,fingerprint FROM reference_operations WHERE '+where+' LIMIT 2').bind(...args),
  database.prepare('SELECT entity_id,kind,line_key,reference,sequence,base,rule_revision FROM reference_assignments WHERE operation_id IN(SELECT id FROM reference_operations WHERE '+where+') ORDER BY position').bind(...args)
 ]);
 if(!rows[0].results.length)throw new AppError('NUMBER_PERMISSION',403);
 const operations=rows[1].results;if(!operations.length)return null;
 if(operations.length!==1||operations[0].quote_id!==intent.quoteId||operations[0].fingerprint!==fingerprint)throw new AppError('NUMBER_KEY_CONFLICT',409);
 const refs=rows[2].results;if(refs.length!==intent.items.length||refs.some((r,i)=>r.kind!==intent.items[i].kind||r.line_key!==intent.items[i].key))throw new AppError('NUMBER_STORAGE',503);
 return {id:operations[0].id,references:refs.map(r=>({id:r.entity_id,kind:r.kind,key:r.line_key,reference:r.reference,sequence:r.sequence,base:r.base,ruleRevision:r.rule_revision})),replayed:true};
}

// Reserve each group in one small D1 transaction before business intake. A
// failed/expired intake may leave an unused number; it is audited and never
// reissued. No inventory, money, booking, ticket or provider work occurs here.
// Stable IDs and numbers let the same actor/key/quote recover an uncertain
// reservation without allocating another group.
export async function allocateReferences(database:D1Database,actorValue:string,value:ReferenceIntent,guard:AuthorizationGuard,now=Date.now()):Promise<ReferenceAllocation>{
 if(!guard||typeof guard.sql!=='string'||!Array.isArray(guard.args))throw new AppError('NUMBER_PERMISSION',403);
 const actor=referenceText(actorValue,200),intent=referenceIntent(value),fingerprint=await digest({kind:intent.kind,quoteId:intent.quoteId,fingerprint:intent.fingerprint,items:intent.items}),old=await lookup(database,actor,intent,fingerprint,guard);if(old)return old;
 const state=await readReferencePolicy(database),plan=referencePlan(state.policy,intent.items,now),id=crypto.randomUUID(),statements:D1PreparedStatement[]=[];
 const numericMaximum=(table:string)=>`COALESCE((SELECT MAX(CAST(substr(reference,?) AS INTEGER)) FROM ${table} WHERE reference>=? AND reference<? AND length(substr(reference,?)) BETWEEN 1 AND 12 AND substr(reference,?) NOT GLOB '*[^0-9]*'),0)`;
 for(const scope of plan.scopes){
  const start=scope.base.length+1,bounds=[start,scope.base,scope.base+'\uffff',start,start];
  // The SELECT executes inside the batch, after prior writers. Continue beyond
  // both the durable counter and any pre-feature numeric legacy references.
  statements.push(database.prepare('INSERT INTO reference_counters(base,last_value) SELECT ?,MAX(COALESCE((SELECT last_value FROM reference_counters WHERE base=?),0),'+numericMaximum('bookings')+','+numericMaximum('orders')+')+? ON CONFLICT(base) DO UPDATE SET last_value=excluded.last_value').bind(scope.base,scope.base,...bounds,...bounds,scope.count));
 }
 statements.push(database.prepare('INSERT INTO reference_operations(id,actor,kind,request_key,quote_id,fingerprint,request,created_at) VALUES(?,?,?,?,?,?,?,?)').bind(id,actor,intent.kind,intent.requestKey,intent.quoteId,fingerprint,JSON.stringify(intent),now));
 statements.push(database.prepare("INSERT INTO reference_assignments(entity_id,operation_id,position,kind,line_key,reference,base,sequence,width,rule_revision,policy,created_at) SELECT json_extract(p.value,'$.entityId'),?,json_extract(p.value,'$.index'),json_extract(p.value,'$.kind'),json_extract(p.value,'$.key'),c.base||printf('%0*d',json_extract(p.value,'$.width'),c.last_value+json_extract(p.value,'$.offset')),c.base,c.last_value+json_extract(p.value,'$.offset'),json_extract(p.value,'$.width'),?,?,? FROM json_each(?) p JOIN reference_counters c ON c.base=json_extract(p.value,'$.base')").bind(id,state.revision,JSON.stringify(plan.policy),now,JSON.stringify(plan.rows)));
 const authority={sql:'('+guard.sql+") AND COALESCE((SELECT revision FROM reference_rules WHERE id='global'),0)=?",args:[...guard.args,state.revision]};
 try{await authorizedBatch(database,statements,authority);}catch(error){
  let replay:ReferenceAllocation|null=null;try{replay=await lookup(database,actor,intent,fingerprint,guard);}catch(recovery){if(recovery instanceof AppError&&(recovery.code==='NUMBER_KEY_CONFLICT'||recovery.code==='NUMBER_PERMISSION'))throw recovery;}
  if(replay)return replay;
  if(String(error).includes('reference_counter_valid'))throw new AppError('NUMBER_EXHAUSTED',409);
  if(error instanceof AppError){if(error.status===409&&(await readReferencePolicy(database)).revision!==state.revision)throw new AppError('NUMBER_CHANGED',409);throw error;}
  throw new AppError('NUMBER_PENDING',503);
 }
 const result=await lookup(database,actor,intent,fingerprint,guard);if(!result)throw new AppError('NUMBER_PENDING',503);return {...result,replayed:false};
}
