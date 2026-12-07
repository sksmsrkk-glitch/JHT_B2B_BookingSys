import {storeSourceFileGroup} from './migration-file-bundle-store';
import {getChatGPTUser} from '@/app/chatgpt-auth';
import {staffAccess,permits,authorizationFor} from './staff-access';
import {AppError} from './booking-logic';
import {discardBodyReader,discardUnusedRequestBody} from './request-body-discard';
const limit=16*1024*1024,headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
// Validate original bytes and commit each bounded group in one guarded transaction.
export async function migrationFileBundleApi(request:Request){
 try{
  const user=await getChatGPTUser();if(!user)throw new AppError('로그인이 필요합니다.',401);
  if(request.headers.has('X-JHT-Subject')&&request.headers.get('X-JHT-Subject')!==user.userId)throw new AppError('로그인 계정이 변경되었습니다.',401);
  const access=await staffAccess(user);if(!permits(access,'migrations.manage')||!permits(access,'media.write'))throw new AppError('CSV 이전 관리와 미디어 편집 권한이 필요합니다.',403);
  const url=new URL(request.url);if(request.method!=='POST')throw new AppError('지원하지 않는 요청입니다.',405);
  if(request.headers.get('origin')!==url.origin||!request.headers.get('content-type')?.includes('application/json'))throw new AppError('같은 사이트의 JSON 요청이 필요합니다.',403);
  if(Number(request.headers.get('content-length')??0)>limit)throw new AppError('SOURCE_BUNDLE_LIMIT',413);
  const reader=request.body?.getReader();if(!reader)throw new AppError('SOURCE_BUNDLE_INVALID');let size=0;const chunks:Uint8Array[]=[];
  try{for(;;){const r=await reader.read();if(r.done)break;size+=r.value.length;if(size>limit){await discardBodyReader(reader,limit,1000);throw new AppError('SOURCE_BUNDLE_LIMIT',413);}chunks.push(r.value)}}finally{try{reader.releaseLock()}catch{}}
  const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length}let text:string,input:any;try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);input=JSON.parse(text)}catch{throw new AppError('SOURCE_BUNDLE_INVALID')}
  if(typeof input?.jobId!=='string'||!Array.isArray(input.files)||!input.files.length||input.files.length>4)throw new AppError('SOURCE_BUNDLE_LIMIT',413);
  const result=await storeSourceFileGroup(text!,input,user.email,authorizationFor(access,user.userId,['migrations.manage','media.write']));
  return Response.json(result,{headers});
 }catch(error){await discardUnusedRequestBody(request,limit+65536);const e=error instanceof AppError?error:new AppError(error instanceof Error&&error.message.startsWith('SOURCE_BUNDLE_')?error.message:'SOURCE_BUNDLE_CONFLICT',400);return Response.json({error:e.message},{status:e.status,headers});}
}
