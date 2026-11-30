export const productSourceLocales=['ko','en','zh-CN','ja','id','es'] as const;
export type ProductSourceLocale=typeof productSourceLocales[number];
export function normalizeSourceLocale(value:unknown):ProductSourceLocale{
 if(value===undefined)return 'ko';
 if(typeof value!=='string'||!(productSourceLocales as readonly string[]).includes(value))throw Error('PRODUCT_SOURCE_LOCALE');
 return value as ProductSourceLocale;
}
export function sourceLocaleOf(product:{sourceLocale?:unknown}){return normalizeSourceLocale(product.sourceLocale)}
export function translationTargets(product:{sourceLocale?:unknown}){return productSourceLocales.filter(locale=>locale!==sourceLocaleOf(product))}
