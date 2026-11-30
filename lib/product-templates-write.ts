import {AppError,digest} from './booking-logic';
import {authorizedBatch} from './authorization-transaction';
import {readCopySource,copyTranslationGuard} from './product-copy-source';
import {sourceLocaleOf} from './product-language';
import {templateMutation,templateFold} from './product-template-types';
import {templateDb,templateBucket,templateScope,templateRow,templateCard,templateVersion,loadTemplateSnapshot,snapshotForTemplate,type TemplateSnapshot} from './product-template-store';
import {templateEventLookup} from './product-templates-read';
import type {PortalUser} from './partners';
import type {StaffAccess} from './staff-access';
const commerceCas="COALESCE((SELECT revision FROM commerce_state WHERE id='global'),0)=?";
export async function saveProductTemplate(value:any,user:PortalUser,access:StaffAccess){
 const input=templateMutation(value),sourceWrite=input.op==='CAPTURE'||input.op==='REFRESH',g=templateScope(user,access,sourceWrite?'CAPTURE':'MANAGE'),db=templateDb(),fingerprint=await digest(input),lookup=()=>templateEventLookup(input.requestKey,user,g,input.id??'');
 const old=await lookup();if(old.event){if(old.event.fingerprint!==fingerprint)throw new AppError('TEMPLATE_KEY_CONFLICT',409);return {...old.view,replayed:true}}
 // EARLY_PREFLIGHT_REPLAY: metadata can change after the initial event lookup.
 try{
 const current=input.id?await templateRow(input.id,g):null;if(input.id&&(!current||current.revision!==input.revision))throw new AppError('TEMPLATE_CHANGED',409);
 const id=current?.id??'pt-'+crypto.randomUUID(),version=input.op==='STATUS'?current.current_version:(current?.current_version??0)+1,nextRevision=(current?.revision??0)+1,now=Date.now(),metadata=input.metadata??JSON.parse(current.metadata);
 let snapshot:TemplateSnapshot|undefined,sourceHash='',sourceRevision=0,sourceId=current?.source_id??'',sourceLocale=current?.source_locale??'ko',demo=!!current?.demo,snapshotKey='',snapshotHash='',snapshotBytes=0;
 const conditions:string[]=[],conditionArgs:any[]=[];
 if(current){conditions.push('EXISTS(SELECT 1 FROM product_templates WHERE id=? AND revision=?)');conditionArgs.push(id,input.revision)}
 if(sourceWrite){
  if(current&&input.sourceId!==current.source_id)throw new AppError('TEMPLATE_INPUT');const source=await readCopySource(input.sourceId!,g);
  if(source.sourceHash!==input.sourceHash||source.product.revision!==input.sourceRevision||source.revision!==input.commerceRevision)throw new AppError('TEMPLATE_CHANGED',409);
  snapshot=snapshotForTemplate(source,metadata);sourceHash=source.sourceHash;sourceRevision=source.product.revision;sourceId=source.product.id;sourceLocale=sourceLocaleOf(source.product);demo=!!source.product.demo;
  const translations=copyTranslationGuard(source);conditions.push(commerceCas,translations.sql);conditionArgs.push(input.commerceRevision,...translations.args);
 }else if(input.op==='UPDATE'){
  const oldVersion=await templateVersion(id,current.current_version,g),oldSnapshot=await loadTemplateSnapshot(oldVersion,g);snapshot=snapshotForTemplate(oldSnapshot.source,metadata);sourceHash=oldVersion.source_hash;sourceRevision=oldVersion.source_revision;
 }
 if(snapshot){
  const bucket=templateBucket(),text=JSON.stringify(snapshot);snapshotBytes=new TextEncoder().encode(text).byteLength;if(snapshotBytes>8388608)throw new AppError('TEMPLATE_LIMIT',413);snapshotHash=await digest(snapshot);snapshotKey='product-templates/'+id+'/'+crypto.randomUUID()+'.json';
  const keys=[...new Set(snapshot.source.media.map(m=>m.object_key))];for(let at=0;at<keys.length;at+=6){const heads=await Promise.all(keys.slice(at,at+6).map(k=>bucket.head(k)));if(heads.some(h=>!h))throw new AppError('TEMPLATE_FILES',409)}
  try{await bucket.put(snapshotKey,text,{httpMetadata:{contentType:'application/json'},customMetadata:{sha256:snapshotHash}})}catch{throw new AppError('TEMPLATE_STORAGE',503)}
 }
 const after={id,revision:nextRevision,current_version:version,status:input.op==='STATUS'?input.status:current?.status??'ACTIVE',source_id:sourceId,source_locale:sourceLocale,product_type:metadata.productType,country_key:templateFold(metadata.country),city_key:templateFold(metadata.city),search_key:templateFold([metadata.name,metadata.description,metadata.country,metadata.city,snapshot?.source.product.title??''].join(' ')),metadata:JSON.stringify(metadata),demo:demo?1:0,created_at:current?.created_at??now,updated_at:now,thumbnail_id:snapshot?(snapshot.source.media.filter(m=>m.placement==='GALLERY'&&m.kind==='image').sort((a,b)=>a.sort-b.sort||a.id.localeCompare(b.id))[0]?.id??null):(current?.thumbnail_id??null)};
 // Status changes do not need to rewrite or reload the immutable blob.
 if(input.op==='STATUS'){after.search_key=current.search_key;after.metadata=current.metadata;}
 const result=templateCard(after),marker=crypto.randomUUID(),statements:D1PreparedStatement[]=[db.prepare('INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN '+(conditions.join(' AND ')||'1=1')+' THEN 1 ELSE 0 END').bind(marker,...conditionArgs)];
 if(current)statements.push(db.prepare('UPDATE product_templates SET revision=?,current_version=?,status=?,source_locale=?,product_type=?,country_key=?,city_key=?,search_key=?,metadata=?,demo=?,updated_at=? WHERE id=?').bind(nextRevision,version,after.status,sourceLocale,metadata.productType,after.country_key,after.city_key,after.search_key,after.metadata,after.demo,now,id));
 else statements.push(db.prepare('INSERT INTO product_templates(id,revision,current_version,status,source_id,source_locale,product_type,country_key,city_key,search_key,metadata,demo,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(id,nextRevision,version,after.status,sourceId,sourceLocale,metadata.productType,after.country_key,after.city_key,after.search_key,after.metadata,after.demo,now,now));
 if(snapshot){
  statements.push(db.prepare('INSERT INTO product_template_versions(template_id,version,metadata,snapshot_key,snapshot_hash,snapshot_bytes,source_id,source_revision,source_hash,source_locale,created_at,created_by) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').bind(id,version,JSON.stringify(metadata),snapshotKey,snapshotHash,snapshotBytes,sourceId,sourceRevision,sourceHash,sourceLocale,now,user.userId));
  if(snapshot.source.media.length)statements.push(db.prepare("INSERT INTO product_template_media_refs(template_id,version,media_id,object_key,placement,kind,mime,name,alt,sort) SELECT ?,?,json_extract(value,'$.id'),json_extract(value,'$.object_key'),json_extract(value,'$.placement'),json_extract(value,'$.kind'),json_extract(value,'$.mime'),json_extract(value,'$.name'),json_extract(value,'$.alt'),json_extract(value,'$.sort') FROM json_each(?)").bind(id,version,JSON.stringify(snapshot.source.media)));
 }
 statements.push(db.prepare('INSERT INTO product_template_events(id,template_id,revision,operation,actor,request_key,fingerprint,request,before_json,after_json,result_json,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),id,nextRevision,input.op,user.userId,input.requestKey,fingerprint,JSON.stringify(input),JSON.stringify(current?templateCard(current):null),JSON.stringify(result),JSON.stringify(result),now),db.prepare('DELETE FROM mutation_guards WHERE id=?').bind(marker));
 try{await authorizedBatch(db,statements,g)}catch(error:any){
  let replay:Awaited<ReturnType<typeof lookup>>|undefined;try{replay=await lookup()}catch{}
  // A transport timeout is ambiguous. Retain its blob instead of deleting a
  // file which a late transaction may still commit. Only known SQL rollback
  // outcomes permit removing this operation's unreferenced private object.
  if(snapshotKey&&(error?.status===409||/UNIQUE constraint failed|CHECK constraint failed/.test(String(error)))){try{if(!await db.prepare('SELECT 1 FROM product_template_versions WHERE snapshot_key=?').bind(snapshotKey).first())await templateBucket().delete(snapshotKey)}catch{}}
  if(replay?.event){if(replay.event.fingerprint!==fingerprint)throw new AppError('TEMPLATE_KEY_CONFLICT',409);return {...replay.view,replayed:true}}
  if(error?.status===409||String(error).includes('mutation_guard_valid'))throw new AppError('TEMPLATE_CHANGED',409);throw error;
 }
 return {viewerSubject:user.userId,requestKey:input.requestKey,operation:{state:'COMMITTED',request:input,result,createdAt:now},replayed:false};
 }catch(error){let replay:Awaited<ReturnType<typeof lookup>>|undefined;try{replay=await lookup()}catch{}if(replay?.event){if(replay.event.fingerprint!==fingerprint)throw new AppError('TEMPLATE_KEY_CONFLICT',409);return {...replay.view,replayed:true}}throw error}
}
