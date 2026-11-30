// Content languages are independent of the six portal interface languages.
export const productSourceLocales=['ko','en','zh-CN','ja','id','es','th','vi','zh-TW','it','fr','pt','ms'] as const;
export const legacyProductLocales=['ko','en','zh-CN','ja','id','es'] as const;
export type ProductSourceLocale=typeof productSourceLocales[number];
export function normalizeSourceLocale(value:unknown):ProductSourceLocale{
 if(value===undefined)return 'ko';
 if(typeof value!=='string'||!(productSourceLocales as readonly string[]).includes(value))throw Error('PRODUCT_SOURCE_LOCALE');
 return value as ProductSourceLocale;
}
export function sourceLocaleOf(product:{sourceLocale?:unknown}){return normalizeSourceLocale(product.sourceLocale)}
export function translationTargets(product:{sourceLocale?:unknown}){return productSourceLocales.filter(locale=>locale!==sourceLocaleOf(product))}
const itineraryTitles:Record<ProductSourceLocale,string>={ko:'일정 안내',en:'Itinerary','zh-CN':'行程说明',ja:'日程案内',id:'Jadwal perjalanan',es:'Itinerario',th:'กำหนดการ',vi:'Lịch trình','zh-TW':'行程說明',it:'Itinerario',fr:'Itinéraire',pt:'Itinerário',ms:'Jadual perjalanan'};
export function sourceItineraryTitle(locale:ProductSourceLocale){return itineraryTitles[locale]}
