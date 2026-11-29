import {api} from '@/lib/service';
export const dynamic='force-dynamic';
export function GET(r:Request){return api(r,'traveler-statistics')}
export async function POST(r:Request){
 // Drain bounded rejected bodies so the local HTTP adapter can reuse its connection.
 let size=0;
 if(r.body){const reader=r.body.getReader();try{for(;;){const part=await reader.read();if(part.done)break;size+=part.value.byteLength;if(size>320000){await reader.cancel();break}}}finally{reader.releaseLock()}}
 return Response.json({error:size>320000?'요청이 너무 큽니다.':'조회 전용 API입니다.'},{status:size>320000?413:405,headers:{Allow:'GET','Cache-Control':'private, no-store'}})
}
