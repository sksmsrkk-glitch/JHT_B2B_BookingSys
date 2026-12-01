import type {PDFDocument} from 'pdf-lib';

// pdf-lib's JS PNG inflater can loop on corrupt DEFLATE data. Never pass upload
// bytes to it directly. Native streams validate the zlib stream, and re-encode
// only the bounded default image. Original storage/copy bytes stay unchanged.
const signature=new Uint8Array([137,80,78,71,13,10,26,10]);
const crcTable=Uint32Array.from({length:256},(_,n)=>{let c=n;for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
const invalid=():never=>{throw Error('PDF_PNG_INVALID')};
const crc=(bytes:Uint8Array,start=0,end=bytes.length)=>{let c=0xffffffff;for(let i=start;i<end;i++)c=crcTable[(c^bytes[i])&255]^(c>>>8);return(c^0xffffffff)>>>0};
function chunk(type:string,data:Uint8Array){const out=new Uint8Array(data.length+12),view=new DataView(out.buffer);view.setUint32(0,data.length);for(let i=0;i<4;i++)out[4+i]=type.charCodeAt(i);out.set(data,8);view.setUint32(out.length-4,crc(out,4,out.length-4));return out}
const paeth=(a:number,b:number,c:number)=>{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c};

export async function canonicalDocumentPng(input:Uint8Array):Promise<Uint8Array<ArrayBuffer>>{
 if(input.length<57||input.length>4000000||signature.some((v,i)=>input[i]!==v))invalid();
 const bytes=Uint8Array.from(input),view=new DataView(bytes.buffer),idats:Uint8Array[]=[],kept:Uint8Array[]=[];
 let at=8,width=0,height=0,depth=0,color=0,interlace=0,palette=0,transparency=false,idat=false,closed=false,ended=false,compressed=0;
 while(at<bytes.length){
  if(at+12>bytes.length)invalid();const size=view.getUint32(at),end=at+12+size;if(end>bytes.length)invalid();
  const type=String.fromCharCode(...bytes.subarray(at+4,at+8)),data=bytes.subarray(at+8,end-4);
  if(!/^[A-Za-z]{2}[A-Z][A-Za-z]$/.test(type)||view.getUint32(end-4)!==crc(bytes,at+4,end-4))invalid();
  if(at===8&&type!=='IHDR')invalid();if(idat&&type!=='IDAT')closed=true;
  if(type==='IHDR'){
   if(at!==8||size!==13)invalid();width=view.getUint32(at+8);height=view.getUint32(at+12);depth=data[8];color=data[9];interlace=data[12];
   const legal:Record<number,number[]>={0:[1,2,4,8,16],2:[8,16],3:[1,2,4,8],4:[8,16],6:[8,16]};
   if(!width||!height||width>4096||height>4096||width*height>4000000||!legal[color]?.includes(depth)||data[10]!==0||data[11]!==0||interlace>1)invalid();kept.push(bytes.subarray(at,end));
  }else if(type==='PLTE'){
   if(palette||idat||transparency||color===0||color===4||!size||size>768||size%3)invalid();palette=size/3;if(color===3&&palette>2**depth)invalid();kept.push(bytes.subarray(at,end));
  }else if(type==='tRNS'){
   if(transparency||idat||!(color===0&&size===2||color===2&&size===6||color===3&&palette>0&&size>0&&size<=palette))invalid();
   if(color!==3){for(let p=0;p<size;p+=2)if((data[p]*256+data[p+1])>2**depth-1)invalid()}transparency=true;kept.push(bytes.subarray(at,end));
  }else if(type==='IDAT'){
   if(closed||color===3&&!palette)invalid();idat=true;compressed+=size;idats.push(data);
  }else if(type==='IEND'){
   if(size||!idat||!compressed||end!==bytes.length)invalid();ended=true;break;
  }else if(type[0]===type[0].toUpperCase())invalid();
  // Ancillary text, profiles and animation chunks never reach the JS decoder.
  // A static PDF uses PNG's default IDAT image, including for animated PNGs.
  at=end;
 }
 if(!ended)invalid();
 const channels=({0:1,2:3,3:1,4:2,6:4} as Record<number,number>)[color],bits=channels*depth;
 const layout=interlace?[[0,0,8,8],[4,0,8,8],[0,4,4,8],[2,0,4,4],[0,2,2,4],[1,0,2,2],[0,1,1,2]]:[[0,0,1,1]];
 const passes=layout.map(([x,y,dx,dy])=>({width:Math.max(0,Math.ceil((width-x)/dx)),height:Math.max(0,Math.ceil((height-y)/dy))})).filter(p=>p.width&&p.height).map(p=>({...p,rowBytes:Math.ceil(p.width*bits/8)}));
 const expected=passes.reduce((n,p)=>n+(p.rowBytes+1)*p.height,0),packed=new Uint8Array(compressed);let offset=0;
 for(const data of idats){packed.set(data,offset);offset+=data.length}
 let total=0,passIndex=0,rowIndex=0,rowAt=-1,filter=0,previous=new Uint8Array(passes[0].rowBytes),row=new Uint8Array(passes[0].rowBytes);
 const check=new TransformStream<Uint8Array<ArrayBuffer>,Uint8Array<ArrayBuffer>>({
  transform(data,controller){
   total+=data.length;if(total>expected)invalid();let pos=0;
   while(pos<data.length){
    const pass=passes[passIndex];if(!pass)invalid();
    if(rowAt===-1){filter=data[pos++];if(filter>4)invalid();rowAt=0}
    const take=Math.min(pass.rowBytes-rowAt,data.length-pos);if(color===3)row.set(data.subarray(pos,pos+take),rowAt);rowAt+=take;pos+=take;
    if(rowAt===pass.rowBytes){
     if(color===3){
      for(let i=0;i<row.length;i++){const a=i?row[i-1]:0,b=previous[i],c=i?previous[i-1]:0;row[i]=(row[i]+(filter===1?a:filter===2?b:filter===3?Math.floor((a+b)/2):filter===4?paeth(a,b,c):0))&255}
      for(let x=0;x<pass.width;x++)if(((row[x*depth>>>3]>>>(8-depth-(x*depth&7)))&((1<<depth)-1))>=palette)invalid();
      [previous,row]=[row,previous];
     }
     rowAt=-1;if(++rowIndex===pass.height){passIndex++;rowIndex=0;const next=passes[passIndex];if(next){previous=new Uint8Array(next.rowBytes);row=new Uint8Array(next.rowBytes)}}
    }
   }
   controller.enqueue(data);
  },
  flush(){if(total!==expected||passIndex!==passes.length||rowAt!==-1)invalid()}
 });
 const source=new ReadableStream<Uint8Array<ArrayBuffer>>({start(controller){controller.enqueue(packed);controller.close()}});
 const reader=source.pipeThrough(new DecompressionStream('deflate')).pipeThrough(check).pipeThrough(new CompressionStream('deflate')).getReader();
 const recoded:Uint8Array[]=[],limit=expected+Math.ceil(expected/16383)*5+128;let length=0;
 try{for(;;){const {value,done}=await reader.read();if(done)break;length+=value.length;if(length>limit)invalid();recoded.push(value)}}catch(error){await reader.cancel().catch(()=>{});throw error}finally{reader.releaseLock()}
 const data=new Uint8Array(length);offset=0;for(const part of recoded){data.set(part,offset);offset+=part.length}
 const parts=[signature,...kept,chunk('IDAT',data),chunk('IEND',new Uint8Array())],out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));offset=0;
 for(const part of parts){out.set(part,offset);offset+=part.length}return out;
}

export async function embedDocumentPng(pdf:PDFDocument,bytes:Uint8Array){return pdf.embedPng(await canonicalDocumentPng(bytes))}
