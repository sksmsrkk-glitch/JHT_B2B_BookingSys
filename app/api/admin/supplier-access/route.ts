import {getChatGPTUser} from '@/app/chatgpt-auth';
import {staffAccess,permits} from '@/lib/staff-access';
import {vendorAdminOverview,mutateVendorAccess} from '@/lib/vendor-access';
import {sharePreview,mutateShare,adminShareOrders} from '@/lib/vendor-orders';
import {ExternalAccessError} from '@/lib/external-access-core';
import {accessRequestBody,accessHeaders,accessFailure} from '@/lib/external-access-store';
async function api(request:Request){try{
 const input=request.method==='POST'?await accessRequestBody(request):null,user=await getChatGPTUser();if(!user)throw new ExternalAccessError('SIGN_IN_REQUIRED',401);const access=await staffAccess(user),url=new URL(request.url);
 let result:any;if(request.method==='GET'){const view=url.searchParams.get('view');if(!permits(access,['share-preview','orders'].includes(view||'')?'supplier-access.publish':'supplier-access.read'))throw new ExternalAccessError('FORBIDDEN',403);result=view==='share-preview'?await sharePreview(url.searchParams.get('id')||'',url.searchParams.get('message')||'',user,access):view==='orders'?await adminShareOrders(url.searchParams.get('supplierId')||'',url.searchParams,user,access):await vendorAdminOverview(url.searchParams,user,access);}
 else if(request.method==='POST'){if(request.headers.get('origin')!==url.origin||!request.headers.get('content-type')?.includes('application/json'))throw new ExternalAccessError('SAME_ORIGIN_REQUIRED',403);if(request.headers.get('X-JHT-Subject')!==user.userId)throw new ExternalAccessError('SIGN_IN_REQUIRED',401);result=['publish','revoke-share'].includes(input.op)?await mutateShare(input,user,access):await mutateVendorAccess(input,user,access,url.origin);}else throw new ExternalAccessError('METHOD_NOT_ALLOWED',405);
 return Response.json(result,{headers:accessHeaders});
}catch(e){return accessFailure(e);}}
export const GET=api;
export const POST=api;
