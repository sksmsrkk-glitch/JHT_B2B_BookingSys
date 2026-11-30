import {authorizedBatch,type AuthorizationGuard} from './authorization-transaction';
import type {PortalUser} from './partners';
import {digest} from './booking-logic';
import {AgreementError,agreementId,agreementRecord,agreementInteger,agreementLocale,agreementScope,normalizeAgreementBundle} from './agreement-core';
import {agreementDb,currentAgreementRequirements,assertAgreementGuard,andAgreementGuards,agreementEdition} from './agreement-source';
import {agreementRequirementsGuard,agreementSqlNow} from './agreement-sql';
import type {AgreementBundle,AgreementScope} from './agreement-types';

async function readingContext(scope:AgreementScope,contextId:string,subject:string,requirements:AgreementBundle){
 if(scope==='APPLICATION')return {guard:{sql:'1=1',args:[]} as AuthorizationGuard,deadline:Number.MAX_SAFE_INTEGER};
 const rows=(await agreementDb().prepare("SELECT 'SINGLE' kind,id,owner_id,expires_at,json_extract(snapshot,'$.agreementRequirements') requirements FROM quotes WHERE id=? AND owner_id=? UNION ALL SELECT 'ORDER' kind,id,owner_id,expires_at,json_extract(document,'$.agreementRequirements') requirements FROM order_quotes WHERE id=? AND owner_id=?").bind(contextId,subject,contextId,subject).all<any>()).results;
 if(rows.length!==1)throw new AgreementError('AGREEMENT_CONTEXT_UNAVAILABLE',404);
 const row=rows[0];let frozen;try{frozen=normalizeAgreementBundle(row.requirements===null?undefined:JSON.parse(row.requirements),'BOOKING');}catch{throw new AgreementError('AGREEMENT_SOURCE_INVALID',409);}
 if(JSON.stringify(frozen)!==JSON.stringify(requirements))throw new AgreementError('AGREEMENT_CHANGED',409);
 const table=row.kind==='SINGLE'?'quotes':'order_quotes',column=row.kind==='SINGLE'?'snapshot':'document';
 return {guard:{sql:'EXISTS(SELECT 1 FROM '+table+' WHERE id=? AND owner_id=? AND expires_at=? AND expires_at>'+agreementSqlNow+" AND json_extract("+column+",'$.agreementRequirements')=?)",args:[contextId,subject,row.expires_at,row.requirements]},deadline:row.expires_at};
}
/** Records explicit acknowledgement after display; does not prove comprehension. */
export async function acknowledgeAgreement(input:any,user:PortalUser){
 agreementRecord(input,['scope','contextId','revision','id','edition','hash','locale','reviewed','requestKey']);
 const scope=agreementScope(input.scope),contextId=agreementId(input.contextId,'contextId'),id=agreementId(input.id),edition=agreementInteger(input.edition,'edition',1),revision=agreementInteger(input.revision,'revision'),locale=agreementLocale(input.locale),key=agreementId(input.requestKey,'requestKey');
 if(input.reviewed!==true||typeof input.hash!=='string'||!/^[a-f0-9]{64}$/.test(input.hash))throw new AgreementError('AGREEMENT_READING_REQUIRED');
 const requirements=await currentAgreementRequirements(scope),wanted=requirements.documents.find(row=>row.id===id&&row.edition===edition&&row.hash===input.hash);
 if(requirements.revision!==revision||!wanted)throw new AgreementError('AGREEMENT_CHANGED',409);
 await agreementEdition(id,edition);
 const context=await readingContext(scope,contextId,user.userId,requirements),base=andAgreementGuards(agreementRequirementsGuard(requirements),context.guard),fingerprint=await digest({scope,contextId,revision,id,edition,hash:input.hash,locale,reviewed:true});
 const previous=async()=>{const row=await agreementDb().prepare('SELECT * FROM agreement_reads WHERE subject=? AND request_key=?').bind(user.userId,key).first<any>();if(!row)return null;if(row.fingerprint!==fingerprint)throw new AgreementError('AGREEMENT_REQUEST_CONFLICT',409);await assertAgreementGuard(andAgreementGuards(base,{sql:agreementSqlNow+'<?',args:[row.expires_at]}),'AGREEMENT_READING_EXPIRED');return {id:row.id,readAt:row.read_at,expiresAt:row.expires_at,replayed:true};};
 const old=await previous();if(old)return old;
 const clock=await agreementDb().prepare('SELECT '+agreementSqlNow+' AS now').first<any>(),now=clock.now,expiresAt=Math.min(now+1200000,context.deadline),receiptId=crypto.randomUUID();
 if(expiresAt<=now)throw new AgreementError('AGREEMENT_READING_EXPIRED',409);
 const guard=andAgreementGuards(base,{sql:agreementSqlNow+"<? AND NOT EXISTS(SELECT 1 FROM agreement_reads WHERE subject=? AND request_key=?)",args:[expiresAt,user.userId,key]});
 try{await authorizedBatch(agreementDb(),[agreementDb().prepare('INSERT INTO agreement_reads(id,subject,scope,context_id,agreement_id,edition,locale,content_hash,read_at,expires_at,request_key,fingerprint) VALUES(?,?,?,?,?,?,?,?,'+agreementSqlNow+',?,?,?)').bind(receiptId,user.userId,scope,contextId,id,edition,locale,input.hash,expiresAt,key,fingerprint)],guard);}catch(error){const again=await previous();if(again)return again;if(String(error).includes('mutation_guard_valid')||String(error).includes('역할 또는 이용 상태'))throw new AgreementError('AGREEMENT_CHANGED',409);throw error;}
 const row=await agreementDb().prepare('SELECT read_at,expires_at FROM agreement_reads WHERE id=?').bind(receiptId).first<any>();
 return {id:receiptId,readAt:row.read_at,expiresAt:row.expires_at,replayed:false};
}
