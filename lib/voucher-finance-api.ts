import {discardUnusedVoucherBody} from './voucher-http';
import {getChatGPTUser} from '@/app/chatgpt-auth';
import {staffAccess,permits,authorizationFor} from './staff-access';
import type {Permission} from './permissions';
import {AppError} from './booking-logic';
import {VoucherTemplateError} from './voucher-template-core';
import {voucherPrivateHeaders} from './voucher-templates';
import {voucherFinanceRead,generateVoucherFinance,downloadVoucherFinance} from './voucher-finance';
export async function voucherFinanceApi(request:Request){try{const user=await getChatGPTUser();if(!user)throw new AppError('VT_SIGN_IN',401);const access=await staffAccess(user),permissions:Permission[]=['finance.read','documents.read',...(request.method==='POST'?['documents.generate' as Permission]:[])];if(!permissions.every(p=>permits(access,p)))throw new AppError('VT_PERMISSION',403);const guard=authorizationFor(access,user.userId,permissions),q=new URL(request.url).searchParams;
 if(request.method==='GET'&&['download','asset'].includes(q.get('mode')??''))return await downloadVoucherFinance(q,guard);
 if(request.headers.get('X-JHT-Subject')!==user.userId)throw new AppError('VT_SESSION',401);
 if(request.method==='GET')return Response.json(await voucherFinanceRead(q,user.userId,guard),{headers:voucherPrivateHeaders});
 if(request.method!=='POST')throw new AppError('VT_INPUT',405);if(request.headers.get('Origin')!==new URL(request.url).origin)throw new AppError('VT_ORIGIN',403);if(!request.headers.get('content-type')?.startsWith('application/json'))throw new AppError('VT_INPUT',415);const raw=await request.text();if(raw.length>10000)throw new AppError('VT_SIZE',413);let input;try{input=JSON.parse(raw);}catch{throw new AppError('VT_INPUT');}return Response.json(await generateVoucherFinance(input,user.userId,guard),{headers:voucherPrivateHeaders});
 }catch(e){const known=e instanceof AppError||e instanceof VoucherTemplateError;return Response.json({error:known?e.message:'VT_FAILED'},{status:known?e.status:500,headers:voucherPrivateHeaders});}finally{await discardUnusedVoucherBody(request);}}
