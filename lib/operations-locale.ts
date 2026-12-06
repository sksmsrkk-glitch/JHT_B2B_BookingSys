import {channelSkuText} from './channel-sku-messages';
import {productLifecycleText} from './product-lifecycle-messages';
import {translateText,type Locale} from './i18n-data';
/** Values remain literal, even when they contain braces, dollars or user text. */
export function formatOperationMessage(locale:Locale,source:string,values:unknown[]){return translateText(source,locale).replace(/\{(\d+)\}/g,(token,index)=>Number(index)<values.length?String(values[Number(index)]??''):token);}
export function operationErrorText(locale:Locale,source:string){
 if(source.startsWith('PL_'))return productLifecycleText(locale,source);
 if(source.startsWith('CM_'))return channelSkuText(locale,source);
 const translated=translateText(source,locale);if(locale==='ko'||translated!==source)return translated;
 const integerSuffix=' 금액·정수 범위를 확인해 주세요.';if(source.endsWith(integerSuffix))return formatOperationMessage(locale,'{0} 금액·정수 범위를 확인해 주세요.',[translateText(source.slice(0,-integerSuffix.length),locale)]);
 const fontPrefix='PDF 글꼴 미지원 문자';if(source.startsWith(fontPrefix))return translateText(fontPrefix,locale)+source.slice(fontPrefix.length);
 for(const [suffix,template]of [[' 형식·길이를 확인해 주세요.','Check the format and length of {0}.'],[' 항목을 입력해 주세요.','Enter {0}.'],['를 확인해 주세요.','Check {0}.']] as const){
  if(source.endsWith(suffix))return formatOperationMessage(locale,template,[translateText(source.slice(0,-suffix.length),locale)]);
 }
 return source;
}
/** Read typed server fields; never split a business unit or parse numbers from an error sentence. */
export function sellingErrorText(locale:Locale,error:unknown){
 const value=error&&typeof error==='object'?error as {message?:unknown;details?:unknown}:null;
 const details=value?.details as Record<string,unknown>|undefined;
 if(details?.code==='STOCK_CAPACITY_BELOW_USED'&&typeof details.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(details.date)&&typeof details.used==='number'&&Number.isSafeInteger(details.used)&&details.used>=0&&typeof details.unitLabel==='string')
  return formatOperationMessage(locale,'{0}: 이미 점유한 최대 {1}{2}보다 적게 설정할 수 없습니다.',[details.date,details.used,details.unitLabel]);
 return operationErrorText(locale,typeof value?.message==='string'?value.message:typeof error==='string'?error:'처리 중 문제가 발생했습니다.');
}
