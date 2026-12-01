import {discardUnusedVoucherBody} from './voucher-http';
import {getChatGPTUser} from '@/app/chatgpt-auth';
import {staffAccess,permits,authorizationFor} from './staff-access';
import type {Permission} from './permissions';
import {purchaseDb as db} from './procurement-source';
import {AppError} from './booking-logic';
import {VoucherTemplateError,vtId} from './voucher-template-core';
import {voucherPrivateHeaders} from './voucher-templates';
import {voucherDeliveryRead,sendVoucherDelivery,reconcileVoucherDelivery,voucherDeliveryFile} from './voucher-delivery';
export async function voucherDeliveryApi(request:Request){try{const user=await getChatGPTUser();if(!user)throw new AppError('VT_SIGN_IN',401);const access=await staffAccess(user);if(!permits(access,'documents.send'))throw new AppError('VT_PERMISSION',403);const q=new URL(request.url).searchParams;let input:any={};
 if(request.method==='POST'){if(request.headers.get('Origin')!==new URL(request.url).origin)throw new AppError('VT_ORIGIN',403);if(!request.headers.get('content-type')?.startsWith('application/json'))throw new AppError('VT_INPUT',415);if(Number(request.headers.get('content-length')??0)>10000)throw new AppError('VT_SIZE',413);const raw=await request.text();if(raw.length>10000)throw new AppError('VT_SIZE',413);try{input=JSON.parse(raw);}catch{throw new AppError('VT_INPUT');}}
 else if(request.method!=='GET')throw new AppError('VT_INPUT',405);
 const stored=q.get('mode')==='operation'?await db().prepare('SELECT kind,document FROM voucher_deliveries WHERE actor=? AND request_key=?').bind(user.userId,q.get('key')??'').first<any>():q.get('mode')==='file'||input.op==='RECONCILE'?await db().prepare('SELECT kind,document FROM voucher_deliveries WHERE id=?').bind(vtId(input.id??q.get('id'))).first<any>():null;if((q.get('mode')==='file'||input.op==='RECONCILE')&&!stored)throw new AppError('VT_NOT_FOUND',404);const kind=stored?.kind??input.kind??q.get('kind'),event=stored?JSON.parse(stored.document).event:input.event??q.get('event'),permissions:Permission[]=['documents.send',...(kind==='SUPPLIER'?['procurement.read' as Permission]:[]),...(request.method==='POST'&&input.op==='SEND'&&event==='NEW_ORDER'?['procurement.write','documents.generate'] as Permission[]:[])];if(!permissions.every(p=>permits(access,p)))throw new AppError('VT_PERMISSION',403);const guard=authorizationFor(access,user.userId,permissions);
 if(request.method==='GET'&&q.get('mode')==='file')return await voucherDeliveryFile(q,user,guard);
 if(request.headers.get('X-JHT-Subject')!==user.userId)throw new AppError('VT_SESSION',401);
 if(request.method==='GET')return Response.json(await voucherDeliveryRead(q,user,guard),{headers:voucherPrivateHeaders});
 if(input.op==='SEND')return Response.json(await sendVoucherDelivery(input,user,guard,new URL(request.url).origin),{headers:voucherPrivateHeaders});if(input.op==='RECONCILE')return Response.json(await reconcileVoucherDelivery(input,guard,new URL(request.url).origin),{headers:voucherPrivateHeaders});throw new AppError('VT_INPUT');
 }catch(e){const known=e instanceof AppError||e instanceof VoucherTemplateError;return Response.json({error:known?e.message:'VT_FAILED'},{status:known?e.status:500,headers:voucherPrivateHeaders});}finally{await discardUnusedVoucherBody(request);}}
