import {packageServiceLanguages,packageDurationUnits,packageServiceRanges,packageServiceCopy,packageServiceDetailsField,packageServiceErrors} from './package-service-details';
import {AppError} from './booking-logic';
const fold=(value:string)=>value.normalize('NFKC').trim().toLowerCase();
function choice<T extends string>(raw:string,codes:readonly T[],labels:Record<T,string>,error:string,aliases:Partial<Record<T,readonly string[]>>={}){const value=raw.trim();if(!value)return undefined;const found=codes.find(code=>fold(value)===fold(code)||fold(value)===fold(labels[code])||(aliases[code]??[]).some(alias=>fold(value)===fold(alias)));if(!found)throw new AppError(error);return found;}
// The source UI labels are explicit aliases; an unobserved CSV value is never guessed.
export function packageServiceCsvFields(values:Record<string,string>){
 const copy=packageServiceCopy('en'),language=choice(values.serviceLanguage??'',packageServiceLanguages,copy.languages,packageServiceErrors.language),range=choice(values.serviceRange??'',packageServiceRanges,copy.ranges,packageServiceErrors.range,{OUT_OF_TOWN:['outoftown']}),raw=(values.durationValue??'').trim(),unit=choice(values.durationUnit??'',packageDurationUnits,copy.units,packageServiceErrors.duration);
 let duration;if(raw||unit){if(!/^[0-9]+(?:\.0+)?$/.test(raw)||!unit)throw new AppError(packageServiceErrors.duration);duration={value:Number(raw),unit};}
 return packageServiceDetailsField({...(language?{language}:{}),...(duration?{duration}:{}),...(range?{range}:{})});
}
