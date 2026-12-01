import {agentVoucherLocales,type AgentVoucherLocale} from './agent-voucher-types';
export const voucherRecipients=['AGENT','SUPPLIER','FINANCE'] as const;
export type VoucherRecipient=typeof voucherRecipients[number];
export const voucherDateFormats=['ISO','ISO_EN','DMY_EN','MDY_EN'] as const;
export type VoucherDateFormat=typeof voucherDateFormats[number];
export const voucherSubjectTokens=['BookingNo','ProductName','ProductNameSC','ProductNameEN','ProductNameTC','OrderNo','CheckIn','GuestName'] as const;
export type VoucherProfile={title:string;headerHtml:string;footerHtml:string;confirmedSubject:string;resendSubject:string;newOrderSubject:string;emailBody:string};
export type VoucherTemplate={name:string;recipient:VoucherRecipient;scopeId:string;enabled:boolean;senderName:string;replyTo:string;defaultLocale:AgentVoucherLocale;dateFormat:VoucherDateFormat;logoId:string|null;includeGuests:boolean;showPrice:boolean;showCreatedAt:boolean;showCancellation:boolean;showGuideQr:boolean;profiles:Record<AgentVoucherLocale,VoucherProfile>;attachments:{assetId:string;productIds:string[]}[]};
export type VoucherTemplateVersion={id:string;version:number;document:VoucherTemplate};
export type VoucherAsset={id:string;kind:'LOGO'|'IMAGE'|'ATTACHMENT';name:string;mime:string;bytes:number;sha256:string};
export type VoucherBranding={templateId:string;version:number;locale:AgentVoucherLocale;profile:VoucherProfile;dateFormat:VoucherDateFormat;logoId:string|null;attachmentIds:string[];guideUrl?:string;assets:VoucherAsset[]};
export function defaultVoucherTemplate(recipient:VoucherRecipient='AGENT',scopeId=''):VoucherTemplate{return {name:recipient+' default',recipient,scopeId,enabled:true,senderName:'Jung Ho Travel',replyTo:'',defaultLocale:'en',dateFormat:'ISO',logoId:null,includeGuests:true,showPrice:false,showCreatedAt:true,showCancellation:false,showGuideQr:false,profiles:Object.fromEntries(agentVoucherLocales.map(l=>[l.id,{title:'',headerHtml:'',footerHtml:'',confirmedSubject:'[JUNG HO TRAVEL] {BookingNo} {ProductName} {CheckIn}',resendSubject:'[JUNG HO TRAVEL] {BookingNo} {ProductName} {CheckIn}',newOrderSubject:'[JUNG HO TRAVEL] {BookingNo} {ProductName} {CheckIn}',emailBody:'{ProductName}\n{BookingNo}\n{CheckIn}'}])) as Record<AgentVoucherLocale,VoucherProfile>,attachments:[]};}
