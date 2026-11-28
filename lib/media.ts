import {staffAccess,permits,staffPermissionGuard} from './staff-access';
import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '@/app/chatgpt-auth';
import {AppError,clean} from './booking-logic';
import {commit,findProduct,revision} from './commerce';
const privateHeaders={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
export async function uploadMedia(request:Request){
 try{
  const user=await getChatGPTUser();if(!user)throw new AppError('로그인이 필요합니다.',401);
  const access=await staffAccess(user);if(!permits(access,'media.write'))throw new AppError('상품 미디어 편집 권한이 필요합니다.',403);
  if(request.headers.get('origin')!==new URL(request.url).origin)throw new AppError('잘못된 요청 출처입니다.',403);
  if(!env.BUCKET||!env.DB)throw new AppError('미디어 저장소 연결이 필요합니다.',503);
  const url=new URL(request.url),p=await findProduct(clean(url.searchParams.get('productId'),80),true),rev=Number(url.searchParams.get('revision'));
  if(!Number.isSafeInteger(rev)||rev!==await revision())throw new AppError('다른 변경이 반영되었습니다. 새로고침해 주세요.',409);
  const mime=(request.headers.get('content-type')??'').split(';')[0],kind=mime.startsWith('image/')?'image':'video';
  if(!['image/jpeg','image/png','image/webp','image/avif','video/mp4','video/webm'].includes(mime))throw new AppError('JPG·PNG·WebP·AVIF 또는 MP4·WebM 파일을 선택해 주세요.');
  const max=(kind==='image'?10:24)*1024*1024;if(Number(request.headers.get('content-length')??0)>max)throw new AppError('이미지 10MB, 동영상 24MB 한도를 확인해 주세요.',413);
  const reader=request.body?.getReader();if(!reader)throw new AppError('파일을 선택해 주세요.');let size=0;const chunks:Uint8Array[]=[];
  while(true){const r=await reader.read();if(r.done)break;size+=r.value.length;if(size>max){await reader.cancel();throw new AppError('파일 크기 한도를 초과했습니다.',413);}chunks.push(r.value);}
  const bytes=new Uint8Array(size);let at=0;for(const c of chunks){bytes.set(c,at);at+=c.length;}
  const h=bytes.subarray(0,32),ascii=new TextDecoder().decode(h);
  const valid=mime==='image/jpeg'?h[0]===255&&h[1]===216&&h[2]===255:mime==='image/png'?h[0]===137&&h[1]===80&&h[2]===78&&h[3]===71:mime==='image/webp'?ascii.startsWith('RIFF')&&ascii.slice(8,12)==='WEBP':mime==='video/webm'?h[0]===26&&h[1]===69&&h[2]===223&&h[3]===163:mime==='image/avif'?ascii.slice(4,8)==='ftyp'&&ascii.includes('avif'):ascii.slice(4,8)==='ftyp';
  if(!valid||size<12)throw new AppError('실제 파일 형식과 확장자가 일치하는지 확인해 주세요.');
  const id=crypto.randomUUID(),objectKey='products/'+p.id+'/'+id,name=clean(url.searchParams.get('name'),150)||kind;
  const count:any=await env.DB.prepare('SELECT COUNT(*) n FROM product_media WHERE product_id=? AND deleted=0').bind(p.id).first();if(count.n>=20)throw new AppError('상품당 미디어는 최대 20개입니다.');
  await env.BUCKET.put(objectKey,bytes,{httpMetadata:{contentType:mime}});
  const s=env.DB.prepare("INSERT INTO product_media(id,product_id,object_key,kind,mime,name,alt,sort,deleted,created_at) SELECT ?,?,?,?,?,?,?,?,0,? WHERE (SELECT COALESCE(MAX(revision),0) FROM commerce_state WHERE id='global')=?").bind(id,p.id,objectKey,kind,mime,name,name,count.n,Date.now(),rev);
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
  const e=error instanceof AppError?error:new AppError('파일 업로드에 실패했습니다.',500);return Response.json({error:e.message},{status:e.status,headers:privateHeaders});
 }
}
export async function readMedia(request:Request,id:string){
 if(!env.DB||!env.BUCKET)return new Response('Unavailable',{status:503});
 const row:any=await env.DB.prepare('SELECT * FROM product_media WHERE id=? AND deleted=0').bind(id).first();if(!row)return new Response('Not found',{status:404});
 const user=await getChatGPTUser(),admin=permits(await staffAccess(user),'catalog.read');
 try{await findProduct(row.product_id,!!admin)}catch{return new Response('Not found',{status:404});}
 const head=await env.BUCKET.head(row.object_key);if(!head)return new Response('Not found',{status:404});
 const headers:Record<string,string>={'Content-Type':row.mime,'Cache-Control':'private, max-age=300','X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes','Content-Security-Policy':"default-src 'none'"};
 const range=request.headers.get('range');let offset=0,length=head.size,status=200;
 if(range){const match=/^bytes=(\d+)-(\d*)$/.exec(range);if(!match)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${head.size}`}});offset=Number(match[1]);const end=match[2]?Math.min(Number(match[2]),head.size-1):head.size-1;if(offset> end||offset<0||offset>=head.size)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${head.size}`}});length=end-offset+1;status=206;headers['Content-Range']=`bytes ${offset}-${end}/${head.size}`;}
 const obj=await env.BUCKET.get(row.object_key,{range:{offset,length}});if(!obj)return new Response('Not found',{status:404});headers['Content-Length']=String(length);return new Response(obj.body,{status,headers});
}
