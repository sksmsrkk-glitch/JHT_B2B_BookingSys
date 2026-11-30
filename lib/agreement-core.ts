import sanitizeHtml from 'sanitize-html';
import {sanitizeAgreementHtml} from './agreement-html';
export {sanitizeAgreementHtml} from './agreement-html';
import {AppError,digest} from './booking-logic';
import {agreementLocales,agreementScopes,type AgreementLocale,type AgreementScope,type AgreementText,type AgreementDraft,type AgreementPublication,type AgreementBundle,type AgreementRequirement,type AgreementAcceptance,type AgreementPublicDocument} from './agreement-types';

export class AgreementError extends AppError{constructor(code:string,status=400,public path=''){super(code,status);}}
const invalid=(path:string):never=>{throw new AgreementError('AGREEMENT_INVALID',400,path);};
export function agreementRecord(value:any,keys:readonly string[],path='request'){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(key=>!keys.includes(key)))invalid(path);
 return value;
}
export function agreementText(value:unknown,max:number,path:string,required=false,multiline=false){
 if(typeof value!=='string'||value.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)||!multiline&&/[\r\n\t]/.test(value))return invalid(path);
 const text=value.trim();if(required&&!text)return invalid(path);return text;
}
export function agreementId(value:unknown,path='id'){const id=agreementText(value,80,path,true);if(!/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(id))invalid(path);return id;}
export function agreementInteger(value:unknown,path:string,min=0,max=Number.MAX_SAFE_INTEGER){if(typeof value!=='number'||!Number.isSafeInteger(value)||value<min||value>max)return invalid(path);return value;}
export function agreementLocale(value:unknown):AgreementLocale{if(!agreementLocales.includes(value as AgreementLocale))return invalid('locale');return value as AgreementLocale;}
export function agreementScope(value:unknown):AgreementScope{if(!agreementScopes.includes(value as AgreementScope))return invalid('scope');return value as AgreementScope;}
function localized(value:any,max:number,path:string,required:boolean,multiline=false):AgreementText{
 agreementRecord(value,agreementLocales,path);
 return Object.fromEntries(agreementLocales.map(locale=>[locale,agreementText(value[locale],max,path+'.'+locale,required,multiline)])) as AgreementText;
}
export function normalizeAgreementDraft(value:any,publish=false):AgreementDraft{
 agreementRecord(value,['name','remarks','scopes','forcedRead','blocks'],'document');
 const name=localized(value.name,160,'name',publish),remarks=agreementText(value.remarks,1000,'remarks',false,true);
 if(typeof value.forcedRead!=='boolean'||!Array.isArray(value.scopes)||!value.scopes.length||value.scopes.length>2||new Set(value.scopes).size!==value.scopes.length||value.scopes.some((scope:any)=>!agreementScopes.includes(scope)))invalid('scopes');
 if(!Array.isArray(value.blocks)||value.blocks.length>30||publish&&!value.blocks.length)invalid('blocks');
 const ids=new Set<string>();let images=0;const meaningful=new Set<AgreementLocale>();
 const blocks=value.blocks.map((block:any,index:number)=>{
  const p='blocks.'+index;agreementRecord(block,['id','kind','html','assetId','alt'],p);const id=agreementId(block.id,p+'.id');if(ids.has(id))invalid(p+'.id');ids.add(id);
  if(block.kind==='HTML'){
   agreementRecord(block,['id','kind','html'],p);const raw=localized(block.html,24000,p+'.html',false,true),html=Object.fromEntries(agreementLocales.map(locale=>{
    const content=sanitizeAgreementHtml(raw[locale]),plain=sanitizeHtml(content,{allowedTags:[],allowedAttributes:{}}).replace(/\u00a0/g,' ').trim();if(plain)meaningful.add(locale);if(publish&&!plain)invalid(p+'.html.'+locale);return [locale,content];
   })) as AgreementText;return {id,kind:'HTML' as const,html};
  }
  if(block.kind==='IMAGE'){
   agreementRecord(block,['id','kind','assetId','alt'],p);if(++images>8)invalid(p);return {id,kind:'IMAGE' as const,assetId:agreementId(block.assetId,p+'.assetId'),alt:localized(block.alt,500,p+'.alt',publish)};
  }
  return invalid(p+'.kind');
 });
 if(publish&&meaningful.size!==agreementLocales.length)invalid('blocks');
 const document={name,remarks,scopes:agreementScopes.filter(scope=>value.scopes.includes(scope)),forcedRead:value.forcedRead,blocks};
 if(JSON.stringify(document).length>180000)invalid('document');return document;
}
export function agreementPublication(draft:AgreementDraft):AgreementPublication{const {remarks,...document}=normalizeAgreementDraft(draft,true);return document;}
export function normalizeAgreementPublication(value:any):AgreementPublication{agreementRecord(value,['name','scopes','forcedRead','blocks'],'publication');return agreementPublication({...value,remarks:''});}
export const agreementContentHash=(document:AgreementPublication)=>digest(document);
export function normalizeAgreementBundle(value:any,scope:AgreementScope):AgreementBundle{
 if(value===undefined)return {scope,revision:0,documents:[]};
 agreementRecord(value,['scope','revision','documents'],'requirements');if(value.scope!==scope)invalid('requirements.scope');const revision=agreementInteger(value.revision,'requirements.revision');
 if(!Array.isArray(value.documents)||value.documents.length>16)invalid('requirements.documents');const ids=new Set<string>();
 const documents:AgreementRequirement[]=value.documents.map((row:any)=>{
  agreementRecord(row,['id','edition','hash','forcedRead'],'requirements.document');const id=agreementId(row.id);if(ids.has(id))invalid('requirements.id');ids.add(id);const edition=agreementInteger(row.edition,'edition',1);if(typeof row.hash!=='string'||!/^[a-f0-9]{64}$/.test(row.hash)||typeof row.forcedRead!=='boolean')invalid('requirements.document');return {id,edition,hash:row.hash,forcedRead:row.forcedRead};
 }).sort((a:AgreementRequirement,b:AgreementRequirement)=>a.id.localeCompare(b.id,'en'));
 return {scope,revision,documents};
}
export function normalizeAgreementAcceptance(value:any,requirements:AgreementBundle):AgreementAcceptance|null{
 const bundle=normalizeAgreementBundle(requirements,requirements.scope);
 if(value===undefined&&bundle.documents.length===0)return null;
 if(!value||typeof value!=='object')throw new AgreementError('AGREEMENT_CONSENT_REQUIRED');
 agreementRecord(value,['scope','revision','locale','items'],'acceptance');const locale=agreementLocale(value.locale);
 if(value.scope!==bundle.scope||value.revision!==bundle.revision)throw new AgreementError('AGREEMENT_CHANGED',409);
 if(!Array.isArray(value.items)||value.items.length!==bundle.documents.length)throw new AgreementError('AGREEMENT_CONSENT_REQUIRED');
 const ids=new Set<string>();const items=value.items.map((row:any)=>{
  agreementRecord(row,['id','edition','hash','accepted','readReceiptId'],'acceptance.item');const id=agreementId(row.id);if(ids.has(id))invalid('acceptance.id');ids.add(id);const wanted=bundle.documents.find(d=>d.id===id);
  if(!wanted||row.edition!==wanted.edition||row.hash!==wanted.hash)throw new AgreementError('AGREEMENT_CHANGED',409);
  if(row.accepted!==true)throw new AgreementError('AGREEMENT_CONSENT_REQUIRED');
  const readReceiptId=row.readReceiptId===undefined?undefined:agreementId(row.readReceiptId,'readReceiptId');if(wanted.forcedRead&&!readReceiptId)throw new AgreementError('AGREEMENT_READING_REQUIRED');
  return {...wanted,...(readReceiptId?{readReceiptId}:{})};
 }).sort((a:AgreementRequirement,b:AgreementRequirement)=>a.id.localeCompare(b.id,'en'));
 return {scope:bundle.scope,revision:bundle.revision,locale,items};
}
/** Keep historical request fingerprints stable when no agreement applied. */
export function agreementFingerprint(acceptance:AgreementAcceptance|null){
 // Equivalent consent must replay even after reopening the same document and
 // obtaining another reading receipt. The original proof remains immutable.
 return acceptance?.items.length?{agreementAcceptance:{scope:acceptance.scope,revision:acceptance.revision,locale:acceptance.locale,items:acceptance.items.map(({readReceiptId,...item})=>item)}}:{};
}
export function agreementPublicDocument(id:string,edition:number,hash:string,document:AgreementPublication,locale:AgreementLocale):AgreementPublicDocument{
 return {id,edition,hash,locale,name:document.name[locale],forcedRead:document.forcedRead,blocks:document.blocks.map(block=>block.kind==='HTML'?{id:block.id,kind:block.kind,html:block.html[locale]}:{id:block.id,kind:block.kind,assetId:block.assetId,alt:block.alt[locale]})};
}
