import {AppError} from './booking-logic';
import {financialHash} from './financial-file-types';

export type VoucherMailFile={name:string;mime:string;bytes:number;sha256:string};
export async function voucherMailAttachments<T extends VoucherMailFile>(files:T[],read:(file:T)=>Promise<Uint8Array>){
 let total=0;
 if(files.length<1||files.length>7)throw new AppError('VT_SIZE',413);
 for(const [index,file] of files.entries()){
  if(!Number.isSafeInteger(file.bytes)||file.bytes<5||file.bytes>4500000||(total+=file.bytes)>14000000)throw new AppError('VT_SIZE',413);
  if(!file.name||file.name.length>160||/[\r\n\\/]/.test(file.name)||!/^[a-f0-9]{64}$/.test(file.sha256)||index===0&&file.mime!=='application/pdf')throw new AppError('VT_INPUT');
 }
 const result=[];
 for(const file of files){
  const bytes=await read(file);
  if(bytes.length!==file.bytes||await financialHash(bytes)!==file.sha256)throw new AppError('VT_INTEGRITY',503);
  let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  result.push({filename:file.name,mimeType:file.mime,base64:btoa(binary),sha256:file.sha256});
 }
 return result;
}
