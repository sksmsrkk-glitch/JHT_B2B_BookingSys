import type {Product} from './catalog';
import type {SaleOption} from './selling-types';

export const fareTextPrefix=(optionId:string,fareId:string)=>'option.'+optionId+'.fare.'+fareId+'.';
export function fareTranslationValueLimit(key:string){const m=/^option\.[^.]+\.fare\.[^.]+\.(name|remarks|return\.[^.]+\.description)$/.exec(key);return m?(m[1]==='name'?150:m[1]==='remarks'?1000:300):undefined;}
export const emptyFareTranslationSource=(key:string,source:string)=>fareTranslationValueLimit(key)!==undefined&&!source;
export function validateFareTranslationValue(key:string,value:string,original:string){const max=fareTranslationValueLimit(key);if(max===undefined)return;if(value.length>max||!original&&value||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value))throw Error('TRANSLATION_FIELDS');}
export function fareTextFields(option:SaleOption){const fields:Record<string,string>={};for(const fare of option.fareCategories??[]){const prefix=fareTextPrefix(option.id,fare.id);fields[prefix+'name']=fare.name;fields[prefix+'remarks']=fare.remarks;for(const row of fare.returnTimes??[])fields[prefix+'return.'+row.time+'.description']=row.description;}return fields;}
/** Only text is overlaid. Codes, age limits, prices, stock and clocks stay booked. */
export function overlayFareText(option:SaleOption,fields:Record<string,string>){for(const fare of option.fareCategories??[]){const prefix=fareTextPrefix(option.id,fare.id);fare.name=fields[prefix+'name']??fare.name;fare.remarks=fields[prefix+'remarks']??fare.remarks;for(const row of fare.returnTimes??[])row.description=fields[prefix+'return.'+row.time+'.description']??row.description;}}
export function fareTranslationPins(product:Product){return (product.sellingModel?.packages??[]).flatMap(pkg=>pkg.options.filter(o=>o.fareCategories!==undefined).map(option=>({packageId:pkg.id,optionId:option.id,fares:option.fareCategories!.map(f=>({id:f.id,kind:f.kind,enabled:f.enabled,...(f.age?{age:structuredClone(f.age)}:{}),...(f.inventory?{inventory:structuredClone(f.inventory)}:{}),...(f.returnTimes?{returnTimes:f.returnTimes.map(r=>r.time)}:{})}))})));}
/** Provider context describes fare meaning, never money, inventory or guests. */
export function fareTranslationContext(product:Product){return fareTranslationPins(product).map(p=>({optionId:p.optionId,fares:p.fares.map(({id,kind,age,returnTimes})=>({id,kind,...(age?{age}:{}),...(returnTimes?{returnTimes}:{})}))}));}
export function translationGenerationInput(fields:Record<string,string>,context:ReturnType<typeof fareTranslationContext>){return JSON.stringify(context.length?{fields,fareContext:context}:fields);}
