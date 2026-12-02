import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {PDFDocument,rgb} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import {contentTestEnvironment} from './test-product-content-environment.mjs';

export const textSamples=['','Office ffi fi AV travel','Café e\u0301 / Mañana / São Paulo','여권과 예약 번호를 준비하세요.','请提前到达集合地点。','請攜帶預訂資料。','予約番号と集合場所をご確認ください。','กรุณานำหนังสือเดินทาง กำ กํา','Vui lòng kiểm tra lịch trình.','Periksa nomor pemesanan Anda.','Confirme o horário e o local.','Vérifiez votre réservation.','Controlla il punto di incontro.','Semak nombor tempahan anda.','中文 / 日本語 / 한국어 / ภาษาไทย','A\tB\r\nC\u0000D','   spaces   and   words   ','\udbff\udfff'];
const hash=b=>createHash('sha256').update(b).digest('hex'),result=fn=>{try{return{value:fn()}}catch(e){return{error:e.message}}};
export async function captureTextMetrics(sourceOverride){
 const cjk=fs.readFileSync('public/fonts/jht-cjk-45541612aaefcb13b8c5a37424aa6aee250db46accb928e39f6088d07b586315.ttf'),modes=[];
 for(const mode of['nanum','cjk-thai']){
  const ctx=contentTestEnvironment({'./pdf-font-cache':{loadCjkFont:async()=>Uint8Array.from(cjk),fontCacheStatus:async()=>({prepared:true})}});
  try{
   const model=ctx.load('lib/multilingual-pdf-text.ts',sourceOverride),pdf=await PDFDocument.create();pdf.registerFontkit(fontkit);pdf.setCreationDate(new Date('2027-01-01T00:00:00Z'));pdf.setModificationDate(new Date('2027-01-01T00:00:00Z'));pdf.setTitle('Owned exact text cache '+mode);
   const t=await model.multilingualPdfText(pdf,mode==='nanum'?'Owned English 한국어':textSamples.join('\n')),samples=[];
   for(const value of textSamples){const entry={input:value,clean:t.clean(value),validate:result(()=>t.validate(value)),widths:[8,10,12].map(size=>({size,...result(()=>t.width(value,size))})),wraps:[0,55,180,503.28].map(limit=>({limit,...result(()=>t.wrap(value,limit,10))}))};samples.push(entry);
    if(entry.validate.error||!value)continue;const page=pdf.addPage([595.28,841.89]);let y=760;for(const line of t.wrap(value,180,10)){t.draw(page,line,46,y,10,rgb(.1,.2,.3));y-=18;}
   }
   const bytes=await pdf.save();fs.mkdirSync('.sites-runtime/pdf-text-cache',{recursive:true});fs.writeFileSync('.sites-runtime/pdf-text-cache/'+mode+'.pdf',bytes);modes.push({mode,samples,pdfBytes:bytes.length,pdfSha256:hash(bytes),pages:pdf.getPageCount()});assert.equal(ctx.counts.providerCalls,0);
  }finally{ctx.close()}
 }
 return{fontSha256:hash(cjk),modes};
}

export const controlSamples=['\u1100\0\u1161','e\0\u0301','A\0\u030a','e\t\u0301','e\r\u0301','\u1100\r\u1161','\u0e01\0\u0e33','\u0e01\t\u0e33','A\u000b\u030a'];
export async function captureControlMetrics(sourceOverride){
 const cjk=fs.readFileSync('public/fonts/jht-cjk-45541612aaefcb13b8c5a37424aa6aee250db46accb928e39f6088d07b586315.ttf'),modes=[];
 for(const mode of['nanum','cjk-thai']){
  const ctx=contentTestEnvironment({'./pdf-font-cache':{loadCjkFont:async()=>Uint8Array.from(cjk),fontCacheStatus:async()=>({prepared:true})}});
  try{
   const pdf=await PDFDocument.create();pdf.registerFontkit(fontkit);pdf.setCreationDate(new Date('2027-01-01T00:00:00Z'));pdf.setModificationDate(new Date('2027-01-01T00:00:00Z'));pdf.setTitle('Owned control order '+mode);
   const text=await ctx.load('lib/multilingual-pdf-text.ts',sourceOverride).multilingualPdfText(pdf,mode==='nanum'?'Owned English 한국어':controlSamples.join('\n')),samples=[];
   for(const input of controlSamples){const page=pdf.addPage([595.28,841.89]);samples.push({input,clean:text.clean(input),width:result(()=>text.width(input,10)),rawDraw:result(()=>{text.draw(page,input,46,760,10,rgb(.1,.2,.3));return true}),validate:result(()=>text.validate(input)),wrap:result(()=>text.wrap(input,180,10))})}
   const bytes=await pdf.save();fs.mkdirSync('.sites-runtime/pdf-text-cache',{recursive:true});fs.writeFileSync('.sites-runtime/pdf-text-cache/controls-'+mode+'.pdf',bytes);modes.push({mode,samples,pages:pdf.getPageCount(),pdfBytes:bytes.length,pdfSha256:hash(bytes)});assert.equal(ctx.counts.providerCalls,0);
  }finally{ctx.close()}
 }
 return{fontSha256:hash(cjk),modes};
}

async function verify(){
 let passed=0;const check=async(name,fn)=>{await fn();passed++;console.log('PASS '+name)},reference=JSON.parse(fs.readFileSync('scripts/fixtures/v081-pdf-text-metrics.json','utf8'));
 await check('real Nanum/CJK/Thai widths, normalization, wrap, unsupported errors and drawn PDF bytes match deployed0.81',async()=>assert.deepEqual(await captureTextMetrics(),reference.metrics));
 await check('control removal and NFC retain deployed0.81 call order, errors, raw drawing and PDF bytes',async()=>assert.deepEqual(await captureControlMetrics(),JSON.parse(fs.readFileSync('scripts/fixtures/v081-pdf-text-controls.json','utf8')).metrics));
 let fontCalls=0,segments=0;const Original=Intl.Segmenter;Intl.Segmenter=class{constructor(...args){this.delegate=new Original(...args)}segment(value){segments++;return this.delegate.segment(value)}};
 const ctx=contentTestEnvironment({'./pdf-font-selection':{embedDocumentFont:async pdf=>({getCharacterSet:()=>[...Array.from({length:128},(_,i)=>i),233],widthOfTextAtSize:(s,n)=>{fontCalls++;return s.length*n*pdf.factor}})}});let model;
 try{model=ctx.load('lib/multilingual-pdf-text.ts')}finally{Intl.Segmenter=Original}
 try{
  const a=await model.multilingualPdfText({factor:1},'Owned plain text'),b=await model.multilingualPdfText({factor:7},'Owned plain text');
  await check('repeated exact text avoids repeated font measurement',()=>{const before=fontCalls;for(let i=0;i<20000;i++)assert.equal(a.width('Repeated travel text',10),200);assert.equal(fontCalls-before,1)});
  await check('zero widths are cached and size remains part of the key',()=>{const before=fontCalls;assert.equal(a.width('zero',0),0);assert.equal(a.width('zero',0),0);assert.equal(a.width('zero',12),48);assert.equal(fontCalls-before,2)});
  await check('NFC-equivalent source strings share exact width',()=>{const before=fontCalls;assert.equal(a.width('e\u0301',10),10);assert.equal(a.width('é',10),10);assert.equal(fontCalls-before,1)});
  await check('font-specific values never cross PDF instances',()=>{assert.equal(a.width('Scoped',10),60);assert.equal(b.width('Scoped',10),420)});
  await check('repeated validation reuses grapheme classification',()=>{a.validate('Validation text');const before=segments;for(let i=0;i<1000;i++)assert.equal(a.validate('Validation text'),'Validation text');assert.equal(segments,before)});
  await check('unsupported glyph failures are preserved and are not cached as success',()=>{for(let i=0;i<2;i++)assert.throws(()=>a.width('\udbff\udfff',10),/U\+10ffff/)});
  await check('long product bodies are not retained as oversized cache entries',()=>{const value='x'.repeat(50000),before=fontCalls;assert.equal(a.width(value,10),500000);assert.equal(a.width(value,10),500000);assert.equal(fontCalls-before,2)});
  await check('many distinct widths evict old text instead of retaining all inputs',()=>{a.width('old-width',10);for(let i=0;i<5000;i++)a.width('unique-'+i,10);const before=fontCalls;a.width('old-width',10);assert.equal(fontCalls,before+1)});
  await check('retained character budget also bounds a small number of long entries',()=>{a.width('old-long-width',10);for(let i=0;i<100;i++)a.width('x'.repeat(4000)+i,10);const before=fontCalls;a.width('old-long-width',10);assert.equal(fontCalls,before+1)});
  await check('validation text is evicted under a growing character workload',()=>{a.validate('old-validation');for(let i=0;i<200;i++)a.validate('y'.repeat(2000)+i);const before=segments;a.validate('old-validation');assert.ok(segments>before)});
  await check('wrapping segments each paragraph once instead of every growing prefix',()=>{const before=segments;a.wrap('AV '.repeat(400),45,10);assert.ok(segments-before<20,'Repeated grapheme classification during wrapping')});
  await check('a final unsupported cluster keeps the original deferred validation behavior',()=>{assert.deepEqual(a.wrap('\udbff\udfff',50,10),['\udbff\udfff']);assert.throws(()=>a.wrap('\udbff\udfffA',50,10),/U\+10ffff/)});
  await check('wrapping preserves contextual font measurement instead of adding character widths',async()=>{
   const kerning=contentTestEnvironment({'./pdf-font-selection':{embedDocumentFont:async()=>({getCharacterSet:()=>Array.from({length:128},(_,i)=>i),widthOfTextAtSize:(text,size)=>text.length*size-(text.match(/AV/g)?.length??0)*size*.3})}});
   try{const text=await kerning.load('lib/multilingual-pdf-text.ts').multilingualPdfText({},'Owned Latin');assert.equal(text.width('AV AV',10),44);assert.deepEqual(text.wrap('AV AV AV',45,10),['AV AV','AV']);assert.equal(kerning.counts.providerCalls,0)}finally{kerning.close()}
  });
  await check('cache tests cannot invoke providers',()=>assert.equal(ctx.counts.providerCalls,0));
 }finally{ctx.close()}
 console.log(JSON.stringify({passed,scope:'Exact deployed0.81 real-font metrics and PDF byte golden; bounded per-PDF cache behavior with instrumented font/segmenter. Native Worker maximum printed-content timing is separate.'}));
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))await verify();
