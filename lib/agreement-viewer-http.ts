import {getChatGPTUser} from '@/app/chatgpt-auth';
import {staffAccess,staffPermissionGuard,permits} from './staff-access';
import {AppError} from './booking-logic';
import {AgreementError,agreementId,agreementInteger,agreementText} from './agreement-core';
import {agreementConsentHistory,agreementAcceptedDocument,agreementImage,agreementImagePickerPreview,type AgreementViewerContext} from './agreement-viewer';
import {storeSiteImage,resumeSiteImage} from './site-assets';
import {agreementDb,andAgreementGuards} from './agreement-source';
import {agreementRequestBody} from './agreement-http';
import {agreementRecord} from './agreement-core';
import {inspectMedia,mediaSha} from './media-file';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
function failure(error:any){return Response.json({error:error instanceof AgreementError?error.code:'AGREEMENT_UNAVAILABLE'},{status:error instanceof AgreementError?error.status:500,headers});}
function parameters(params:URLSearchParams,allowed:string[]){if([...params.keys()].some(key=>!allowed.includes(key)||params.getAll(key).length!==1))throw new AgreementError('AGREEMENT_INVALID');}
function context(params:URLSearchParams,required=true):AgreementViewerContext|undefined{
 const booking=params.get('bookingId'),agency=params.get('agencyId');if(booking&&agency||required&&!booking&&!agency)throw new AgreementError('AGREEMENT_INVALID');
 return booking?{kind:'BOOKING',id:agreementId(booking)}:agency?{kind:'APPLICATION',id:agreementId(agency)}:undefined;
}
async function identity(request:Request){const user=await getChatGPTUser();if(!user)throw new AgreementError('AGREEMENT_SIGN_IN_REQUIRED',401);if(request.headers.has('X-JHT-Subject')&&request.headers.get('X-JHT-Subject')!==user.userId)throw new AgreementError('AGREEMENT_SIGN_IN_REQUIRED',401);return user;}
const edition=(params:URLSearchParams)=>{const raw=params.get('edition');if(raw===null||!/^\d+$/.test(raw))throw new AgreementError('AGREEMENT_INVALID');return agreementInteger(Number(raw),'edition',1);};
export async function agreementHistoryRequest(request:Request){try{const user=await identity(request),params=new URL(request.url).searchParams;parameters(params,['bookingId','agencyId','after']);return Response.json(await agreementConsentHistory(context(params)!,user,params.get('after')??undefined),{headers});}catch(error){return failure(error);}}
export async function agreementArchiveRequest(request:Request){try{const user=await identity(request),params=new URL(request.url).searchParams;parameters(params,['bookingId','agencyId','consentId','id','edition']);return Response.json(await agreementAcceptedDocument(context(params)!,agreementId(params.get('consentId')),agreementId(params.get('id')),edition(params),user),{headers});}catch(error){return failure(error);}}
export async function agreementImageRequest(request:Request){try{
 const params=new URL(request.url).searchParams;parameters(params,['id','assetId','edition','draft','bookingId','agencyId','consentId']);const target=context(params,false),draft=params.has('draft');
 if(draft&&(params.get('draft')!=='1'||params.has('edition')||target||params.has('consentId'))||!!target!==params.has('consentId'))throw new AgreementError('AGREEMENT_INVALID');
 const user=await getChatGPTUser();if(user&&request.headers.has('X-JHT-Subject')&&request.headers.get('X-JHT-Subject')!==user.userId)throw new AgreementError('AGREEMENT_SIGN_IN_REQUIRED',401);
 return await agreementImage({id:agreementId(params.get('id')),assetId:agreementId(params.get('assetId')),...(draft?{draft:true}:{edition:edition(params)}),...(target?{context:target,consentId:agreementId(params.get('consentId'))}:{})},user);
}catch(error){return failure(error);}}
async function imageBody(request:Request){const reader=request.body?.getReader(),chunks:Uint8Array[]=[];let size=0,oversized=false;if(reader)for(;;){const next=await reader.read();if(next.done)break;size+=next.value.byteLength;if(size>1048576){oversized=true;chunks.length=0;}else if(!oversized)chunks.push(next.value);}if(oversized)throw new AgreementError('AGREEMENT_TOO_LARGE',413);if(!size)throw new AgreementError('AGREEMENT_IMAGE_INVALID');const bytes=new Uint8Array(size);let offset=0;for(const part of chunks){bytes.set(part,offset);offset+=part.byteLength;}return bytes;}
export async function agreementImageAdminRequest(request:Request){try{
 const bytes=request.method==='POST'?await imageBody(request):null,user=await identity(request),params=new URL(request.url).searchParams;
 if(request.method==='GET'){parameters(params,['assetId']);return await agreementImagePickerPreview(agreementId(params.get('assetId')),user);}
 if(request.method!=='POST')throw new AgreementError('AGREEMENT_METHOD_NOT_ALLOWED',405);if(params.size||request.headers.get('origin')!==new URL(request.url).origin)throw new AgreementError('AGREEMENT_SAME_ORIGIN_REQUIRED',403);
 if(request.headers.get('X-JHT-Subject')!==user.userId)throw new AgreementError('AGREEMENT_SIGN_IN_REQUIRED',401);
 const access=await staffAccess(user);if(!permits(access,'agreements.write'))throw new AgreementError('AGREEMENT_FORBIDDEN',403);
 const mime=(request.headers.get('content-type')??'').split(';')[0].trim().toLowerCase();if(!['image/png','image/jpeg'].includes(mime))throw new AgreementError('AGREEMENT_IMAGE_INVALID');
 let name;try{name=agreementText(decodeURIComponent(request.headers.get('X-JHT-File-Name')??''),150,'name',true);}catch{throw new AgreementError('AGREEMENT_IMAGE_INVALID');}
 const key=agreementId(request.headers.get('X-JHT-Request-Key'),'requestKey');try{inspectMedia(bytes!,mime,'image');}catch{throw new AgreementError('AGREEMENT_IMAGE_INVALID');}
 try{const result=await storeSiteImage(user.userId,{purpose:'IMAGE',name,key,mime,bytes:bytes!,sha256:await mediaSha(bytes!)},staffPermissionGuard(user.userId,'agreements.write',access));return Response.json({...result,file:{...result.file,url:'/api/admin/agreements/image?assetId='+encodeURIComponent(result.file.id)}},{headers});}catch(error){if(error instanceof AppError)throw new AgreementError(error.status===409?'AGREEMENT_REQUEST_CONFLICT':'AGREEMENT_IMAGE_UNAVAILABLE',error.status);throw error;}
}catch(error){return failure(error);}}
export async function agreementImageResumeRequest(request:Request){try{
 const input=await agreementRequestBody(request),user=await identity(request),url=new URL(request.url);agreementRecord(input,['key']);const key=agreementId(input.key,'key');
 if(request.method!=='POST')throw new AgreementError('AGREEMENT_METHOD_NOT_ALLOWED',405);if(url.search||request.headers.get('origin')!==url.origin||!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')??''))throw new AgreementError('AGREEMENT_SAME_ORIGIN_REQUIRED',403);
 if(request.headers.get('X-JHT-Subject')!==user.userId)throw new AgreementError('AGREEMENT_SIGN_IN_REQUIRED',401);const access=await staffAccess(user);if(!permits(access,'agreements.write'))throw new AgreementError('AGREEMENT_FORBIDDEN',403);
 const row=await agreementDb().prepare('SELECT id,purpose FROM site_assets WHERE actor=? AND request_key=?').bind(user.userId,key).first<any>();if(row&&row.purpose!=='IMAGE')throw new AgreementError('AGREEMENT_FORBIDDEN',403);
 const guard=andAgreementGuards(staffPermissionGuard(user.userId,'agreements.write',access),{sql:"NOT EXISTS(SELECT 1 FROM site_assets WHERE actor=? AND request_key=? AND purpose<>'IMAGE')",args:[user.userId,key]});
 try{const result=await resumeSiteImage(user.userId,{op:'RESUME_UPLOAD',key},guard);return Response.json({...result,...('file' in result?{file:{...result.file,url:'/api/admin/agreements/image?assetId='+encodeURIComponent(result.file.id)}}:{})},{headers});}catch(error){if(error instanceof AppError)throw new AgreementError(error.status===409?'AGREEMENT_REQUEST_CONFLICT':'AGREEMENT_IMAGE_UNAVAILABLE',error.status);throw error;}
}catch(error){return failure(error);}}
