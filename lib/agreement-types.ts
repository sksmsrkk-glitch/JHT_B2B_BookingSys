export const agreementLocales=['ko','en','zh-CN','ja','id','es'] as const;
export type AgreementLocale=typeof agreementLocales[number];
export const agreementScopes=['BOOKING','APPLICATION'] as const;
export type AgreementScope=typeof agreementScopes[number];
export type AgreementText=Record<AgreementLocale,string>;
export type AgreementBlock={id:string;kind:'HTML';html:AgreementText}|{id:string;kind:'IMAGE';assetId:string;alt:AgreementText};
export type AgreementDraft={name:AgreementText;remarks:string;scopes:AgreementScope[];forcedRead:boolean;blocks:AgreementBlock[]};
/** Published editions deliberately omit internal remarks. */
export type AgreementPublication=Omit<AgreementDraft,'remarks'>;
export type AgreementRequirement={id:string;edition:number;hash:string;forcedRead:boolean};
export type AgreementBundle={scope:AgreementScope;revision:number;documents:AgreementRequirement[]};
export type AgreementAcceptedItem=AgreementRequirement&{readReceiptId?:string};
export type AgreementAcceptance={scope:AgreementScope;revision:number;locale:AgreementLocale;items:AgreementAcceptedItem[]};
export type AgreementPublicDocument={id:string;edition:number;hash:string;locale:AgreementLocale;name:string;forcedRead:boolean;blocks:({id:string;kind:'HTML';html:string}|{id:string;kind:'IMAGE';assetId:string;alt:string})[]};
export const emptyAgreementText=(text=''):AgreementText=>Object.fromEntries(agreementLocales.map(locale=>[locale,text])) as AgreementText;
