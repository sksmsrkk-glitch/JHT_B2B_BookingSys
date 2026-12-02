// Complete a small rejected upload before returning its JSON error. Cancelling
// an unread HTTP body can close the transport before that response is delivered.
// No input is retained or parsed, and both bytes and elapsed time are bounded.
export async function discardBodyReader(reader:ReadableStreamDefaultReader<Uint8Array>,maxBytes=1100000,timeoutMs=1000){
 let timer:ReturnType<typeof setTimeout>|undefined;
 try{
  const drain=async()=>{let bytes=0;for(;;){const part=await reader.read();if(part.done)return;bytes+=part.value.byteLength;if(bytes>maxBytes){await reader.cancel();return;}}};
  await Promise.race([drain(),new Promise<void>(resolve=>{timer=setTimeout(()=>{void reader.cancel().catch(()=>{});resolve();},timeoutMs);})]);
 }catch{}
 finally{if(timer!==undefined)clearTimeout(timer);try{reader.releaseLock();}catch{}}
}
export async function discardUnusedRequestBody(request:Request,maxBytes=1100000,timeoutMs=1000){
 if(!request.body||request.bodyUsed||request.body.locked)return;
 await discardBodyReader(request.body.getReader(),maxBytes,timeoutMs);
}
