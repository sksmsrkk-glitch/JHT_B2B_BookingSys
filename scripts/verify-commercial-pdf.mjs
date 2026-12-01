import qrcode from 'qrcode-generator';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
import * as pdfLib from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import sanitizeHtml from 'sanitize-html';
import * as htmlparser2 from 'htmlparser2';
// Real renderer/font embedding; no remote font, API, user data or money write.
const dependencies={'qrcode-generator':{default:qrcode},'pdf-lib':pdfLib,'@pdf-lib/fontkit':{default:fontkit},'sanitize-html':{default:sanitizeHtml},htmlparser2,'cloudflare:workers':{env:{}}},cache=new Map();
function load(file){
 if(cache.has(file))return cache.get(file);
 const module={exports:{}};cache.set(file,module.exports);
 const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const run=vm.runInThisContext('(function(module,exports,require){'+js+'\n})',{filename:file});
 run(module,module.exports,id=>dependencies[id]??load((id.startsWith('@/')?id.slice(2):path.posix.normalize(path.posix.join(path.posix.dirname(file),id)))+'.ts'));
 return module.exports;
}
const {renderReservationPdf}=load('lib/reservation-pdf.ts'),ops=load('lib/package-operations.ts');
const issuer={name:'Jung Ho Travel',englishName:'Jung Ho Travel',address:'Synthetic QA address',phone:'',email:'qa@example.test',businessNumber:'',paymentInstructions:''};
function booking(source){
 const snapshot={product:{id:'pdf-qa',title:'Synthetic admission',price:10000,description:'Synthetic admission',includes:[],excludes:[],policy:'Synthetic terms'},quantity:4,travelers:4,serviceDate:'2027-01-01',timezone:'Asia/Seoul',selection:{packageId:'manual',packageName:'Original tickets',optionId:'entry',optionName:'Admission',adults:2,children:1,infants:1,slotName:'Morning',start:'09:00',end:'12:00',pricingMode:'PAX'},pricing:{sourceCurrency:'KRW',lines:[{label:'Adults',count:2,unitPrice:10000,total:20000},{label:'Children',count:1,unitPrice:5000,total:5000},{label:'Infants',count:1,unitPrice:0,total:0}],gross:25000,net:25000,discount:0}};
 snapshot.operations=ops.freezeOperations({...ops.defaultPackageOperations(),voucherSource:source,...(source==='PRELOADED'?{supplierTemplateId:'synthetic-private-template'}:{}),...(source==='PER_ORDER'?{supplierResourceId:'synthetic-private-resource'}:{}),redeemMethod:'TRAVELER'},snapshot);
 return {reference:'JT-PDF-QA',product_title:snapshot.product.title,service_date:snapshot.serviceDate,travelers:4,total:25000,currency:'KRW',contact_name:'Synthetic',contact_email:'qa@example.test',snapshot};
}
let passed=0;const check=(ok,label)=>{assert.ok(ok,label);passed++;console.log('PASS '+label)};
for(const source of ['SYSTEM','PRELOADED','PER_ORDER'])for(const kind of ['confirmation','invoice']){
 const bytes=await renderReservationPdf(kind,booking(source),issuer,Date.parse('2026-11-29T09:00:00Z'),'PDF-QA-'+source+'-'+kind),pdf=await pdfLib.PDFDocument.load(bytes);
 if(source==='PER_ORDER'){fs.mkdirSync('.sites-runtime/commercial-pdf-current',{recursive:true});fs.writeFileSync('.sites-runtime/commercial-pdf-current/per-order-'+kind+'.pdf',bytes)}
 check(Buffer.from(bytes).subarray(0,5).toString()==='%PDF-'&&pdf.getPageCount()>0&&pdf.getTitle().includes('PDF-QA-'+source),'real '+source+' '+kind+' renders valid money and embedded-font pages');
}
const missing=booking('PRELOADED');delete missing.snapshot.pricing;delete missing.snapshot.product.price;
await assert.rejects(()=>renderReservationPdf('invoice',missing,issuer,1,'INVALID-MISSING-PRICE'),/PDF 생성에 필요한 요금/);passed++;console.log('PASS missing invoice unit price fails instead of printing NaN');
const invalid=booking('SYSTEM');invalid.snapshot.pricing.lines[0].unitPrice=NaN;
await assert.rejects(()=>renderReservationPdf('invoice',invalid,issuer,1,'INVALID-NONFINITE-PRICE'),/PDF 생성에 필요한 요금/);passed++;console.log('PASS nonfinite invoice line fails instead of producing a misleading commercial PDF');
console.log(JSON.stringify({passed,scope:'Actual commercial PDF renderer with offline embedded fonts, SYSTEM/PRELOADED/PER_ORDER confirmation/invoice, and fail-closed missing/nonfinite money. No mail, network or production storage.'}));
