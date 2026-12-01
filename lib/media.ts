import {staffAccess,permits,staffPermissionGuard} from './staff-access';
import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '@/app/chatgpt-auth';
import {MediaFileError,readMediaBytes,mediaSha} from './media-file';
import {AppError,clean} from './booking-logic';
import {commit,findProduct,revision} from './commerce';
const privateHeaders={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
export async function listProductMedia(request:Request){
 try{
  const user=await getChatGPTUser();if(!user)throw new AppError('로그인이 필요합니다.',401);
  if(request.headers.has('X-JHT-Subject')&&request.headers.get('X-JHT-Subject')!==user.userId)throw new AppError('로그인 계정이 변경되었습니다. 화면을 새로고침해 주세요.',401);
  const access=await staffAccess(user);if(!permits(access,'catalog.read'))throw new AppError('상품 조회 권한이 필요합니다.',403);
  if(!env.DB)throw new AppError('미디어 저장소 연결이 필요합니다.',503);
  const productId=clean(new URL(request.url).searchParams.get('productId'),80);await findProduct(productId,true);
  const rows=(await env.DB.prepare('SELECT id,kind,mime,name,alt,sort,placement FROM product_media WHERE product_id=? AND deleted=0 ORDER BY placement,sort,created_at,id LIMIT 2001').bind(productId).all<any>()).results;
  if(rows.length>2000)throw new AppError('PRODUCT_MEDIA_LIST_LIMIT',413);
  const guard=staffPermissionGuard(user.userId,'catalog.read',access),current=await env.DB.prepare('SELECT CASE WHEN ('+guard.sql+') THEN 1 ELSE 0 END AS valid').bind(...guard.args).first<any>();
  if(!current?.valid)throw new AppError('상품 조회 권한이 변경되었습니다. 새로고침해 주세요.',409);
  return Response.json({viewerSubject:user.userId,productId,media:rows.map(row=>({...row,url:'/api/media/'+row.id}))},{headers:privateHeaders});
 }catch(error){const e=error instanceof AppError?error:new AppError('상품 파일을 불러오지 못했습니다. 새로고침해 주세요.',503);return Response.json({error:e.message},{status:e.status,headers:privateHeaders})}
}
export async function uploadMedia(request:Request){
 try{
  const user=await getChatGPTUser();if(!user)throw new AppError('로그인이 필요합니다.',401);
  if(request.headers.has('X-JHT-Subject')&&request.headers.get('X-JHT-Subject')!==user.userId)throw new AppError('로그인 계정이 변경되었습니다.',401);
  const access=await staffAccess(user);if(!permits(access,'media.write'))throw new AppError('상품 미디어 편집 권한이 필요합니다.',403);
  if(request.headers.get('origin')!==new URL(request.url).origin)throw new AppError('잘못된 요청 출처입니다.',403);
  if(!env.BUCKET||!env.DB)throw new AppError('미디어 저장소 연결이 필요합니다.',503);
  const url=new URL(request.url),p=await findProduct(clean(url.searchParams.get('productId'),80),true),rev=Number(url.searchParams.get('revision'));
  if(!Number.isSafeInteger(rev)||rev!==await revision())throw new AppError('다른 변경이 반영되었습니다. 새로고침해 주세요.',409);
  const mime=(request.headers.get('content-type')??'').split(';')[0],kind=mime.startsWith('image/')?'image':'video';
  if(!['image/jpeg','image/png','image/webp','image/avif','video/mp4','video/webm'].includes(mime))throw new AppError('JPG·PNG·WebP·AVIF 또는 MP4·WebM 파일을 선택해 주세요.');
  const placement=url.searchParams.get('placement')??'GALLERY';if(!['GALLERY','RICH_TEXT'].includes(placement)||placement==='RICH_TEXT'&&kind!=='image')throw new AppError('본문 파일은 이미지로 등록해 주세요.');
  const max=(kind==='image'?10:24)*1024*1024;if(Number(request.headers.get('content-length')??0)>max)throw new AppError('이미지 10MB, 동영상 24MB 한도를 확인해 주세요.',413);
  const bytes=await readMediaBytes(request.body,mime,kind,request.headers.get('content-length')),sha256=await mediaSha(bytes);
  const id=crypto.randomUUID(),objectKey='products/'+p.id+'/'+id,name=clean(url.searchParams.get('name'),150)||kind;
  const count:any=await env.DB.prepare("SELECT COUNT(*) n FROM product_media WHERE product_id=? AND deleted=0 AND placement=?").bind(p.id,placement).first();if(count.n>=(placement==='RICH_TEXT'?100:20))throw new AppError('갤러리 20개, 본문 이미지 100개 한도를 확인해 주세요.');
  await env.BUCKET.put(objectKey,bytes,{httpMetadata:{contentType:mime},customMetadata:{sha256}});
  const s=env.DB.prepare("INSERT INTO product_media(id,product_id,object_key,placement,kind,mime,name,alt,sort,deleted,created_at) SELECT ?,?,?,?,?,?,?,?,?,0,? WHERE (SELECT COALESCE(MAX(revision),0) FROM commerce_state WHERE id='global')=?").bind(id,p.id,objectKey,placement,kind,mime,name,name,count.n,Date.now(),rev);
  let result;try{result=await commit(rev,user.email,'upload-media',`${p.title} · ${kind} · ${name}`,[s],'',[],staffPermissionGuard(user.userId,'media.write',access))}catch(error){
   // Delete only this upload, and only after confirming no committed row owns it.
   // An uncertain database response must never remove a referenced media object.
   try{if(!await env.DB.prepare('SELECT id FROM product_media WHERE id=?').bind(id).first())await env.BUCKET.delete(objectKey)}catch{}throw error;
  }
  return Response.json({...result,media:{id,url:'/api/media/'+id,kind,name,alt:name}},{headers:privateHeaders});
 }catch(error){
  // Drain small rejected uploads so the HTTP connection remains reusable.
  // Large unauthorized streams are cancelled without buffering them in memory.
  if(request.body&&!request.bodyUsed){try{const reader=request.body.getReader();let discarded=0;while(discarded<65536){const chunk=await reader.read();if(chunk.done)break;discarded+=chunk.value.length;}await reader.cancel();}catch{}}
  const e=error instanceof MediaFileError?new AppError(error.message,error.status):error instanceof AppError?error:new AppError('파일 업로드에 실패했습니다.',500);return Response.json({error:e.message},{status:e.status,headers:privateHeaders});
 }
}
export async function readMedia(request:Request,id:string){
 if(!env.DB||!env.BUCKET)return new Response('Unavailable',{status:503});
 const row:any=await env.DB.prepare('SELECT * FROM product_media WHERE id=? AND deleted=0').bind(id).first();if(!row)return new Response('Not found',{status:404});
 const user=await getChatGPTUser(),admin=permits(await staffAccess(user),'catalog.read');
 let published=false;try{published=(await findProduct(row.product_id,!!admin)).status==='PUBLISHED'}catch{return new Response('Not found',{status:404});}
 const head=await env.BUCKET.head(row.object_key);if(!head)return new Response('Not found',{status:404});
 const headers:Record<string,string>={'Content-Type':row.mime,'Cache-Control':published?'private, max-age=300':'private, no-store','X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes','Content-Security-Policy':"default-src 'none'"};
 const range=request.headers.get('range');let offset=0,length=head.size,status=200;
 if(range){const match=/^bytes=(\d+)-(\d*)$/.exec(range);if(!match)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${head.size}`}});offset=Number(match[1]);const end=match[2]?Math.min(Number(match[2]),head.size-1):head.size-1;if(offset> end||offset<0||offset>=head.size)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${head.size}`}});length=end-offset+1;status=206;headers['Content-Range']=`bytes ${offset}-${end}/${head.size}`;}
 const obj=await env.BUCKET.get(row.object_key,{range:{offset,length}});if(!obj)return new Response('Not found',{status:404});headers['Content-Length']=String(length);return new Response(obj.body,{status,headers});
}
