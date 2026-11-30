import {authorizedBatch,type AuthorizationGuard} from './authorization-transaction';
import {staffPermissionGuard,permits,type StaffAccess} from './staff-access';
import type {PortalUser} from './partners';
import {AgreementError,agreementId,agreementInteger,agreementText,agreementRecord,normalizeAgreementDraft,agreementPublication,agreementContentHash} from './agreement-core';
import {agreementDb,assertAgreementGuard,andAgreementGuards,agreementEdition} from './agreement-source';
import {agreementScopes,type AgreementDraft,type AgreementScope} from './agreement-types';
import {digest} from './booking-logic';

async function rowFor(id:string){const row=await agreementDb().prepare('SELECT * FROM agreements WHERE id=?').bind(agreementId(id)).first<any>();if(!row)throw new AgreementError('AGREEMENT_NOT_FOUND',404);return row;}
function view(row:any){try{return {id:row.id,revision:row.revision,draft:normalizeAgreementDraft(JSON.parse(row.draft)),publishedEdition:row.published_edition,active:row.active===1,updatedBy:row.updated_by,updatedAt:row.updated_at};}catch{throw new AgreementError('AGREEMENT_SOURCE_INVALID',409);}}
function authority(user:PortalUser,access:StaffAccess,publish=false){const permission=publish?'agreements.publish':'agreements.write';if(!permits(access,permission))throw new AgreementError('AGREEMENT_FORBIDDEN',403);return staffPermissionGuard(user.userId,permission,access);}
function versionGuard(row:any):AuthorizationGuard{return {sql:'EXISTS(SELECT 1 FROM agreements WHERE id=? AND revision=? AND published_edition=? AND active=?)',args:[row.id,row.revision,row.published_edition,row.active]};}
async function assetsFor(document:AgreementDraft){
 const ids=[...new Set(document.blocks.filter(block=>block.kind==='IMAGE').map(block=>block.assetId))];
 const rows=(await agreementDb().prepare("SELECT id,purpose,status,revision,sha256,name FROM site_assets WHERE id IN(SELECT value FROM json_each(?)) ORDER BY id").bind(JSON.stringify(ids)).all<any>()).results;
 if(ids.some(id=>!rows.some(row=>row.id===id&&row.status==='READY'&&row.purpose==='IMAGE')))throw new AgreementError('AGREEMENT_IMAGE_UNAVAILABLE',409);
 const vector=rows.map(row=>({id:row.id,revision:row.revision,sha256:row.sha256}));
 return {rows,guard:{sql:"NOT EXISTS(SELECT 1 FROM json_each(?) r WHERE NOT EXISTS(SELECT 1 FROM site_assets a WHERE a.id=json_extract(r.value,'$.id') AND a.revision=json_extract(r.value,'$.revision') AND a.sha256=json_extract(r.value,'$.sha256') AND a.status='READY' AND a.purpose='IMAGE'))",args:[JSON.stringify(vector)]},vector};
}
function imageReferences(document:AgreementDraft,id:string,revision:number,edition:'DRAFT'|'PUBLISHED'){
 const refs=document.blocks.filter(block=>block.kind==='IMAGE').map(block=>({key:block.id,assetId:block.assetId}));
 const statements=edition==='DRAFT'?[agreementDb().prepare("DELETE FROM site_content_refs WHERE document_kind='AGREEMENT' AND document_id=? AND edition='DRAFT'").bind(id)]:[];
 statements.push(agreementDb().prepare("INSERT INTO site_content_refs(document_kind,document_id,edition,revision,ref_key,ref_kind,ref_id,active,product_id,page_id) SELECT 'AGREEMENT',?,?,?,json_extract(value,'$.key'),'ASSET',json_extract(value,'$.assetId'),1,NULL,NULL FROM json_each(?)").bind(id,edition,revision,JSON.stringify(refs)));
 return statements;
}
export async function agreementAdminOverview(params:URLSearchParams,user:PortalUser,access:StaffAccess){
 if(!permits(access,'agreements.read'))throw new AgreementError('AGREEMENT_FORBIDDEN',403);
 const guard=staffPermissionGuard(user.userId,'agreements.read',access),search=agreementText(params.get('q')??'',100,'q'),id=params.get('id');
 const rows=(await agreementDb().prepare('SELECT * FROM agreements WHERE '+guard.sql+" AND (?='' OR instr(lower(draft),lower(?))>0) ORDER BY updated_at DESC,id LIMIT 501").bind(...guard.args,search,search).all<any>()).results;
 if(rows.length>500)throw new AgreementError('AGREEMENT_LIMIT',413);
 let detail:any=null;if(id){const row=await rowFor(id),published=row.published_edition?await agreementEdition(row.id,row.published_edition):null;
  const events=(await agreementDb().prepare('SELECT id,operation,actor,reason,created_at FROM agreement_events WHERE agreement_id=? AND '+guard.sql+' ORDER BY created_at DESC,id DESC LIMIT 100').bind(id,...guard.args).all<any>()).results;
  detail={...view(row),published:published?{edition:published.row.edition,hash:published.row.content_hash,document:published.document}:null,events};
 }
 await assertAgreementGuard(guard,'AGREEMENT_FORBIDDEN');
 return {agreements:rows.map(row=>{const {draft,...metadata}=view(row);return {...metadata,name:draft.name,scopes:draft.scopes,forcedRead:draft.forcedRead};}),detail,canEdit:permits(access,'agreements.write'),canPublish:permits(access,'agreements.publish')};
}
export async function agreementAdminAssets(params:URLSearchParams,user:PortalUser,access:StaffAccess){
 const guard=authority(user,access),q=agreementText(params.get('q')??'',100,'q'),page=agreementInteger(Number(params.get('page')??1),'page',1,1000);
 const rows=(await agreementDb().prepare("SELECT id,name,mime,bytes,sha256,revision FROM site_assets WHERE purpose='IMAGE' AND status='READY' AND (?='' OR instr(lower(name),lower(?))>0) AND "+guard.sql+' ORDER BY created_at DESC,id LIMIT 40 OFFSET ?').bind(q,q,...guard.args,(page-1)*40).all<any>()).results;
 return {images:rows,page,pageSize:40};
}
export async function agreementPublishPreview(id:string,revision:number,operation:'PUBLISH'|'WITHDRAW',user:PortalUser,access:StaffAccess){
 const authorization=authority(user,access,true);agreementInteger(revision,'revision',1);if(!['PUBLISH','WITHDRAW'].includes(operation))throw new AgreementError('AGREEMENT_INVALID');
 const row=await rowFor(id);if(row.revision!==revision)throw new AgreementError('AGREEMENT_CHANGED',409);
 if(operation==='WITHDRAW'&&row.active!==1)throw new AgreementError('AGREEMENT_CHANGED',409);
 const before=row.published_edition?(await agreementEdition(id,row.published_edition)).document:null;
 const document=operation==='PUBLISH'?agreementPublication(view(row).draft):null,assets=document?await assetsFor({...document,remarks:''}):{rows:[],vector:[],guard:{sql:'1=1',args:[]}},scopes=agreementScopes.filter(scope=>row.active===1&&before?.scopes.includes(scope)||document?.scopes.includes(scope));
 const allStates=(await agreementDb().prepare('SELECT scope,revision FROM agreement_states ORDER BY scope').all<any>()).results;
 if(allStates.length!==2||allStates.some(state=>!agreementScopes.includes(state.scope)||!Number.isSafeInteger(state.revision)))throw new AgreementError('AGREEMENT_SOURCE_INVALID',409);
 const states=allStates.filter(state=>scopes.includes(state.scope));
 const hash=document?await agreementContentHash(document):null,edition=operation==='PUBLISH'?row.published_edition+1:row.published_edition;
 const review={operation,id,revision,active:row.active===1,publishedEdition:row.published_edition,edition,hash,before,document,scopes,states,images:assets.vector};
 await assertAgreementGuard(authorization,'AGREEMENT_FORBIDDEN');
 return {...review,reviewHash:await digest(review)};
}
async function replay(actor:string,key:string,fingerprint:string,authorization:AuthorizationGuard){
 const event=await agreementDb().prepare('SELECT fingerprint,result FROM agreement_events WHERE actor=? AND request_key=?').bind(actor,key).first<any>();if(!event)return null;
 await assertAgreementGuard(authorization,'AGREEMENT_FORBIDDEN');if(event.fingerprint!==fingerprint)throw new AgreementError('AGREEMENT_REQUEST_CONFLICT',409);return {...JSON.parse(event.result),replayed:true};
}
async function commit(input:{actor:string;key:string;fingerprint:string;id:string;operation:string;reason:string;before:any;after:any;result:any},statements:D1PreparedStatement[],guard:AuthorizationGuard,authorization:AuthorizationGuard){
 const fresh=andAgreementGuards(guard,{sql:'NOT EXISTS(SELECT 1 FROM agreement_events WHERE actor=? AND request_key=?)',args:[input.actor,input.key]});
 statements.push(agreementDb().prepare('INSERT INTO agreement_events(id,agreement_id,operation,actor,request_key,fingerprint,reason,before_json,after_json,result,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),input.id,input.operation,input.actor,input.key,input.fingerprint,input.reason,JSON.stringify(input.before),JSON.stringify(input.after),JSON.stringify(input.result),Date.now()));
 try{await authorizedBatch(agreementDb(),statements,fresh);}catch(error){const old=await replay(input.actor,input.key,input.fingerprint,authorization);if(old)return old;if(String(error).includes('mutation_guard_valid')||String(error).includes('역할 또는 이용 상태'))throw new AgreementError('AGREEMENT_CHANGED',409);throw error;}
 return {...input.result,replayed:false};
}
export async function mutateAgreement(input:any,user:PortalUser,access:StaffAccess){
 agreementRecord(input,['op','id','revision','document','reason','reviewed','reviewHash','requestKey']);
 if(!['SAVE','PUBLISH','WITHDRAW'].includes(input.op))throw new AgreementError('AGREEMENT_INVALID');
 if(input.op==='SAVE'&&(input.reviewed!==undefined||input.reviewHash!==undefined)||input.op!=='SAVE'&&input.document!==undefined)throw new AgreementError('AGREEMENT_INVALID');
 const publish=input.op!=='SAVE',authorization=authority(user,access,publish),key=agreementId(input.requestKey,'requestKey'),reason=agreementText(input.reason,1000,'reason',true,true),revision=agreementInteger(input.revision,'revision'),id=input.id===undefined?'':agreementId(input.id),document=publish?undefined:normalizeAgreementDraft(input.document);
 if(reason.length<2||publish&&(input.reviewed!==true||typeof input.reviewHash!=='string'||!/^[a-f0-9]{64}$/.test(input.reviewHash)))throw new AgreementError('AGREEMENT_REVIEW_REQUIRED');
 const fingerprint=await digest({op:input.op,id,revision,reason,...(document?{document}:{reviewHash:input.reviewHash})}),old=await replay(user.userId,key,fingerprint,authorization);if(old)return old;
 if(!publish){
  if(!document||(!id)!==(revision===0))throw new AgreementError('AGREEMENT_INVALID');
  const before=id?await rowFor(id):null;if(before&&before.revision!==revision)throw new AgreementError('AGREEMENT_CHANGED',409);
  const finalId=id||crypto.randomUUID(),assets=await assetsFor(document),now=Date.now(),after={id:finalId,revision:revision+1,draft:document,publishedEdition:before?.published_edition??0,active:before?.active===1,updatedBy:user.userId,updatedAt:now},guard=andAgreementGuards(authorization,assets.guard,before?versionGuard(before):{sql:'NOT EXISTS(SELECT 1 FROM agreements WHERE id=?) AND (SELECT COUNT(*) FROM agreements)<500',args:[finalId]}),result={id:finalId,revision:after.revision};
  const statement=before?agreementDb().prepare('UPDATE agreements SET draft=?,revision=?,updated_by=?,updated_at=? WHERE id=?').bind(JSON.stringify(document),after.revision,user.userId,now,finalId):agreementDb().prepare('INSERT INTO agreements(id,draft,revision,published_edition,active,updated_by,updated_at) VALUES(?,?,1,0,0,?,?)').bind(finalId,JSON.stringify(document),user.userId,now);
  return commit({actor:user.userId,key,fingerprint,id:finalId,operation:before?'SAVE':'CREATE',reason,before:before?view(before):null,after,result},[statement,...imageReferences(document,finalId,after.revision,'DRAFT')],guard,authorization);
 }
 if(!id||revision<1||input.document!==undefined)throw new AgreementError('AGREEMENT_INVALID');
 const preview=await agreementPublishPreview(id,revision,input.op,user,access);if(preview.reviewHash!==input.reviewHash)throw new AgreementError('AGREEMENT_CHANGED',409);
 const row=await rowFor(id),guards=[authorization,versionGuard(row)],statements:D1PreparedStatement[]=[],now=Date.now();
 for(const state of preview.states)if(preview.scopes.includes(state.scope)){guards.push({sql:'EXISTS(SELECT 1 FROM agreement_states WHERE scope=? AND revision=?)',args:[state.scope,state.revision]});statements.push(agreementDb().prepare('UPDATE agreement_states SET revision=revision+1 WHERE scope=?').bind(state.scope));}
 if(input.op==='PUBLISH'){
  const publicDocument=preview.document!,assets=await assetsFor({...publicDocument,remarks:''});if(JSON.stringify(assets.vector)!==JSON.stringify(preview.images))throw new AgreementError('AGREEMENT_CHANGED',409);guards.push(assets.guard,{sql:'NOT EXISTS(SELECT 1 FROM agreement_editions WHERE agreement_id=? AND edition=?)',args:[id,preview.edition]});
  for(const scope of publicDocument.scopes)guards.push({sql:"(SELECT COUNT(*) FROM agreements a JOIN agreement_editions e ON e.agreement_id=a.id AND e.edition=a.published_edition WHERE a.active=1 AND a.id<>? AND EXISTS(SELECT 1 FROM json_each(e.document,'$.scopes') sc WHERE sc.value=?))<16",args:[id,scope]});
  statements.push(agreementDb().prepare('INSERT INTO agreement_editions(agreement_id,edition,document,content_hash,created_by,created_at) VALUES(?,?,?,?,?,?)').bind(id,preview.edition,JSON.stringify(publicDocument),preview.hash,user.userId,now),agreementDb().prepare('UPDATE agreements SET published_edition=?,active=1,revision=revision+1,updated_by=?,updated_at=? WHERE id=?').bind(preview.edition,user.userId,now,id),...imageReferences({...publicDocument,remarks:''},id+'--'+preview.edition,preview.edition,'PUBLISHED'));
 }else statements.push(agreementDb().prepare('UPDATE agreements SET active=0,revision=revision+1,updated_by=?,updated_at=? WHERE id=?').bind(user.userId,now,id));
 const result={id,revision:revision+1,publishedEdition:preview.edition,active:input.op==='PUBLISH'};
 return commit({actor:user.userId,key,fingerprint,id,operation:input.op,reason,before:view(row),after:result,result},statements,andAgreementGuards(...guards),authorization);
}
