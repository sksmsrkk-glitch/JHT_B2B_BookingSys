import {env} from 'cloudflare:workers';
import type {AuthorizationGuard} from './authorization-transaction';
import {AgreementError,agreementScope,agreementLocale,agreementInteger,agreementId,agreementText,agreementContentHash,agreementPublicDocument,normalizeAgreementPublication,normalizeAgreementBundle,normalizeAgreementAcceptance,agreementFingerprint} from './agreement-core';
import {agreementRequirementsGuard,agreementReadGuard,agreementReadingSetGuard,agreementSqlNow} from './agreement-sql';
import type {AgreementBundle,AgreementScope,AgreementLocale,AgreementAcceptance} from './agreement-types';

export const agreementDb=()=>{if(!env.DB)throw new AgreementError('AGREEMENT_UNAVAILABLE',503);return env.DB;};
export const andAgreementGuards=(...guards:AuthorizationGuard[]):AuthorizationGuard=>({sql:guards.map(g=>'('+g.sql+')').join(' AND '),args:guards.flatMap(g=>g.args)});
export async function assertAgreementGuard(guard:AuthorizationGuard,code='AGREEMENT_CHANGED'){
 const row=await agreementDb().prepare('SELECT CASE WHEN '+guard.sql+' THEN 1 ELSE 0 END AS valid').bind(...guard.args).first<any>();
 if(row?.valid!==1)throw new AgreementError(code,409);
}
async function currentAgreementRows(scope:AgreementScope,locale:AgreementLocale='en'){
 agreementScope(scope);agreementLocale(locale);
 // One read snapshot returns the revision and exact active set, even if empty.
 const rows=(await agreementDb().prepare("SELECT s.revision,a.id,e.edition,e.content_hash,json_extract(e.document,'$.forcedRead') AS forced_read,json_extract(e.document,?) AS name FROM agreement_states s LEFT JOIN agreements a ON a.active=1 AND EXISTS(SELECT 1 FROM agreement_editions ae,json_each(ae.document,'$.scopes') sc WHERE ae.agreement_id=a.id AND ae.edition=a.published_edition AND sc.value=s.scope) LEFT JOIN agreement_editions e ON e.agreement_id=a.id AND e.edition=a.published_edition WHERE s.scope=? ORDER BY a.id LIMIT 17").bind('$.name."'+locale+'"',scope).all<any>()).results;
 if(!rows.length||rows.length>16||rows.some(row=>!Number.isSafeInteger(row.revision)||row.revision<0))throw new AgreementError('AGREEMENT_SOURCE_INVALID',409);
 const selected=rows.filter(row=>row.id!==null);
 if(selected.some(row=>typeof row.name!=='string'||!row.name.trim()||![0,1].includes(row.forced_read)))throw new AgreementError('AGREEMENT_SOURCE_INVALID',409);
 const requirements=normalizeAgreementBundle({scope,revision:rows[0].revision,documents:selected.map(row=>({id:row.id,edition:row.edition,hash:row.content_hash,forcedRead:row.forced_read===1}))},scope);
 return {requirements,rows:selected};
}
export async function currentAgreementRequirements(scope:AgreementScope):Promise<AgreementBundle>{return (await currentAgreementRows(scope)).requirements;}
export async function publicAgreementList(scope:AgreementScope,locale:AgreementLocale,expectedRevision?:number){
 const {requirements,rows}=await currentAgreementRows(scope,locale);
 if(expectedRevision!==undefined&&agreementInteger(expectedRevision,'revision')!==requirements.revision)throw new AgreementError('AGREEMENT_CHANGED',409);
 return {requirements,locale,documents:requirements.documents.map(document=>({...document,name:rows.find(row=>row.id===document.id)!.name}))};
}
export async function agreementEdition(id:string,edition:number){
 agreementId(id);agreementInteger(edition,'edition',1);
 const row=await agreementDb().prepare('SELECT agreement_id,edition,document,content_hash,created_at FROM agreement_editions WHERE agreement_id=? AND edition=?').bind(id,edition).first<any>();
 if(!row)throw new AgreementError('AGREEMENT_NOT_FOUND',404);
 let document;try{document=normalizeAgreementPublication(JSON.parse(row.document));}catch{throw new AgreementError('AGREEMENT_SOURCE_INVALID',409);}
 if(await agreementContentHash(document)!==row.content_hash)throw new AgreementError('AGREEMENT_SOURCE_INVALID',409);
 return {row,document};
}
export async function currentAgreementDocument(scope:AgreementScope,id:string,edition:number,locale:AgreementLocale){
 const bundle=await currentAgreementRequirements(agreementScope(scope));agreementLocale(locale);
 if(!bundle.documents.some(row=>row.id===id&&row.edition===edition))throw new AgreementError('AGREEMENT_CHANGED',409);
 const {row,document}=await agreementEdition(id,edition);await assertAgreementGuard(agreementRequirementsGuard(bundle));
 return agreementPublicDocument(id,edition,row.content_hash,document,locale);
}
type ConsentItem={id:string;edition:number;hash:string;name:string;accepted:true;read?:{id:string;readAt:number}};
export type PreparedAgreementIntake={requirements:AgreementBundle;acceptance:AgreementAcceptance|null;guard:AuthorizationGuard;fingerprint:Record<string,unknown>;items:ConsentItem[];subject:string;contextId:string};
/** Preflight improves errors; guard must also wrap the final business batch. */
export async function prepareAgreementIntake(requirements:AgreementBundle,value:any,subject:string,contextId:string):Promise<PreparedAgreementIntake>{
 const bundle=normalizeAgreementBundle(requirements,requirements.scope),acceptance=normalizeAgreementAcceptance(value,bundle),base=agreementRequirementsGuard(bundle),parts=[base],items:ConsentItem[]=[],receipts:{id:string;agreementId:string;edition:number;hash:string}[]=[];
 agreementText(subject,200,'subject',true);agreementId(contextId,'contextId');await assertAgreementGuard(base);
 if(acceptance)for(const accepted of acceptance.items){
  const {document}=await agreementEdition(accepted.id,accepted.edition);let read:ConsentItem['read'];
  if(accepted.readReceiptId){
   const guard=agreementReadGuard({id:accepted.readReceiptId,subject,scope:bundle.scope,contextId,agreementId:accepted.id,edition:accepted.edition,hash:accepted.hash,locale:acceptance.locale});
   await assertAgreementGuard(guard,'AGREEMENT_READING_EXPIRED');receipts.push({id:accepted.readReceiptId,agreementId:accepted.id,edition:accepted.edition,hash:accepted.hash});
   const row=await agreementDb().prepare('SELECT read_at FROM agreement_reads WHERE id=?').bind(accepted.readReceiptId).first<any>();if(!Number.isSafeInteger(row?.read_at))throw new AgreementError('AGREEMENT_READING_EXPIRED',409);read={id:accepted.readReceiptId,readAt:row.read_at};
  }
  items.push({id:accepted.id,edition:accepted.edition,hash:accepted.hash,name:document.name[acceptance.locale],accepted:true,...(read?{read}:{})});
 }
 if(receipts.length&&acceptance)parts.push(agreementReadingSetGuard({subject,scope:bundle.scope,contextId,locale:acceptance.locale},receipts));
 return {requirements:bundle,acceptance,guard:andAgreementGuards(...parts),fingerprint:agreementFingerprint(acceptance),items,subject,contextId};
}
export function agreementConsentStatements(prepared:PreparedAgreementIntake,targetKind:'BOOKING'|'ORDER'|'APPLICATION',targetId:string,targetRevision=0,submissionFingerprint?:string):D1PreparedStatement[]{
 if(!['BOOKING','ORDER','APPLICATION'].includes(targetKind)||((targetKind==='APPLICATION')!==(prepared.requirements.scope==='APPLICATION')))throw new AgreementError('AGREEMENT_INVALID');
 agreementId(targetId,'targetId');agreementInteger(targetRevision,'targetRevision');
 if(submissionFingerprint!==undefined&&!/^[a-f0-9]{64}$/.test(submissionFingerprint))throw new AgreementError('AGREEMENT_INVALID');
 if(!prepared.items.length)return [];
 if(!prepared.acceptance)throw new AgreementError('AGREEMENT_CONSENT_REQUIRED');
 const target=targetKind==='APPLICATION'?{sql:"EXISTS(SELECT 1 FROM partner_agencies WHERE id=? AND applicant_id=? AND revision=? AND status='PENDING')",args:[targetId,prepared.subject,targetRevision]}:{sql:'EXISTS(SELECT 1 FROM '+(targetKind==='ORDER'?'orders':'bookings')+' WHERE id=? AND owner_id=?)',args:[targetId,prepared.subject]};
 return [agreementDb().prepare('INSERT INTO agreement_consents(id,target_kind,target_id,target_revision,subject,scope,locale,requirements_revision,requirements,document,accepted_at) SELECT ?,?,?,?,?,?,?,?,?,?,'+agreementSqlNow+' WHERE '+target.sql).bind(crypto.randomUUID(),targetKind,targetId,targetRevision,prepared.subject,prepared.requirements.scope,prepared.acceptance.locale,prepared.requirements.revision,JSON.stringify(prepared.requirements),JSON.stringify({contextId:prepared.contextId,...(submissionFingerprint?{submissionFingerprint}:{}),items:prepared.items}),...target.args)];
}
