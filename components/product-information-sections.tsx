'use client';
import {sectionContent,productRichSectionKeys} from '@/lib/product-sections';
import type {ProductContent} from '@/lib/product-content';
import {productSectionText} from '@/lib/product-section-messages';
import {useI18n} from './i18n';
export default function ProductInformationSections({product,includeVoucher=false}:{product:{content?:Pick<ProductContent,'richSections'|'instructions'|'bookingInfo'>;includes?:string[];excludes?:string[]};includeVoucher?:boolean}){
 const {locale}=useI18n();return <>{productRichSectionKeys.filter(key=>includeVoucher||key!=='bookingRestriction'&&key!=='importantNotifications').map(key=>{const {html}=sectionContent(product,key);return html?<section key={key} data-product-section={key}><h4>{productSectionText(locale,key)}</h4><div className="product-rich-text" dangerouslySetInnerHTML={{__html:html}}/></section>:null})}</>;
}
