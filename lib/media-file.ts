import {inlineSourcePng} from './inline-source-image';
import {discardBodyReader} from './request-body-discard';
export class MediaFileError extends Error{constructor(message:string,public status=400){super(message)}}
export const mediaLimits={image:10*1024*1024,video:24*1024*1024};
export function mediaKind(mime:string){if(['image/jpeg','image/png','image/webp','image/avif'].includes(mime))return 'image' as const;if(['video/mp4','video/webm'].includes(mime))return 'video' as const;throw new MediaFileError('JPG·PNG·WebP·AVIF 또는 MP4·WebM 파일이 필요합니다.');}
export function inspectMedia(bytes:Uint8Array,mime:string,kind?:string){
 const actual=mediaKind(mime);if(kind&&kind!==actual)throw new MediaFileError('원본 목록의 미디어 종류와 실제 파일이 다릅니다.');
 if(bytes.length>mediaLimits[actual])throw new MediaFileError('이미지 10MB, 동영상 24MB 한도를 확인해 주세요.',413);
 const h=bytes.subarray(0,40),ascii=String.fromCharCode(...h);let valid=false;
 if(mime==='image/jpeg')valid=h[0]===255&&h[1]===216&&h[2]===255;
 if(mime==='image/png'){valid=[137,80,78,71,13,10,26,10].every((n,i)=>h[i]===n)&&ascii.slice(12,16)==='IHDR';if(valid&&bytes.length>=24){const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),w=v.getUint32(16),height=v.getUint32(20);valid=w>0&&height>0&&w*height<=100000000;}else valid=false;}
 if(mime==='image/webp')valid=ascii.startsWith('RIFF')&&ascii.slice(8,12)==='WEBP'&&/^VP8[ LX]$/.test(ascii.slice(12,16));
 if(mime==='image/avif')valid=ascii.slice(4,8)==='ftyp'&&/avif|avis/.test(ascii.slice(8));
 if(mime==='video/mp4')valid=ascii.slice(4,8)==='ftyp'&&!/avif|avis|heic/.test(ascii.slice(8))&&/isom|iso\d|mp4[12]|avc1|M4V |dash/.test(ascii.slice(8));
 if(mime==='video/webm')valid=h[0]===26&&h[1]===69&&h[2]===223&&h[3]===163;
 if(!valid||bytes.length<12)throw new MediaFileError('실제 파일 형식을 확인하지 못했습니다. 원본 파일을 확인해 주세요.');
 return actual;
}
export async function readMediaBytes(stream:ReadableStream<Uint8Array>|null,mime:string,kind?:string,length?:string|null){
 const actual=mediaKind(mime);if(kind&&kind!==actual)throw new MediaFileError('원본 목록의 미디어 종류와 실제 파일이 다릅니다.');const max=mediaLimits[actual];
 if(Number(length??0)>max)throw new MediaFileError('이미지 10MB, 동영상 24MB 한도를 확인해 주세요.',413);
 if(!stream)throw new MediaFileError('파일 본문이 없습니다.');const reader=stream.getReader(),chunks:Uint8Array[]=[];let size=0;
 try{while(true){const r=await reader.read();if(r.done)break;size+=r.value.length;if(size>max)throw new MediaFileError('파일 크기 한도를 초과했습니다.',413);chunks.push(r.value)}}catch(e){await discardBodyReader(reader,65536);throw e;}finally{try{reader.releaseLock()}catch{}}
 const bytes=new Uint8Array(size);let at=0;for(const chunk of chunks){bytes.set(chunk,at);at+=chunk.length;}inspectMedia(bytes,mime,kind);return bytes;
}
export const mediaSha=async(bytes:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes as Uint8Array<ArrayBuffer>))).map(x=>x.toString(16).padStart(2,'0')).join('');
export const migrationAssetHosts=['file.bookingmeta.com','image.kkday.com','res.klook.com'] as const;
export function migrationAssetUrl(value:string){
 let url:URL;try{url=new URL(value)}catch{throw new MediaFileError('원본 파일의 HTTPS 주소를 확인해 주세요.');}
 if(value.length>2000||url.protocol!=='https:'||!migrationAssetHosts.includes(url.hostname as any)||url.port||url.username||url.password||url.hash)throw new MediaFileError('Automatic copy requires HTTPS on an approved source media host. Upload other originals manually.');return url.href;
}
export async function downloadMigrationMedia(sourceUrl:string,kind:string,transport:typeof fetch=fetch){
 if(sourceUrl.startsWith('data:')){try{const bytes=inlineSourcePng(sourceUrl);if(!bytes||kind!=='image')throw Error('Invalid embedded image');inspectMedia(bytes,'image/png',kind);return {bytes,mime:'image/png',sha256:await mediaSha(bytes)}}catch{throw new MediaFileError('실제 파일 형식을 확인하지 못했습니다. 원본 파일을 확인해 주세요.');}}
 const url=migrationAssetUrl(sourceUrl),response=await transport(url,{method:'GET',redirect:'manual',headers:{Accept:'image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm'},signal:AbortSignal.timeout(25000)});
 if(response.status>=300&&response.status<400){await response.body?.cancel();throw new MediaFileError('원본 파일이 다른 주소로 이동합니다. 파일을 직접 등록해 연결해 주세요.');}
 if(!response.ok){await response.body?.cancel();throw new MediaFileError('원본 파일을 읽지 못했습니다. 접근 권한과 만료 여부를 확인해 주세요.',502);}
 const mime=(response.headers.get('content-type')??'').split(';')[0].trim().toLowerCase();try{const bytes=await readMediaBytes(response.body,mime,kind,response.headers.get('content-length'));return {bytes,mime,sha256:await mediaSha(bytes)}}catch(e){if(!response.bodyUsed)await response.body?.cancel().catch(()=>{});throw e;}
}
