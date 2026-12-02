// The same normalization is used for server writes and readback reconciliation.
import {validateFareTranslationValue,fareTranslationValueLimit} from './fare-translation';
export const translationValueLimit=(key:string,original:string)=>fareTranslationValueLimit(key)??Math.max(1000,original.length*5+200);
export function validateTranslationValues(fields:any,source:Record<string,string>){
 if(!fields||typeof fields!=='object'||Array.isArray(fields)||Object.keys(fields).length!==Object.keys(source).length)throw Error('TRANSLATION_FIELDS');
 const result:Record<string,string>={};
 for(const key of Object.keys(source)){
  if(typeof fields[key]!=='string'||fields[key].length>Math.max(1000,source[key].length*5+200)||source[key]&&!fields[key].trim())throw Error('TRANSLATION_FIELDS');
  const value=fields[key].trim();validateFareTranslationValue(key,value,source[key]);result[key]=(key.startsWith('content.rich.text.')||/^content\.richSections\.[A-Za-z]+\.text\./.test(key))?(source[key].match(/^\s*/)?.[0]??'')+value+(source[key].match(/\s*$/)?.[0]??''):value;
 }
 if(JSON.stringify(result).length>(Object.keys(source).some(k=>k.startsWith('content.richSections.')||/^option\.[^.]+\.fare\./.test(k))?600000:120000))throw Error('TRANSLATION_LIMIT');return result;
}
export function sameTranslationValues(a:Record<string,string>,b:Record<string,string>){const keys=Object.keys(a);return keys.length===Object.keys(b).length&&keys.every(key=>Object.hasOwn(b,key)&&a[key]===b[key])}
