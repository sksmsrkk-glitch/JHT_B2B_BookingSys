export type AffiliateSettings={enabled:boolean;validityDays:number};
export type AffiliateReceivingAccount={id:string;type:'BANK'|'ALIPAY'|'WECHAT';bankName:string;number:string;isDefault:boolean};
export type AffiliateProfile={
 id:string;kind:'EXTERNAL'|'INTERNAL';code:string;loginName:string;name:string;email:string;
 phonePrefix:string;phone:string;memo:string;currency:string;status:'ACTIVE'|'DISABLED';
 groupId:string|null;staffUserId:string|null;receivingAccounts:AffiliateReceivingAccount[];
};
export type AffiliateRule={kind:'PERCENT';basisPoints:number}|{kind:'AMOUNT';currency:string;amountMinor:number};
export type AffiliateGroup={id:string;name:string;status:'ACTIVE'|'DISABLED';rule:AffiliateRule};
export type AffiliateDocument={settings:AffiliateSettings;groups:AffiliateGroup[];profiles:AffiliateProfile[]};
export type AffiliateBinding={affiliateId:string;revision:number;expiresAt:number};
/** A private estimate, never a customer price/discount or authorization to pay. */
export type AffiliateOffer={
 contract:'JHT_AFFILIATE_V1';basis:'AFTER_COUPON_KRW';affiliateId:string;code:string;groupId:string;
 currency:string;rule:AffiliateRule;rates:Record<string,number>;basisKrw:number;units:number;
 estimatedMinor:number;estimatedKrw:number;settlementKrw:number;conversionDifferenceKrw:number;exceedsRevenue:boolean;
};
export type AffiliateBookingPosition={status:'REQUESTED'|'CONFIRMED'|'REJECTED'|'CANCELLED';version:number;totalKrw:number;units:number};
export type AffiliateReview={id:string;currency:string;position:AffiliateBookingPosition;approvedMinor:number;reason:string};
export type AffiliatePayment={id:string;type:'PAYMENT'|'RETURN';currency:string;amountMinor:number;voided:boolean};
