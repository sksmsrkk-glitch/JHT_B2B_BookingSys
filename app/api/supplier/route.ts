import {getChatGPTUser} from '@/app/chatgpt-auth';
import {vendorContext,vendorMemberships,vendorGuard} from '@/lib/vendor-access';
import {vendorOrderList,vendorOrderDetail,vendorFinance,respondVendorOrder} from '@/lib/vendor-orders';
import {accessId,ExternalAccessError} from '@/lib/external-access-core';
import {externalDb,accessRequestBody,accessHeaders,accessFailure} from '@/lib/external-access-store';
async function api(request:Request){try{
 const input=request.method==='POST'?await accessRequestBody(request):null,user=await getChatGPTUser();if(!user)throw new ExternalAccessError('SIGN_IN_REQUIRED',401);const url=new URL(request.url);let result:any;
 if(request.method==='GET'){
  const view=url.searchParams.get('view')||'memberships';if(view==='memberships')result={memberships:await vendorMemberships(user)};else{
   if(!['orders','order','finance','resources'].includes(view))throw new ExternalAccessError('INVALID_OPERATION');const context=await vendorContext(user,accessId(url.searchParams.get('account')),view==='finance'?'finance.read':view==='resources'?'resources.read':'orders.read');
   if(view==='orders')result=await vendorOrderList(context,url.searchParams);else if(view==='order')result={order:await vendorOrderDetail(context,accessId(url.searchParams.get('id')))};else if(view==='finance')result=await vendorFinance(context);else{
    const after=url.searchParams.get('after')||'';if(after)accessId(after);const guard=vendorGuard(context,'resources.read','r.id'),rows=(await externalDb().prepare("SELECT r.id,r.name,r.supplier_sku AS sku,r.product_code AS productCode FROM supplier_resources r WHERE r.supplier_id=? AND r.status='ACTIVE' AND r.id>? AND ("+guard.sql+') ORDER BY r.id LIMIT 51').bind(context.supplierId,after,...guard.args).all<any>()).results,page=rows.slice(0,50);result={resources:page,nextAfter:rows.length>50?page.at(-1)!.id:null};
   }
  }
 }else if(request.method==='POST'){if(request.headers.get('origin')!==url.origin||!request.headers.get('content-type')?.includes('application/json'))throw new ExternalAccessError('SAME_ORIGIN_REQUIRED',403);if(request.headers.get('X-JHT-Subject')!==user.userId)throw new ExternalAccessError('SIGN_IN_REQUIRED',401);result=await respondVendorOrder(input,user);}else throw new ExternalAccessError('METHOD_NOT_ALLOWED',405);
 return Response.json(result,{headers:accessHeaders});
}catch(e){return accessFailure(e);}}
export const GET=api;
export const POST=api;
