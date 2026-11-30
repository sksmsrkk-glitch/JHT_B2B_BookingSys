import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '@/app/chatgpt-auth';
import {staffAccess,permits,authorizationFor} from '@/lib/staff-access';
import {poiLibraryAsset} from '@/lib/poi-library';
import {AppError} from '@/lib/booking-logic';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 const privateHeaders={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
 try{
  const user=await getChatGPTUser();if(!user)throw new AppError('POI_SIGN_IN',401);const access=await staffAccess(user);if(!permits(access,'catalog.read'))throw new AppError('POI_FORBIDDEN',403);
  if(request.headers.has('X-JHT-Subject')&&request.headers.get('X-JHT-Subject')!==user.userId)throw new AppError('POI_SIGN_IN',401);
  const asset=await poiLibraryAsset(new URL(request.url).searchParams,authorizationFor(access,user.userId,['catalog.read']));if(!env.BUCKET)throw new AppError('POI_UNAVAILABLE',503);
  const head=await env.BUCKET.head(asset.objectKey);if(!head)throw new AppError('POI_NOT_FOUND',404);
  const headers:Record<string,string>={...privateHeaders,'Content-Type':asset.mime,'Accept-Ranges':'bytes','Content-Security-Policy':"default-src 'none'"};
  let offset=0,length=head.size,status=200;const range=request.headers.get('range');if(range){const m=/^bytes=(\d+)-(\d*)$/.exec(range);if(!m)return new Response(null,{status:416,headers:{...headers,'Content-Range':`bytes */${head.size}`}});offset=Number(m[1]);const end=m[2]?Math.min(Number(m[2]),head.size-1):head.size-1;if(!Number.isSafeInteger(offset)||!Number.isSafeInteger(end)||offset>end||offset>=head.size)return new Response(null,{status:416,headers:{...headers,'Content-Range':`bytes */${head.size}`}});length=end-offset+1;status=206;headers['Content-Range']=`bytes ${offset}-${end}/${head.size}`;}
  const object=await env.BUCKET.get(asset.objectKey,{range:{offset,length}});if(!object)throw new AppError('POI_NOT_FOUND',404);headers['Content-Length']=String(length);return new Response(object.body,{status,headers});
 }catch(e){const error=e instanceof AppError?e:new AppError('POI_UNAVAILABLE',500);return Response.json({error:error.message},{status:error.status,headers:privateHeaders});}
}
