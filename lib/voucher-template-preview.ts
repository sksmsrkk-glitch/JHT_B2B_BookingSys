import {portalOrigin} from './portal-origin';
import {normalizeVoucherTemplate} from './voucher-template-core';
import {freezeVoucherBranding} from './voucher-template-render';
import {renderAgentVoucher} from './agent-voucher-pdf';
import {isAgentVoucherLocale,agentVoucherCopy} from './agent-voucher-types';
import {voucherReadFence,voucherPrivateHeaders} from './voucher-templates';
import type {AuthorizationGuard} from './authorization-transaction';
import {AppError} from './booking-logic';
export async function previewVoucherTemplate(input:any,guard?:AuthorizationGuard){const document=normalizeVoucherTemplate(input.document),locale=input.locale??document.defaultLocale;if(!isAgentVoucherLocale(locale))throw new AppError('VT_INPUT');const branding=await freezeVoucherBranding({id:'PREVIEW',version:1,document},locale,''),c=agentVoucherCopy(locale);if(branding&&document.showGuideQr)branding.guideUrl=new URL('/guide-info?bookingId=PREVIEW',portalOrigin).href;const bytes=await renderAgentVoucher({locale,number:'JHT-PREVIEW',title:document.profiles[locale].title||c.title,issuedAt:Date.now(),issuedLabel:c.issued,none:c.none,printLabel:c.print,rows:[{label:'BOOKING NO',value:'JHT-PREVIEW'},{label:'PRODUCT',value:'Sample service'},{label:'SERVICE DATE',value:'2027-01-15'},{label:'GUEST',value:'Sample guest'}],issuerName:'JUNG HO TRAVEL',issuerAddress:'',issuerContact:'',disclosure:c.disclosure,branding});if(bytes.length>4000000)throw new AppError('VT_SIZE',413);await voucherReadFence(guard);return new Response(new Uint8Array(bytes),{headers:{...voucherPrivateHeaders,'Content-Type':'application/pdf','Content-Disposition':'inline; filename="JHT-template-preview.pdf"','Content-Length':String(bytes.length)}});}
