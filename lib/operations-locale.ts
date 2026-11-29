import {translateText,type Locale} from './i18n-data';
/** Values remain literal, even when they contain braces, dollars or user text. */
export function formatOperationMessage(locale:Locale,source:string,values:unknown[]){return translateText(source,locale).replace(/\{(\d+)\}/g,(token,index)=>Number(index)<values.length?String(values[Number(index)]??''):token);}
export function operationErrorText(locale:Locale,source:string){
 const translated=translateText(source,locale);if(locale==='ko'||translated!==source)return translated;
 for(const [suffix,template]of [[' 형식·길이를 확인해 주세요.','Check the format and length of {0}.'],[' 항목을 입력해 주세요.','Enter {0}.'],['를 확인해 주세요.','Check {0}.']] as const){
  if(source.endsWith(suffix))return formatOperationMessage(locale,template,[translateText(source.slice(0,-suffix.length),locale)]);
 }
 return source;
}
