import {discardUnusedVoucherBody} from './voucher-http';
import {getChatGPTUser} from '@/app/chatgpt-auth';
import {staffAccess,permits,authorizationFor} from './staff-access';
import {AppError} from './booking-logic';
import {VoucherTemplateError} from './voucher-template-core';
import {previewVoucherTemplate} from './voucher-template-preview';
import {voucherTemplateAdmin,saveVoucherTemplate,uploadVoucherTemplateAsset,readVoucherTemplateAsset,retireVoucherTemplateAsset,voucherPrivateHeaders} from './voucher-templates';
export async function voucherTemplateApi(request:Request,asset=false){try{
 if(!['GET','POST'].includes(request.method))return Response.json({error:'VT_INPUT'},{status:405,headers:voucherPrivateHeaders});
 const user=await getChatGPTUser();if(!user)throw new AppError('VT_SIGN_IN',401);if((!asset||request.method==='POST'||request.headers.has('X-JHT-Subject'))&&request.headers.get('X-JHT-Subject')!==user.userId)throw new AppError('VT_SESSION',401);const access=await staffAccess(user);if(!permits(access,'documents.settings'))throw new AppError('VT_PERMISSION',403);const guard=authorizationFor(access,user.userId,['documents.settings']);
 if(request.method==='GET'){const q=new URL(request.url).searchParams;if(asset)return await readVoucherTemplateAsset(q.get('id')??'',guard);return Response.json(await voucherTemplateAdmin(q,user.userId,guard),{headers:voucherPrivateHeaders});}
 if(request.headers.get('Origin')!==new URL(request.url).origin)throw new AppError('VT_ORIGIN',403);
 if(asset)return Response.json(await uploadVoucherTemplateAsset(request,user.userId,guard),{headers:voucherPrivateHeaders});
 if(!request.headers.get('content-type')?.startsWith('application/json'))throw new AppError('VT_INPUT',415);if(Number(request.headers.get('content-length')??0)>400000)throw new AppError('VT_SIZE',413);const raw=await request.text();if(raw.length>160000)throw new AppError('VT_SIZE',413);let input:any;try{input=JSON.parse(raw);}catch{throw new AppError('VT_INPUT');}
 if(input?.op==='PREVIEW')return await previewVoucherTemplate(input,guard);
 return Response.json(input?.op==='RETIRE_ASSET'?await retireVoucherTemplateAsset(input,user.userId,guard):await saveVoucherTemplate(input,user.userId,guard),{headers:voucherPrivateHeaders});
 }catch(error){const known=error instanceof AppError||error instanceof VoucherTemplateError;return Response.json({error:known?error.message:'VT_FAILED'},{status:known?error.status:500,headers:voucherPrivateHeaders});}finally{await discardUnusedVoucherBody(request);}}
