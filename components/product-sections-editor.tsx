'use client';
import type {ProductContent} from '@/lib/product-content';
import {productRichSectionKeys,productSectionLimit,sectionContent} from '@/lib/product-sections';
import {productSectionText} from '@/lib/product-section-messages';
import type {Media} from '@/lib/catalog';
import {useI18n} from './i18n';
import RichContentEditor from './rich-content-editor';
export default function ProductSectionsEditor({content,includes=[],excludes=[],media,onChange,disabled=false}:{content:ProductContent;includes?:string[];excludes?:string[];media:Media[];onChange:(content:ProductContent)=>void;disabled?:boolean}){
 const {locale}=useI18n(),product={content,includes,excludes};
 return <div className="product-information-sections"><p className="cm-hint">{productSectionText(locale,'voucherHelp')}</p><p className="cm-hint">{productSectionText(locale,'documentHelp')}</p>{productRichSectionKeys.map(key=><RichContentEditor key={key} disabled={disabled} label={productSectionText(locale,key)} value={sectionContent(product,key).html} media={media} maxLength={productSectionLimit} onChange={html=>{if(!disabled)onChange({...content,richSections:{...content.richSections,[key]:html}})}}/>)}</div>;
}
