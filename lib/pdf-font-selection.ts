import {env} from 'cloudflare:workers';
import fontkit from '@pdf-lib/fontkit';
import {pdfFontBase64} from '@/assets/pdf-font';
import type {PDFDocument} from 'pdf-lib';
import {loadCjkFont,fontCacheStatus} from './pdf-font-cache';
const nanum=Uint8Array.from(atob(pdfFontBase64),c=>c.charCodeAt(0));let supported:Set<number>|undefined,cjk:Promise<Uint8Array>|undefined;
async function cjkBytes(){cjk??=loadCjkFont(env.BUCKET).catch(e=>{cjk=undefined;throw e});return cjk;}
export async function prepareCjkFont(){if(!(await fontCacheStatus(env.BUCKET)).prepared)cjk=undefined;await cjkBytes();return fontCacheStatus(env.BUCKET);}
export async function embedDocumentFont(pdf:PDFDocument,content:unknown){supported??=new Set((fontkit.create(nanum) as any).characterSet);const text=JSON.stringify(content).normalize('NFC'),needsCjk=Array.from(text).some(c=>!supported!.has(c.codePointAt(0)!)&&!/[\r\n\t]/.test(c));if(!needsCjk)return pdf.embedFont(nanum,{subset:false});return pdf.embedFont(await cjkBytes(),{subset:true});}
