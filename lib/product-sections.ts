import {AppError} from './booking-logic';
import {richImages,richPlainText,sanitizeProductHtml} from './rich-text';

export const productRichSectionKeys=['inclusions','exclusions','instruction','bookingInstructions','bookingRestriction','importantNotifications'] as const;
export type ProductRichSectionKey=typeof productRichSectionKeys[number];
export type ProductRichSections=Partial<Record<ProductRichSectionKey,string>>;
export type ProductSectionKey='itinerary'|ProductRichSectionKey;
export const productSectionLimit=50000;
type Content={richHtml?:string;richSections?:ProductRichSections;instructions?:string;bookingInfo?:string};

export function normalizeRichSections(value:unknown):ProductRichSections|undefined{
 if(value===undefined)return undefined;
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!productRichSectionKeys.includes(k as ProductRichSectionKey)))throw new AppError('PRODUCT_SECTIONS_INPUT');
 const result:ProductRichSections={};
 for(const key of productRichSectionKeys)if(Object.hasOwn(value,key)){
  const html=(value as Record<string,unknown>)[key];
  if(typeof html!=='string'||html.length>productSectionLimit)throw new AppError('PRODUCT_SECTIONS_LIMIT');
  const safe=sanitizeProductHtml(html.trim());if(safe.length>productSectionLimit)throw new AppError('PRODUCT_SECTIONS_LIMIT');
  const images=richImages(safe);if(images.length>100)throw new AppError('PRODUCT_SECTIONS_IMAGES');
  if(richImages(html).some(url=>!images.includes(url)))throw new AppError('PRODUCT_SECTIONS_IMAGE_URL');
  // An explicit empty section suppresses its legacy plain-text fallback.
  result[key]=safe;
 }
 return Object.keys(result).length?result:undefined;
}
export function productContentHtmls(content?:Content){return [content?.richHtml??'',...productRichSectionKeys.map(k=>content?.richSections?.[k]??'')];}
export function productContentImages(content?:Content){return [...new Set(productContentHtmls(content).flatMap(richImages))];}
export function mapProductContentHtml<T extends Content>(content:T,replace:(html:string)=>string):T{
 return {...content,richHtml:replace(content.richHtml??''),...(content.richSections?{richSections:Object.fromEntries(productRichSectionKeys.filter(k=>Object.hasOwn(content.richSections!,k)).map(k=>[k,replace(content.richSections![k]!)]))}:{})};
}
export function plainSectionHtml(text:string){return text?'<p>'+text.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!)).replace(/\r?\n/g,'<br>')+'</p>':'';}
export function sectionContent(product:{content?:Content;includes?:string[];excludes?:string[]},key:ProductRichSectionKey){
 const html=product.content?.richSections?.[key];
 if(html!==undefined)return {html,text:richPlainText(html)};
 const text=key==='inclusions'?(product.includes??[]).join('\n'):key==='exclusions'?(product.excludes??[]).join('\n'):key==='instruction'?product.content?.instructions??'':key==='bookingInstructions'?product.content?.bookingInfo??'':'';
 return {html:plainSectionHtml(text),text};
}
export function productDocumentSections(product:Parameters<typeof sectionContent>[0]){
 return [{key:'itinerary' as ProductSectionKey,html:product.content?.richHtml??''},...productRichSectionKeys.map(key=>({key,html:sectionContent(product,key).html}))].filter(section=>section.html.trim());
}
export function voucherProductSections(product:{content?:Content},label:(key:'bookingRestriction'|'importantNotifications')=>string){
 return (['bookingRestriction','importantNotifications'] as const).flatMap(key=>{
  const {html,text}=sectionContent(product,key),hasImages=richImages(html).length>0;return text||hasImages?[{label:label(key),value:text,richHtml:html,hasImages}]:[];
 });
}
