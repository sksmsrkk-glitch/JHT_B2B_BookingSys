import {AppError} from './booking-logic';
import {normalizeProductType,type ProductType} from './product-discovery';
import type {ProductSourceLocale} from './product-language';
export type TemplateBinding={id:string;revision:number;version:number};
export type TemplateCopyBinding=TemplateBinding&{reviewed:true;acceptUnavailableTags:boolean};
export type TemplateMetadata={name:string;description:string;country:string;city:string;productType:ProductType};
export type TemplateCard={id:string;revision:number;version:number;status:'ACTIVE'|'ARCHIVED';metadata:TemplateMetadata;sourceId:string;sourceLocale:ProductSourceLocale;demo:boolean;createdAt:number;updatedAt:number;thumbnail:string|null};
export const templateFold=(s:string)=>s.normalize('NFKC').trim().replace(/\s+/gu,' ').toLocaleLowerCase('und');
export function templateText(value:unknown,max:number,required=false,multiline=false){if(typeof value!=='string'||value.length>max||(multiline?/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/:/[\u0000-\u001f\u007f]/).test(value)||required&&!value.trim())throw new AppError('TEMPLATE_INPUT');return value.trim().normalize('NFC')}
export function templateId(value:unknown){if(typeof value!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(value))throw new AppError('TEMPLATE_INPUT');return value}
export function templateKey(value:unknown){if(typeof value!=='string'||!/^[A-Za-z0-9_-]{16,100}$/.test(value))throw new AppError('TEMPLATE_INPUT');return value}
export function templateRevision(value:unknown,zero=false){if(typeof value!=='number'||!Number.isSafeInteger(value)||value<(zero?0:1))throw new AppError('TEMPLATE_INPUT');return value}
export function templateHash(value:unknown){if(typeof value!=='string'||!/^[a-f0-9]{64}$/.test(value))throw new AppError('TEMPLATE_INPUT');return value}
export function templateObject(value:any,keys:string[]){if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!keys.includes(k)))throw new AppError('TEMPLATE_INPUT');return value}
export function templateBinding(value:any):TemplateBinding{templateObject(value,['id','revision','version']);return {id:templateId(value.id),revision:templateRevision(value.revision),version:templateRevision(value.version)}}
export function templateCopyBinding(value:any):TemplateCopyBinding{templateObject(value,['id','revision','version','reviewed','acceptUnavailableTags']);if(value.reviewed!==true||typeof value.acceptUnavailableTags!=='boolean')throw new AppError('TEMPLATE_REVIEW');return {...templateBinding({id:value.id,revision:value.revision,version:value.version}),reviewed:true,acceptUnavailableTags:value.acceptUnavailableTags}}
export function templateMetadata(value:any):TemplateMetadata{templateObject(value,['name','description','country','city','productType']);let type:ProductType|null;try{type=normalizeProductType(value.productType)}catch{throw new AppError('TEMPLATE_INPUT')}if(!type)throw new AppError('TEMPLATE_INPUT');return {name:templateText(value.name,200,true),description:templateText(value.description,1000,false,true),country:templateText(value.country,80),city:templateText(value.city,100),productType:type}}
export type TemplateMutation={op:'CAPTURE'|'UPDATE'|'REFRESH'|'STATUS';requestKey:string;reviewed:true;id?:string;revision?:number;sourceId?:string;sourceRevision?:number;sourceHash?:string;commerceRevision?:number;metadata?:TemplateMetadata;status?:'ACTIVE'|'ARCHIVED'};
export function templateMutation(value:any):TemplateMutation{
 const op=value?.op;if(!['CAPTURE','UPDATE','REFRESH','STATUS'].includes(op))throw new AppError('TEMPLATE_INPUT');
 const source=op==='CAPTURE'||op==='REFRESH',existing=op!=='CAPTURE';templateObject(value,['op','requestKey','reviewed',...(existing?['id','revision']:[]),...(source?['sourceId','sourceRevision','sourceHash','commerceRevision']:[]),...(op==='STATUS'?['status']:['metadata'])]);
 if(value.reviewed!==true)throw new AppError('TEMPLATE_REVIEW');if(op==='STATUS'&&!['ACTIVE','ARCHIVED'].includes(value.status))throw new AppError('TEMPLATE_INPUT');
 return {op:op as 'CAPTURE'|'UPDATE'|'REFRESH'|'STATUS',requestKey:templateKey(value.requestKey),reviewed:true as const,...(existing?{id:templateId(value.id),revision:templateRevision(value.revision)}:{}),...(source?{sourceId:templateId(value.sourceId),sourceRevision:templateRevision(value.sourceRevision,true),sourceHash:templateHash(value.sourceHash),commerceRevision:templateRevision(value.commerceRevision,true)}:{}),...(op==='STATUS'?{status:value.status as 'ACTIVE'|'ARCHIVED'}:{metadata:templateMetadata(value.metadata)})};
}
