export const addonLocales=['ko','en','zh-CN','ja','id','es'] as const;
export type AddonLocale=typeof addonLocales[number];
export type AddonDefinition={
 id:string;name:string;description:string;enabled:boolean;packageIds:string[];
 limitToBookingQuantity:boolean;maxQuantity:number;applyAgencyPricing:boolean;
 unitPrice:number;inventory:'UNLIMITED'|'DAILY'|'SHARED';poolId:string;
 supplierId:string;resourceId:string;cost:number|null;costCurrency:string;
 translations:Partial<Record<AddonLocale,{name:string;description:string}>>;
};
export type AddonModel={addons:AddonDefinition[]};
export type AddonInput={id:string;quantity:number};
export type AddonStock={addonId:string;poolId:string;optionId:string;slotId:string;quantity:number;startMinute:number;endMinute:number;kind:'DAILY'|'SHARED'};
export type AddonSnapshot={id:string;name:string;names?:Partial<Record<AddonLocale,string>>;description:string;quantity:number;unitPrice:number;total:number;applyAgencyPricing:boolean;modelRevision:number;stock:AddonStock|null;agencyPricing?:any};
export const emptyAddonModel=():AddonModel=>({addons:[]});
