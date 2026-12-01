import {purchaseDb as db} from './procurement-source';
import {digest,AppError} from './booking-logic';
import {productTranslationSource} from './translation-fields';
import {sourceLocaleOf} from './product-language';
import {renderVoucherTokens,voucherTokens,voucherDay} from './voucher-template-core';
import {resolvedVoucherAssets} from './voucher-templates';
import {defaultVoucherTemplate,type VoucherTemplateVersion,type VoucherAsset} from './voucher-template-types';
import type {AgentVoucherLocale} from './agent-voucher-types';
export type VoucherEnvelope={messageVersion:2;templateId:string|null;templateVersion:number;senderName:string;replyTo:string;attachments:VoucherAsset[]};
export async function voucherMessage(template:VoucherTemplateVersion|null,booking:any,event:'CONFIRMED'|'RESEND'|'NEW_ORDER',locale:AgentVoucherLocale,includeGuests=true){
 const document=template?.document??defaultVoucherTemplate(),profile=document.profiles[locale],s=typeof booking.snapshot==='string'?JSON.parse(booking.snapshot):booking.snapshot,product=s.product,values:Record<string,string>={BookingNo:booking.reference,ProductName:booking.product_title,CheckIn:voucherDay(booking.service_date,document.dateFormat),GuestName:includeGuests?[s.bookingAnswers?.travelers?.[0]?.nameEn,s.bookingAnswers?.travelers?.[0]?.nameZh].filter(Boolean).join(' / '):'',OrderNo:''};
 const requested=new Set([...voucherTokens(event==='NEW_ORDER'?profile.newOrderSubject:event==='RESEND'?profile.resendSubject:profile.confirmedSubject),...voucherTokens(profile.emailBody)]);
 const order=requested.has('OrderNo')?await db().prepare('SELECT o.reference FROM orders o JOIN order_items i ON i.order_id=o.id WHERE i.booking_id=? LIMIT 1').bind(booking.id).first<any>():null;values.OrderNo=order?.reference??'';
 if(product&&['ProductNameEN','ProductNameSC','ProductNameTC'].some(k=>requested.has(k))){const aliases={en:'ProductNameEN','zh-CN':'ProductNameSC','zh-TW':'ProductNameTC'},original=sourceLocaleOf(product),hash=Array.isArray(product.includes)?await digest(productTranslationSource(product)):null,rows=(await db().prepare("SELECT locale,fields,source_hash FROM product_translations WHERE product_id=? AND status='REVIEWED' AND locale IN ('en','zh-CN','zh-TW')").bind(booking.product_id??product.id).all<any>()).results;for(const [language,key]of Object.entries(aliases)){if(original===language)values[key]=booking.product_title;else{const row=rows.find(r=>r.locale===language&&hash!==null&&r.source_hash===hash);if(row){const title=JSON.parse(row.fields).title;if(typeof title==='string'&&title.trim())values[key]=title;}}}}
 const subject=renderVoucherTokens(event==='NEW_ORDER'?profile.newOrderSubject:event==='RESEND'?profile.resendSubject:profile.confirmedSubject,values,true),body=renderVoucherTokens(profile.emailBody,values),eligible=template?document.attachments.filter(a=>!a.productIds.length||a.productIds.includes(booking.product_id??product?.id)).map(a=>a.assetId):[],all=template?await resolvedVoucherAssets(template):[],attachments=all.filter(a=>eligible.includes(a.id));
 if(attachments.length!==eligible.length)throw new AppError('VT_ASSET',409);const envelope:VoucherEnvelope={messageVersion:2,templateId:template?.id??null,templateVersion:template?.version??0,senderName:document.senderName,replyTo:document.replyTo,attachments};return {subject,body,envelope};
}
