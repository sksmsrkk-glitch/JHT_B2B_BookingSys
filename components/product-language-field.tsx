'use client';
import {useI18n} from './i18n';
import {productSourceLocales,sourceLocaleOf,type ProductSourceLocale} from '@/lib/product-language';
import {productLanguageText,productLanguageName} from '@/lib/product-language-messages';
import '@/app/product-language.css';
export default function ProductLanguageField({value,original,isNew,reviewed,onChange,onReview}:{value?:ProductSourceLocale;original?:ProductSourceLocale;isNew:boolean;reviewed:boolean;onChange:(v:ProductSourceLocale)=>void;onReview:(v:boolean)=>void}){
 const {locale}=useI18n(),T=(key:Parameters<typeof productLanguageText>[1])=>productLanguageText(locale,key),changed=!isNew&&sourceLocaleOf({sourceLocale:value})!==sourceLocaleOf({sourceLocale:original});
 return <div className="product-language-field"><label>{T('source')}<select value={value??'ko'} onChange={e=>{onChange(e.target.value as ProductSourceLocale);onReview(false)}}>{productSourceLocales.map(id=><option key={id} value={id}>{productLanguageName(id,locale)}</option>)}</select></label><p>{T('sourceHint')}</p>{changed&&<label className="product-language-review"><input type="checkbox" checked={reviewed} onChange={e=>onReview(e.target.checked)}/><span>{T('sourceReview')}</span></label>}</div>;
}
