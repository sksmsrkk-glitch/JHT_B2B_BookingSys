// Dispose an unread request body before completing an early rejection. In the
// local Worker transport, leaving it unread can hold the next keep-alive request.
// No body data is retained or parsed; byte and time bounds also cover slow input.
export async function discardUnusedVoucherBody(request:Request,maxBytes=1100000,timeoutMs=1000){
 if(!request.body||request.bodyUsed)return;
 const reader=request.body.getReader();let timer:ReturnType<typeof setTimeout>|undefined;
 try{
  const drain=async()=>{let bytes=0;for(;;){const part=await reader.read();if(part.done)return;bytes+=part.value.byteLength;if(bytes>maxBytes){await reader.cancel();return;}}};
  await Promise.race([drain(),new Promise<void>(resolve=>{timer=setTimeout(()=>{void reader.cancel().catch(()=>{});resolve();},timeoutMs);})]);
 }catch{}
 finally{if(timer!==undefined)clearTimeout(timer);try{reader.releaseLock();}catch{}}
}
