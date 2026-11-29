export const couponLocales=['ko','en','zh-CN','ja','id','es'] as const;
export type CouponLocale=typeof couponLocales[number];
export type CouponPeriod={from:string;to:string};
export type CouponTarget={productId:string;packageIds:string[]|null};
export type CouponDefinition={
 id:string;code:string;name:string;names:Partial<Record<CouponLocale,string>>;memo:string;
 status:'ACTIVE'|'DISABLED';currency:string;type:'FIXED'|'PERCENT';value:number;
 minimumMinor:number;maximumMinor:number|null;usageLimit:number|null;
 bookingPeriods:CouponPeriod[];travelPeriods:CouponPeriod[];weekdays:number[];
 scope:'ALL'|'INCLUDE'|'EXCLUDE';targets:CouponTarget[];
};
export type CouponLine={key:string;productId:string;packageId:string;serviceDate:string;totalKrw:number};
export type CouponCalculation={
 couponId:string;code:string;name:string;names:Partial<Record<CouponLocale,string>>;
 currency:string;fxMicros:number;ruleVersion:1;eligibleKrw:number;discountKrw:number;
 beforeKrw:number;totalKrw:number;
 allocations:{key:string;eligible:boolean;beforeKrw:number;discountKrw:number;afterKrw:number}[];
};
