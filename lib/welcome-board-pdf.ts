import {embedDocumentPng} from './document-png';
import {PDFDocument,PDFName,PDFString,rgb,type PDFPage} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import {multilingualPdfText} from './multilingual-pdf-text';
import type {WelcomePresentation} from './welcome-board-presentation';
export async function renderWelcomeBoard(data:WelcomePresentation,logo?:Uint8Array){
 const pdf=await PDFDocument.create();pdf.registerFontkit(fontkit);pdf.setTitle(data.serviceLabel);pdf.setAuthor('JUNG HO TRAVEL');pdf.setCreator('JHT B2B Partner Desk');pdf.setCreationDate(new Date(data.generatedAt));pdf.catalog.set(PDFName.of('Lang'),PDFString.of(data.language==='en-zh'?'en':data.language));
 const text=await multilingualPdfText(pdf,data),landscape=data.orientation==='LANDSCAPE',W=landscape?841.89:595.28,H=landscape?595.28:841.89,M=40,CW=W-M*2,color=rgb(.08,.20,.26),gray=rgb(.29,.38,.42),rule=rgb(.76,.82,.84),image=logo?await embedDocumentPng(pdf,logo):null;let page!:PDFPage,y=0;
 const draw=(v:string,x:number,top:number,size:number,shade=color)=>text.draw(page,v,x,top-size,size,shade),newPage=()=>{page=pdf.addPage([W,H]);y=H-M;if(image){const scale=image.scaleToFit(160,50);page.drawImage(image,{x:W-M-scale.width,y:y-scale.height,width:scale.width,height:scale.height});}const width=CW-(image?180:0);for(const line of text.wrap(data.title,width,25)){draw(line,M,y,25);y-=34}for(const line of text.wrap(data.serviceLabel,CW,12)){draw(line,M,y,12,gray);y-=20}y-=12;},room=(h:number)=>{if(y-h<58)newPage();};
 newPage();draw(data.nameLabel,M,y,11,gray);y-=24;let nameSize=48;while(nameSize>24&&text.wrap(data.name,CW,nameSize).length*nameSize*1.4>210)nameSize-=2;for(const line of text.wrap(data.name,CW,nameSize)){room(nameSize*1.5);draw(line,M,y,nameSize);y-=nameSize*1.4;}y-=8;page.drawLine({start:{x:M,y},end:{x:W-M,y},thickness:2,color:rgb(.76,.59,.23)});y-=22;
 for(const row of data.rows){const labelWidth=landscape?220:165,valueWidth=CW-labelWidth-14,labels=text.wrap(row.label,labelWidth,11),values=text.wrap(row.value,valueWidth,12),count=Math.max(labels.length,values.length);room(Math.min(count,3)*19+12);for(let i=0;i<count;i++){room(20);if(labels[i])draw(labels[i],M,y,11,gray);if(values[i])draw(values[i],M+labelWidth+14,y,12);y-=19}y-=6;page.drawLine({start:{x:M,y:y+3},end:{x:W-M,y:y+3},thickness:.4,color:rule});}
 if(data.signature){room(95);y-=18;for(const line of text.wrap(data.signature,CW,12)){draw(line,M,y,12);y-=20}y-=35;page.drawLine({start:{x:M,y},end:{x:W-M,y},thickness:.7,color:rule});y-=20;}
 for(const line of text.wrap(data.notice,CW,9)){room(16);draw(line,M,y,9,gray);y-=15;}
 const pages=pdf.getPages();pages.forEach((p,i)=>{const label=new Date(data.generatedAt).toISOString().replace('T',' ').slice(0,19)+' UTC · '+(i+1)+' / '+pages.length;text.draw(p,label,W-M-text.width(label,8),23,8,gray);});return pdf.save();
}
