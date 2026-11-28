import{type PDFDocument,type PDFPage,type Color}from'pdf-lib';
import fontkit from'@pdf-lib/fontkit';
import{embedDocumentFont}from'./pdf-font-selection';
import{thaiPdfText}from'./thai-pdf-text';
import{pdfThaiFontBase64}from'@/assets/pdf-thai-font';
const thaiBytes=Uint8Array.from(atob(pdfThaiFontBase64),c=>c.charCodeAt(0));
const thaiFace=fontkit.create(thaiBytes) as any;
const graphemes=new Intl.Segmenter('und',{granularity:'grapheme'});
export async function multilingualPdfText(pdf:PDFDocument,content:unknown){
 const primary=await embedDocumentFont(pdf,content),primarySet=new Set(primary.getCharacterSet()),hasThai=/[\u0e00-\u0e7f]/.test(JSON.stringify(content)),thai=hasThai?thaiPdfText(pdf,thaiBytes):null,thaiSet=new Set<number>(thaiFace.characterSet);
 const clean=(v:unknown)=>String(v??'').normalize('NFC').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').replace(/\t/g,' ');
 const clusters=(v:unknown)=>Array.from(graphemes.segment(clean(v)),s=>s.segment);
 const runs=(v:unknown)=>{const out:{thai:boolean;text:string}[]=[];for(const cluster of clusters(v)){const cps=Array.from(cluster,c=>c.codePointAt(0)!);let useThai=false;if(!cps.every(c=>primarySet.has(c))){if(thai&&cps.every(c=>thaiSet.has(c)))useThai=true;else throw Error('PDF 글꼴 미지원 문자: U+'+cps.find(c=>!primarySet.has(c)&&!thaiSet.has(c))?.toString(16));}const prev=out.at(-1);if(prev&&prev.thai===useThai)prev.text+=cluster;else out.push({thai:useThai,text:cluster})}return out;};
 const width=(v:unknown,size:number)=>runs(v).reduce((sum,r)=>sum+(r.thai?thai!.width(r.text,size):primary.widthOfTextAtSize(r.text,size)),0);
 const draw=(page:PDFPage,v:unknown,x:number,baseline:number,size:number,color:Color)=>{let cursor=x;for(const r of runs(v)){if(r.thai){thai!.draw(page,r.text,cursor,baseline,size,color);cursor+=thai!.width(r.text,size)}else{page.drawText(r.text,{x:cursor,y:baseline,size,color,font:primary});cursor+=primary.widthOfTextAtSize(r.text,size)}}};
 const wrap=(v:unknown,limit:number,size:number)=>{const lines:string[]=[];for(const paragraph of clean(v).replace(/\r/g,'').split('\n')){let line='';for(const cluster of clusters(paragraph)){if(line&&width(line+cluster,size)>limit){lines.push(line.trimEnd());line=cluster===' '?'':cluster}else line+=cluster}lines.push(line)}return lines;};
 const validate=(v:unknown)=>{const value=clean(v);for(const line of value.replace(/\r/g,'').split('\n'))runs(line);return value;};
 return{width,draw,wrap,clean,validate,primary};
}
