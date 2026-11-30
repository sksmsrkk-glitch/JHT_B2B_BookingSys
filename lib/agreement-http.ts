import {getChatGPTUser} from '@/app/chatgpt-auth';
import {staffAccess} from './staff-access';
import {AgreementError,agreementLocale,agreementScope,agreementId,agreementInteger} from './agreement-core';
import {agreementAdminOverview,agreementAdminAssets,agreementPublishPreview,mutateAgreement} from './agreement-admin';
import {publicAgreementList,currentAgreementDocument} from './agreement-source';
import {acknowledgeAgreement} from './agreement-reads';
import {agreementAdminEdition,agreementAdminEditionHistory} from './agreement-viewer';

export const agreementHeaders={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
function failure(error:any){const known=error instanceof AgreementError;return Response.json({error:known?error.code:'AGREEMENT_UNAVAILABLE',...(known&&error.path?{path:error.path}:{})},{status:known?error.status:500,headers:agreementHeaders});}
function fields(params:URLSearchParams,allowed:string[]){if([...params.keys()].some(key=>!allowed.includes(key)||params.getAll(key).length!==1))throw new AgreementError('AGREEMENT_INVALID');}
const queryInteger=(value:string|null,path:string,min=0)=>{if(value===null||!/^\d+$/.test(value))throw new AgreementError('AGREEMENT_INVALID',400,path);return agreementInteger(Number(value),path,min);};
/** Drain a bounded POST before denials; keep no more than 512 KiB in memory. */
export async function agreementRequestBody(request:Request){
 const chunks:Uint8Array[]=[],reader=request.body?.getReader();let size=0,tooLarge=false;
 if(reader)for(;;){const part=await reader.read();if(part.done)break;size+=part.value.byteLength;if(size>524288){tooLarge=true;chunks.length=0;}else if(!tooLarge)chunks.push(part.value);}
 if(tooLarge)throw new AgreementError('AGREEMENT_TOO_LARGE',413);
 const bytes=new Uint8Array(size);let offset=0;for(const part of chunks){bytes.set(part,offset);offset+=part.byteLength;}
 try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{throw new AgreementError('AGREEMENT_INVALID');}
}
export async function agreementAdminApi(request:Request){try{
 const input=request.method==='POST'?await agreementRequestBody(request):null,user=await getChatGPTUser();if(!user)throw new AgreementError('AGREEMENT_SIGN_IN_REQUIRED',401);
 if(request.headers.has('X-JHT-Subject')&&request.headers.get('X-JHT-Subject')!==user.userId)throw new AgreementError('AGREEMENT_SIGN_IN_REQUIRED',401);
 const url=new URL(request.url),access=await staffAccess(user);let result;
 if(request.method==='GET'){
  fields(url.searchParams,['mode','id','revision','operation','q','page','edition','locale','before']);const mode=url.searchParams.get('mode')??'overview';
  if(mode==='assets')result=await agreementAdminAssets(url.searchParams,user,access);
  else if(mode==='preview'){const operation=url.searchParams.get('operation');if(!['PUBLISH','WITHDRAW'].includes(operation??''))throw new AgreementError('AGREEMENT_INVALID');result=await agreementPublishPreview(agreementId(url.searchParams.get('id')),queryInteger(url.searchParams.get('revision'),'revision',1),operation as 'PUBLISH'|'WITHDRAW',user,access);}
  else if(mode==='edition')result=await agreementAdminEdition(agreementId(url.searchParams.get('id')),queryInteger(url.searchParams.get('edition'),'edition',1),agreementLocale(url.searchParams.get('locale')??'en'),user);
  else if(mode==='editions')result=await agreementAdminEditionHistory(agreementId(url.searchParams.get('id')),url.searchParams.has('before')?queryInteger(url.searchParams.get('before'),'before',1):undefined,user);
  else if(mode==='overview')result=await agreementAdminOverview(url.searchParams,user,access);else throw new AgreementError('AGREEMENT_INVALID');
 }else if(request.method==='POST'){
  if(request.headers.get('origin')!==url.origin||!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')??''))throw new AgreementError('AGREEMENT_SAME_ORIGIN_REQUIRED',403);
  if(request.headers.get('X-JHT-Subject')!==user.userId)throw new AgreementError('AGREEMENT_SIGN_IN_REQUIRED',401);
  result=await mutateAgreement(input,user,access);
 }else throw new AgreementError('AGREEMENT_METHOD_NOT_ALLOWED',405);
 return Response.json(result,{headers:agreementHeaders});
}catch(error){return failure(error);}}
export async function agreementPublicApi(request:Request){try{
 if(request.method!=='GET')throw new AgreementError('AGREEMENT_METHOD_NOT_ALLOWED',405);
 const params=new URL(request.url).searchParams;fields(params,['scope','locale','revision','id','edition']);
 const scope=agreementScope(params.get('scope')??'BOOKING'),locale=agreementLocale(params.get('locale')??'en');
 const result=params.has('id')?await currentAgreementDocument(scope,agreementId(params.get('id')),queryInteger(params.get('edition'),'edition',1),locale):await publicAgreementList(scope,locale,params.has('revision')?queryInteger(params.get('revision'),'revision'):undefined);
 return Response.json(result,{headers:agreementHeaders});
}catch(error){return failure(error);}}
export async function agreementReadingApi(request:Request){try{
 const input=await agreementRequestBody(request),user=await getChatGPTUser();if(!user)throw new AgreementError('AGREEMENT_SIGN_IN_REQUIRED',401);
 const url=new URL(request.url);if(request.method!=='POST')throw new AgreementError('AGREEMENT_METHOD_NOT_ALLOWED',405);
 if(request.headers.get('origin')!==url.origin||!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')??''))throw new AgreementError('AGREEMENT_SAME_ORIGIN_REQUIRED',403);
 if(request.headers.get('X-JHT-Subject')!==user.userId)throw new AgreementError('AGREEMENT_SIGN_IN_REQUIRED',401);
 return Response.json(await acknowledgeAgreement(input,user),{headers:agreementHeaders});
}catch(error){return failure(error);}}
