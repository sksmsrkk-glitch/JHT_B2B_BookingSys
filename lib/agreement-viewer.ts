import {env} from 'cloudflare:workers';
import {staffAccess,staffPermissionGuard,permits} from './staff-access';
import {partnerContext,activePartnerGuard,type PortalUser} from './partners';
import type {AuthorizationGuard} from './authorization-transaction';
import {AgreementError,agreementId,agreementInteger,agreementLocale,agreementRecord,normalizeAgreementBundle,normalizeAgreementAcceptance,normalizeAgreementDraft,agreementPublicDocument} from './agreement-core';
import {agreementDb,agreementEdition,andAgreementGuards,assertAgreementGuard} from './agreement-source';
import type {AgreementLocale} from './agreement-types';

export type AgreementViewerContext={kind:'BOOKING'|'APPLICATION';id:string};
const condition=(sql:string,...args:any[]):AuthorizationGuard=>({sql,args});
async function assertViewerGuard(guard:AuthorizationGuard,code='AGREEMENT_FORBIDDEN'){try{await assertAgreementGuard(guard,code);}catch(error){if(error instanceof AgreementError&&error.code==='AGREEMENT_FORBIDDEN')throw new AgreementError('AGREEMENT_FORBIDDEN',403);throw error;}}
async function contextGuard(context:AgreementViewerContext,user:PortalUser):Promise<AuthorizationGuard>{
 const id=agreementId(context.id),access=await staffAccess(user);
 if(context.kind==='APPLICATION'){
  const exists=condition('EXISTS(SELECT 1 FROM partner_agencies WHERE id=?)',id);
  if(permits(access,'partners.manage'))return andAgreementGuards(exists,staffPermissionGuard(user.userId,'partners.manage',access));
  return condition("EXISTS(SELECT 1 FROM partner_agencies g WHERE g.id=? AND (g.applicant_id=? OR EXISTS(SELECT 1 FROM partner_accounts a WHERE a.agency_id=g.id AND a.user_id=? AND a.role='MASTER' AND a.status='ACTIVE')))",id,user.userId,user.userId);
 }
 if(context.kind!=='BOOKING')throw new AgreementError('AGREEMENT_INVALID');
 const exists=condition('EXISTS(SELECT 1 FROM bookings WHERE id=?)',id);
 if(permits(access,'bookings.read'))return andAgreementGuards(exists,staffPermissionGuard(user.userId,'bookings.read',access));
 const partner=await partnerContext(user);
 if(partner.kind==='MEMBER'&&partner.canBook){
  if(!['MASTER','SUB'].includes(partner.account.role))throw new AgreementError('AGREEMENT_SOURCE_INVALID',409);
  const account=partner.account,master=account.role==='MASTER',ownership=master?condition('EXISTS(SELECT 1 FROM bookings b WHERE b.id=? AND (b.agency_id=? OR (b.agency_id IS NULL AND b.owner_id=?)))',id,partner.agency.id,user.userId):condition('EXISTS(SELECT 1 FROM bookings b WHERE b.id=? AND b.owner_id=? AND (b.agency_id=? OR b.agency_id IS NULL))',id,user.userId,partner.agency.id);
  return andAgreementGuards(ownership,activePartnerGuard(partner,user.userId),condition('EXISTS(SELECT 1 FROM partner_accounts WHERE id=? AND user_id=? AND agency_id=? AND role=?)',account.id,user.userId,partner.agency.id,account.role));
 }
 if(permits(access,'bookings.create'))return andAgreementGuards(condition('EXISTS(SELECT 1 FROM bookings WHERE id=? AND owner_id=?)',id,user.userId),staffPermissionGuard(user.userId,'bookings.create',access));
 throw new AgreementError('AGREEMENT_FORBIDDEN',403);
}
function decodedConsent(row:any){
 try{
  const scope=row.target_kind==='APPLICATION'?'APPLICATION':'BOOKING',requirements=normalizeAgreementBundle(JSON.parse(row.requirements),scope),document=JSON.parse(row.document);
  if(!Array.isArray(document.items)||!Number.isSafeInteger(row.accepted_at)||row.accepted_at<=0||row.requirements_revision!==requirements.revision)throw Error();
  const acceptance=normalizeAgreementAcceptance({scope,revision:requirements.revision,locale:row.locale,items:document.items.map((item:any)=>({id:item.id,edition:item.edition,hash:item.hash,accepted:item.accepted,...(item.read?{readReceiptId:item.read.id}:{})}))},requirements);
  if(!acceptance?.items.length)throw Error();
  return {id:row.id,targetKind:row.target_kind,targetId:row.target_id,targetRevision:row.target_revision,subject:row.subject,locale:acceptance.locale,requirementsRevision:requirements.revision,acceptedAt:row.accepted_at,items:acceptance.items.map(item=>{const source=document.items.find((r:any)=>r.id===item.id);if(typeof source.name!=='string'||!source.name.trim()||source.name.length>160||source.read&&(!Number.isSafeInteger(source.read.readAt)||source.read.readAt<=0||source.read.readAt>row.accepted_at))throw Error();return {id:item.id,edition:item.edition,hash:item.hash,name:source.name,forcedRead:item.forcedRead,...(source.read?{readAt:source.read.readAt}:{})};})};
 }catch{throw new AgreementError('AGREEMENT_SOURCE_INVALID',409);}
}
async function consentRows(context:AgreementViewerContext,user:PortalUser,options:{consentId?:string;after?:string}={}){
 const guard=await contextGuard(context,user);await assertViewerGuard(guard,'AGREEMENT_FORBIDDEN');
 const target=context.kind==='BOOKING'?condition("(c.target_kind='BOOKING' AND c.target_id=?) OR (c.target_kind='ORDER' AND EXISTS(SELECT 1 FROM order_items i WHERE i.order_id=c.target_id AND i.booking_id=?))",context.id,context.id):condition("c.target_kind='APPLICATION' AND c.target_id=?",context.id);
 const extra:AuthorizationGuard[]=[];if(options.consentId)extra.push(condition('c.id=?',agreementId(options.consentId)));
 if(options.after){if(options.after.length>400)throw new AgreementError('AGREEMENT_INVALID');let cursor;try{cursor=JSON.parse(options.after);agreementRecord(cursor,['at','revision','id']);agreementInteger(cursor.at,'cursor.at',1);agreementInteger(cursor.revision,'cursor.revision');agreementId(cursor.id);}catch{throw new AgreementError('AGREEMENT_INVALID');}extra.push(condition('(c.accepted_at<? OR (c.accepted_at=? AND c.target_revision<?) OR (c.accepted_at=? AND c.target_revision=? AND c.id<?))',cursor.at,cursor.at,cursor.revision,cursor.at,cursor.revision,cursor.id));}
 const all=andAgreementGuards(target,guard,...extra),rows=(await agreementDb().prepare('SELECT c.* FROM agreement_consents c WHERE '+all.sql+' ORDER BY c.accepted_at DESC,c.target_revision DESC,c.id DESC LIMIT 31').bind(...all.args).all<any>()).results,page=rows.slice(0,30),last=page.at(-1);
 return {guard,consents:page.map(decodedConsent),nextAfter:rows.length>30?JSON.stringify({at:last!.accepted_at,revision:last!.target_revision,id:last!.id}):null};
}
export async function agreementConsentHistory(context:AgreementViewerContext,user:PortalUser,after?:string){const result=await consentRows(context,user,{after});await assertViewerGuard(result.guard,'AGREEMENT_FORBIDDEN');return {kind:context.kind,id:context.id,consents:result.consents,nextAfter:result.nextAfter};}
async function consentEdition(context:AgreementViewerContext,consentId:string,id:string,edition:number,user:PortalUser){
 agreementId(consentId);agreementId(id);agreementInteger(edition,'edition',1);
 const result=await consentRows(context,user,{consentId}),consent=result.consents.find(row=>row.id===consentId),item=consent?.items.find(item=>item.id===id&&item.edition===edition);
 if(!consent||!item)throw new AgreementError('AGREEMENT_NOT_FOUND',404);
 const source=await agreementEdition(id,edition);if(source.row.content_hash!==item.hash)throw new AgreementError('AGREEMENT_SOURCE_INVALID',409);
 return {...source,guard:result.guard,consent};
}
export async function agreementAcceptedDocument(context:AgreementViewerContext,consentId:string,id:string,edition:number,user:PortalUser){
 const result=await consentEdition(context,consentId,id,edition,user);await assertViewerGuard(result.guard,'AGREEMENT_FORBIDDEN');
 return {...agreementPublicDocument(id,edition,result.row.content_hash,result.document,result.consent.locale),consentId,acceptedAt:result.consent.acceptedAt,acceptedLocale:result.consent.locale};
}
export async function agreementAdminEdition(id:string,edition:number,locale:AgreementLocale,user:PortalUser){
 const access=await staffAccess(user);if(!permits(access,'agreements.read'))throw new AgreementError('AGREEMENT_FORBIDDEN',403);
 const result=await agreementEdition(agreementId(id),agreementInteger(edition,'edition',1)),guard=staffPermissionGuard(user.userId,'agreements.read',access);await assertViewerGuard(guard,'AGREEMENT_FORBIDDEN');
 return agreementPublicDocument(id,edition,result.row.content_hash,result.document,agreementLocale(locale));
}
export async function agreementAdminEditionHistory(id:string,before:number|undefined,user:PortalUser){
 agreementId(id);if(before!==undefined)agreementInteger(before,'before',1);const access=await staffAccess(user);if(!permits(access,'agreements.read'))throw new AgreementError('AGREEMENT_FORBIDDEN',403);const guard=staffPermissionGuard(user.userId,'agreements.read',access);
 if(!await agreementDb().prepare('SELECT id FROM agreements WHERE id=? AND ('+guard.sql+')').bind(id,...guard.args).first())throw new AgreementError('AGREEMENT_NOT_FOUND',404);
 const rows=(await agreementDb().prepare('SELECT edition,content_hash AS hash,created_at AS createdAt,created_by AS createdBy FROM agreement_editions WHERE agreement_id=? AND edition<? AND ('+guard.sql+') ORDER BY edition DESC LIMIT 31').bind(id,before??Number.MAX_SAFE_INTEGER,...guard.args).all<any>()).results,page=rows.slice(0,30);return {id,editions:page,nextBefore:rows.length>30?page.at(-1)!.edition:null};
}
async function readImage(assetId:string,guard:AuthorizationGuard){
 agreementId(assetId);const row=await agreementDb().prepare("SELECT id,purpose,status,revision,sha256,object_key,mime,bytes FROM site_assets WHERE id=? AND purpose='IMAGE' AND status='READY' AND ("+guard.sql+')').bind(assetId,...guard.args).first<any>();
 if(!row)throw new AgreementError('AGREEMENT_IMAGE_UNAVAILABLE',404);if(!env.BUCKET)throw new AgreementError('AGREEMENT_UNAVAILABLE',503);
 const object=await env.BUCKET.get(row.object_key);if(!object||object.size!==row.bytes||object.size>1048576)throw new AgreementError('AGREEMENT_IMAGE_UNAVAILABLE',503);
 const bytes=await object.arrayBuffer(),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 if(bytes.byteLength!==row.bytes||hash!==row.sha256||!['image/png','image/jpeg'].includes(row.mime))throw new AgreementError('AGREEMENT_IMAGE_UNAVAILABLE',503);
 await assertViewerGuard(andAgreementGuards(guard,condition("EXISTS(SELECT 1 FROM site_assets WHERE id=? AND purpose='IMAGE' AND status='READY' AND revision=? AND sha256=?)",row.id,row.revision,row.sha256)),'AGREEMENT_FORBIDDEN');
 return new Response(bytes,{headers:{'Content-Type':row.mime,'Content-Length':String(bytes.byteLength),'Cache-Control':'private, no-store','Vary':'Cookie','X-Content-Type-Options':'nosniff','Content-Disposition':'inline','X-JHT-File-SHA256':hash}});
}
export async function agreementImage(input:{id:string;edition?:number;assetId:string;draft?:boolean;context?:AgreementViewerContext;consentId?:string},user:PortalUser|null){
 const id=agreementId(input.id),assetId=agreementId(input.assetId);let document:any,guard:AuthorizationGuard;
 if(input.draft){
  if(!user)throw new AgreementError('AGREEMENT_SIGN_IN_REQUIRED',401);const access=await staffAccess(user);if(!permits(access,'agreements.read'))throw new AgreementError('AGREEMENT_FORBIDDEN',403);
  const row=await agreementDb().prepare('SELECT draft,revision FROM agreements WHERE id=?').bind(id).first<any>();if(!row)throw new AgreementError('AGREEMENT_NOT_FOUND',404);
  document=normalizeAgreementDraft(JSON.parse(row.draft));guard=andAgreementGuards(staffPermissionGuard(user.userId,'agreements.read',access),condition('EXISTS(SELECT 1 FROM agreements WHERE id=? AND revision=?)',id,row.revision));
 }else if(input.context){
  if(!user)throw new AgreementError('AGREEMENT_SIGN_IN_REQUIRED',401);const result=await consentEdition(input.context,agreementId(input.consentId),id,agreementInteger(input.edition,'edition',1),user);document=result.document;guard=result.guard;
 }else{
  const edition=agreementInteger(input.edition,'edition',1),active=await agreementDb().prepare('SELECT id FROM agreements WHERE id=? AND published_edition=? AND active=1').bind(id,edition).first<any>();
  if(active){const result=await agreementEdition(id,edition);document=result.document;guard=condition('EXISTS(SELECT 1 FROM agreements WHERE id=? AND published_edition=? AND active=1)',id,edition);}
  else{if(!user)throw new AgreementError('AGREEMENT_SIGN_IN_REQUIRED',401);const access=await staffAccess(user);if(!permits(access,'agreements.read'))throw new AgreementError('AGREEMENT_FORBIDDEN',403);document=(await agreementEdition(id,edition)).document;guard=staffPermissionGuard(user.userId,'agreements.read',access);}
 }
 if(!document.blocks.some((block:any)=>block.kind==='IMAGE'&&block.assetId===assetId))throw new AgreementError('AGREEMENT_IMAGE_UNAVAILABLE',404);
 return readImage(assetId,guard);
}
export async function agreementImagePickerPreview(assetId:string,user:PortalUser){const access=await staffAccess(user);if(!permits(access,'agreements.write'))throw new AgreementError('AGREEMENT_FORBIDDEN',403);return readImage(assetId,staffPermissionGuard(user.userId,'agreements.write',access));}
