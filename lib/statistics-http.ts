// Rejected bodies must finish before the local HTTP adapter reuses its connection.
export async function rejectStatisticsWrite(request:Request){
 let size=0;
 if(request.body){const reader=request.body.getReader();try{for(;;){const part=await reader.read();if(part.done)break;size+=part.value.byteLength;if(size>320000){await reader.cancel();break}}}finally{reader.releaseLock()}}
 return Response.json({error:size>320000?'요청이 너무 큽니다.':'조회 전용 API입니다.'},{status:size>320000?413:405,headers:{Allow:'GET','Cache-Control':'private, no-store'}});
}
