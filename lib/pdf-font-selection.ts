import {AppError} from './booking-logic';
import {env} from 'cloudflare:workers';
import fontkit from '@pdf-lib/fontkit';
import {pdfFontBase64} from '@/assets/pdf-font';
import type {PDFDocument} from 'pdf-lib';
import {loadCjkFont,fontCacheStatus} from './pdf-font-cache';
const nanum=Uint8Array.from(atob(pdfFontBase64),c=>c.charCodeAt(0));let supported:Set<number>|undefined,cjk:Promise<Uint8Array>|undefined;
async function cjkBytes(){cjk??=loadCjkFont(env.BUCKET).catch(e=>{cjk=undefined;throw e});return cjk;}
export async function prepareCjkFont(){try{if(!(await fontCacheStatus(env.BUCKET)).prepared)cjk=undefined;await cjkBytes();return await fontCacheStatus(env.BUCKET)}catch(e){const message=String((e as Error)?.message??''),code=/^FONT_[A-Z_0-9]+$/.test(message)?message:'FONT_PREPARE';console.error('JHT_CJK_FONT_PREPARE',code);throw new AppError('공용 PDF 글꼴 준비에 실패했습니다 ('+code+'). 다시 시도해 주세요.',503);}}
export async function embedDocumentFont(pdf:PDFDocument,content:unknown){supported??=new Set((fontkit.create(nanum) as any).characterSet);const text=JSON.stringify(content).normalize('NFC');let needsCjk=false;for(const c of text)if(!supported.has(c.codePointAt(0)!)&&!/[\r\n\t]/.test(c)){needsCjk=true;break}if(!needsCjk)return pdf.embedFont(nanum,{subset:false});return pdf.embedFont(await cjkBytes(),{subset:true});}
