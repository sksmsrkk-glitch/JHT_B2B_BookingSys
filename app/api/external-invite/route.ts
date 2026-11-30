import {getChatGPTUser} from '@/app/chatgpt-auth';
import {supportInvite} from '@/lib/support-access';
import {vendorInvite} from '@/lib/vendor-access';
import {ExternalAccessError} from '@/lib/external-access-core';
import {accessRequestBody,accessHeaders,accessFailure} from '@/lib/external-access-store';
export async function POST(request:Request){try{const input=await accessRequestBody(request),user=await getChatGPTUser();if(!user)throw new ExternalAccessError('SIGN_IN_REQUIRED',401);const url=new URL(request.url);if(request.headers.get('origin')!==url.origin||!request.headers.get('content-type')?.includes('application/json'))throw new ExternalAccessError('SAME_ORIGIN_REQUIRED',403);if(request.headers.get('X-JHT-Subject')!==user.userId)throw new ExternalAccessError('SIGN_IN_REQUIRED',401);const result=input.kind==='SUPPORT'?await supportInvite(input,user):input.kind==='SUPPLIER'?await vendorInvite(input,user):null;if(!result)throw new ExternalAccessError('INVALID_OPERATION');return Response.json(result,{headers:accessHeaders});}catch(e){return accessFailure(e);}}
