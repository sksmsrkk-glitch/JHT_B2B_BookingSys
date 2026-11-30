import type {AuthorizationGuard} from './authorization-transaction';
import {normalizeAgreementBundle} from './agreement-core';
import type {AgreementBundle} from './agreement-types';
export const agreementSqlNow="(CAST(strftime('%s','now') AS INTEGER)*1000+CAST(substr(strftime('%f','now'),4,3) AS INTEGER))";
/** The active edition set and scoped revision must still match inside intake. */
export function agreementRequirementsGuard(requirements:AgreementBundle):AuthorizationGuard{
 const bundle=normalizeAgreementBundle(requirements,requirements.scope),where=["EXISTS(SELECT 1 FROM agreement_states WHERE scope=? AND revision=?)","(SELECT COUNT(*) FROM agreements a JOIN agreement_editions e ON e.agreement_id=a.id AND e.edition=a.published_edition WHERE a.active=1 AND EXISTS(SELECT 1 FROM json_each(e.document,'$.scopes') s WHERE s.value=?))=?"],args:any[]=[bundle.scope,bundle.revision,bundle.scope,bundle.documents.length];
 // A JSON vector keeps the whole booking transaction below D1's parameter
 // budget when several required agreements share a quote.
 where.push("NOT EXISTS(SELECT 1 FROM json_each(?) r WHERE NOT EXISTS(SELECT 1 FROM agreements a JOIN agreement_editions e ON e.agreement_id=a.id AND e.edition=a.published_edition WHERE a.id=json_extract(r.value,'$.id') AND a.active=1 AND e.edition=json_extract(r.value,'$.edition') AND e.content_hash=json_extract(r.value,'$.hash') AND json_extract(e.document,'$.forcedRead')=json_extract(r.value,'$.forcedRead') AND EXISTS(SELECT 1 FROM json_each(e.document,'$.scopes') s WHERE s.value=?)))");args.push(JSON.stringify(bundle.documents),bundle.scope);
 return {sql:where.map(s=>'('+s+')').join(' AND '),args};
}
export function agreementReadGuard(input:{id:string;subject:string;scope:string;contextId:string;agreementId:string;edition:number;hash:string;locale:string}):AuthorizationGuard{
 return {sql:'EXISTS(SELECT 1 FROM agreement_reads WHERE id=? AND subject=? AND scope=? AND context_id=? AND agreement_id=? AND edition=? AND content_hash=? AND locale=? AND read_at<='+agreementSqlNow+' AND expires_at>'+agreementSqlNow+')',args:[input.id,input.subject,input.scope,input.contextId,input.agreementId,input.edition,input.hash,input.locale]};
}
export function agreementReadingSetGuard(context:{subject:string;scope:string;contextId:string;locale:string},receipts:{id:string;agreementId:string;edition:number;hash:string}[]):AuthorizationGuard{
 return {sql:"NOT EXISTS(SELECT 1 FROM json_each(?) r WHERE NOT EXISTS(SELECT 1 FROM agreement_reads ar WHERE ar.id=json_extract(r.value,'$.id') AND ar.agreement_id=json_extract(r.value,'$.agreementId') AND ar.edition=json_extract(r.value,'$.edition') AND ar.content_hash=json_extract(r.value,'$.hash') AND ar.subject=? AND ar.scope=? AND ar.context_id=? AND ar.locale=? AND ar.read_at<="+agreementSqlNow+' AND ar.expires_at>'+agreementSqlNow+'))',args:[JSON.stringify(receipts),context.subject,context.scope,context.contextId,context.locale]};
}
