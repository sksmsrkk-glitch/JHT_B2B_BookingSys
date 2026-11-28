export const supplierCurrencies=["CNY","SGD","JPY","KRW","THB","AUD","EUR","HKD","USD","MOP","GBP","TWD","MYR","RUB","NZD","CAD","AED","IDR","INR","PHP","KHR","VND","ISK","CHF","CZK","DKK","NOK","PLN","HUF","RON","BGN","RSD","UAH","HRK","SEK","MAD","TRY","KES"] as const;
export const historicalSupplierCurrencies=['BGN','HRK'] as const;
export const contactMethods={MOBILE:'휴대전화',TEL:'전화',EMAIL:'이메일',QQ:'QQ',WECHAT:'WeChat',OTHER:'기타'} as const;
export type SupplierContact={id:string;name:string;role:string;method:keyof typeof contactMethods;dialCode:string;value:string};
export type Supplier={id:string;code:string;name:string;contractName:string;currency:string;country:string;city:string;contacts:SupplierContact[];note:string;status:'ACTIVE'|'INACTIVE';revision:number;createdAt:number;updatedAt:number;resourceCount?:number};
export type SupplierLink={productId:string;optionId:string;productTitle?:string;optionName?:string;state?:string};
export type SupplierResource={id:string;supplierId:string;name:string;category:string;city:string;supplierSku:string;productCode:string;status:'ACTIVE'|'INACTIVE';revision:number;createdAt:number;updatedAt:number;links:SupplierLink[]};
