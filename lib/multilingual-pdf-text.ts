import{type PDFDocument,type PDFPage,type Color}from'pdf-lib';
import fontkit from'@pdf-lib/fontkit';
import{embedDocumentFont}from'./pdf-font-selection';
import{thaiPdfText}from'./thai-pdf-text';
import{pdfThaiFontBase64}from'@/assets/pdf-thai-font';
const thaiBytes=Uint8Array.from(atob(pdfThaiFontBase64),c=>c.charCodeAt(0));
const thaiFace=fontkit.create(thaiBytes) as any;
const graphemes=new Intl.Segmenter('und',{granularity:'grapheme'});
function textCache<V>(maxEntries:number,maxChars:number){
 const entries=new Map<string,{value:V;chars:number}>();let chars=0;
 return{
  get(key:string){const entry=entries.get(key);if(!entry)return undefined;entries.delete(key);entries.set(key,entry);return entry.value;},
  set(key:string,value:V){
   if(key.length>8192||key.length>maxChars)return;
   const prior=entries.get(key);if(prior){chars-=prior.chars;entries.delete(key);}
   while(entries.size>=maxEntries||chars+key.length>maxChars){const oldest=entries.keys().next().value;if(oldest===undefined)break;chars-=entries.get(oldest)!.chars;entries.delete(oldest);}
   entries.set(key,{value,chars:key.length});chars+=key.length;
  }
 };
}
export async function multilingualPdfText(pdf:PDFDocument,content:unknown){
 const primary=await embedDocumentFont(pdf,content),primarySet=new Set(primary.getCharacterSet()),hasThai=/[\u0e00-\u0e7f]/.test(JSON.stringify(content)),thai=hasThai?thaiPdfText(pdf,thaiBytes):null,thaiSet=new Set<number>(thaiFace.characterSet);
 // Keep exact shaping results within this PDF, with bounded retained text.
 const runCache=textCache<{thai:boolean;text:string}[]>(2048,131072),widthCache=textCache<number>(4096,262144);
 const clean=(v:unknown)=>String(v??'').normalize('NFC').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').replace(/\t/g,' ');
 const clusters=(v:unknown)=>Array.from(graphemes.segment(clean(v)),s=>s.segment);

 const appendCluster=(out:{thai:boolean;text:string}[],cluster:string)=>{const cps=Array.from(cluster,c=>c.codePointAt(0)!);let useThai=false;if(!cps.every(c=>primarySet.has(c))){if(thai&&cps.every(c=>thaiSet.has(c)))useThai=true;else throw Error('PDF 글꼴 미지원 문자: U+'+cps.find(c=>!primarySet.has(c)&&!thaiSet.has(c))?.toString(16));}const prev=out.at(-1);if(prev&&prev.thai===useThai)prev.text+=cluster;else out.push({thai:useThai,text:cluster})};
 // Keep the original normalization/control-removal order; do not clean cache keys again.
 const classified=(value:string)=>{const cached=runCache.get(value);if(cached!==undefined)return cached;const out:{thai:boolean;text:string}[]=[];for(const {segment:cluster} of graphemes.segment(value))appendCluster(out,cluster);runCache.set(value,out);return out;};
 const runs=(v:unknown)=>classified(clean(v));
 const measure=(value:string,size:number,prepared?:{thai:boolean;text:string}[])=>{const key=String(size)+'\0'+value,cached=widthCache.get(key);if(cached!==undefined)return cached;const result=(prepared??classified(value)).reduce((sum,r)=>sum+(r.thai?thai!.width(r.text,size):primary.widthOfTextAtSize(r.text,size)),0);widthCache.set(key,result);return result;};
 const width=(v:unknown,size:number)=>measure(clean(v),size);
 const draw=(page:PDFPage,v:unknown,x:number,baseline:number,size:number,color:Color)=>{let cursor=x;for(const r of runs(v)){if(r.thai){thai!.draw(page,r.text,cursor,baseline,size,color);cursor+=thai!.width(r.text,size)}else{page.drawText(r.text,{x:cursor,y:baseline,size,color,font:primary});cursor+=primary.widthOfTextAtSize(r.text,size)}}};

 const wrap=(v:unknown,limit:number,size:number)=>{const lines:string[]=[];for(const paragraph of clean(v).replace(/\r/g,'').split('\n')){let line='',prepared:{thai:boolean;text:string}[]=[];for(const cluster of clusters(paragraph)){if(line){if(!prepared.length)prepared=runs(line).map(r=>({...r}));appendCluster(prepared,cluster);const candidate=line+cluster;if(measure(candidate,size,prepared)>limit){lines.push(line.trimEnd());line=cluster===' '?'':cluster;prepared=[]}else line=candidate}else line+=cluster}lines.push(line)}return lines;};
 const validate=(v:unknown)=>{const value=clean(v);for(const line of value.replace(/\r/g,'').split('\n'))runs(line);return value;};
 return{width,draw,wrap,clean,validate,primary};
}
