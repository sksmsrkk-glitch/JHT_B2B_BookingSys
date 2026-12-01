import {translateText,type Locale} from './i18n-data';
import {statisticsRows} from './statistics-messages';
import {calendarLocale,parseCalendarDate} from './calendar-locale';
import type {CountView} from './statistics-period';

const languages=['ko','en','zh-CN','ja','id','es'];
const messages=new Map(statisticsRows.trim().split('\n').map(line=>{const row=line.split('|');return [row[0],row] as const}));

/** Only interface labels/definitions go through this lookup; business names stay literal. */
export function statisticsText(locale:Locale,value:string):string{
 if(locale==='ko')return value;
 const key=value.trim(),row=messages.get(key),prefix=value.match(/^\s*/)?.[0]??'',suffix=value.match(/\s*$/)?.[0]??'';if(!key)return value;
 if(row)return prefix+row[languages.indexOf(locale)]+suffix;
 if(key.endsWith(' 값을 확인해 주세요.'))return statisticsMessage(locale,'{0} 값을 확인해 주세요.',[statisticsText(locale,key.slice(0,-' 값을 확인해 주세요.'.length))]);
 const choice='조회 조건의 선택값을 확인해 주세요:';
 if(key.startsWith(choice))return statisticsText(locale,choice)+key.slice(choice.length);
 return prefix+translateText(key,locale)+suffix;
}
export function statisticsMessage(locale:Locale,key:string,values:unknown[]){return statisticsText(locale,key).replace(/\{(\d+)\}/g,(token,index)=>Number(index)<values.length?String(values[Number(index)]):token)}
export const statisticsNumber=(locale:Locale,value:number)=>new Intl.NumberFormat(calendarLocale[locale],{maximumFractionDigits:0}).format(value);
export const statisticsMoney=(locale:Locale,value:number|null)=>value===null?statisticsText(locale,'미확정'):statisticsNumber(locale,value);
export const statisticsStamp=(locale:Locale,value:number)=>new Intl.DateTimeFormat(calendarLocale[locale],{dateStyle:'medium',timeStyle:'medium',timeZone:'Asia/Seoul'}).format(value);

/** The server already rounds exact ratios to two decimals. Never convert the
 * complete ratio to Number: large ratios would lose their final decimal digits. */
export function statisticsPercent(locale:Locale,value:string|null){
 if(value===null)return '—';
 const match=/^(-?)(\d+)\.(\d{2})$/.exec(value);if(!match)return value+'%';
 const [,sign,whole,fraction]=match,integer=new Intl.NumberFormat(calendarLocale[locale],{maximumFractionDigits:0}),magnitude=BigInt(whole);
 const integerText=sign&&magnitude===BigInt(0)?integer.format(-0):integer.format(sign?-magnitude:magnitude);
 const decimal=new Intl.NumberFormat(calendarLocale[locale]).formatToParts(1.1).find(p=>p.type==='decimal')!.value;
 const exact=integerText+decimal+fraction,parts=new Intl.NumberFormat(calendarLocale[locale],{style:'percent',maximumFractionDigits:0}).formatToParts(1);let inserted=false;
 return parts.map(part=>{if(['integer','group','decimal','fraction'].includes(part.type)){if(inserted)return '';inserted=true;return exact}return part.value}).join('');
}

// The API's weekly period is always Monday–Sunday. Month views follow the
// selected locale's established calendar convention without moving any dates.
export const statisticsWeekStart=(locale:Locale,view:CountView)=>view==='WEEK'||locale==='zh-CN'||locale==='es'?1:0;
export function statisticsWeekdays(locale:Locale,view:CountView){const start=statisticsWeekStart(locale,view);return Array.from({length:7},(_,i)=>({day:(start+i)%7,label:new Intl.DateTimeFormat(calendarLocale[locale],{weekday:'short',timeZone:'UTC'}).format(new Date(Date.UTC(2024,0,7+(start+i)%7)))}))}
export function statisticsOffset(locale:Locale,view:CountView,from:string){const day=parseCalendarDate(from);return view==='MONTH'&&day?(day.getUTCDay()-statisticsWeekStart(locale,view)+7)%7:0}
export function statisticsDate(locale:Locale,date:string,full=false){const parsed=parseCalendarDate(date);return parsed?new Intl.DateTimeFormat(calendarLocale[locale],full?{dateStyle:'full',timeZone:'UTC'}:{month:'short',day:'numeric',timeZone:'UTC'}).format(parsed):date}
