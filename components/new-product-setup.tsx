'use client';
import {useState} from 'react';
import {useI18n} from './i18n';
import {Modal} from './shared';
import {productSourceLocales,type ProductSourceLocale} from '@/lib/product-language';
import {newProductDraft} from '@/lib/new-product';
import {productGroups,productTypes,type ProductGroup,type ProductType} from '@/lib/product-discovery';
import {catalogSearchText,type CatalogSearchMessage} from '@/lib/catalog-search-messages';
import {productLanguageText,productLanguageName} from '@/lib/product-language-messages';
import type {Product} from '@/lib/catalog';
import '@/app/product-language.css';
export default function NewProductSetup({onContinue,onClose}:{onContinue:(p:Product)=>void;onClose:()=>void}){
 const {locale}=useI18n(),T=(key:Parameters<typeof productLanguageText>[1])=>productLanguageText(locale,key),C=(key:CatalogSearchMessage)=>catalogSearchText(locale,key);
 const [language,setLanguage]=useState<ProductSourceLocale|''>(''),[group,setGroup]=useState<ProductGroup|''>(''),[type,setType]=useState<ProductType|''>(''),[error,setError]=useState(false);
 const next=()=>{if(!type||!group||!(productSourceLocales as readonly string[]).includes(language)||productTypes[type]!==group){setError(true);return}onContinue(newProductDraft(language,type))};
 return <Modal label={T('setup')} onClose={onClose}><section className="new-product-setup"><h2>{T('setup')}</h2><p>{T('intro')}</p><label>{T('source')}<select value={language} onChange={e=>{setLanguage(e.target.value as ProductSourceLocale);setError(false)}}><option value="">{T('choose')}</option>{productSourceLocales.map(id=><option key={id} value={id}>{productLanguageName(id,locale)}</option>)}</select></label><p>{T('sourceHint')}</p><label>{T('group')}<select value={group} onChange={e=>{setGroup(e.target.value as ProductGroup);setType('');setError(false)}}><option value="">{T('choose')}</option>{productGroups.map(id=><option key={id} value={id}>{C(id)}</option>)}</select></label><label>{T('type')}<select value={type} disabled={!group} onChange={e=>{setType(e.target.value as ProductType);setError(false)}}><option value="">{T('choose')}</option>{(Object.keys(productTypes) as ProductType[]).filter(id=>productTypes[id]===group).map(id=><option key={id} value={id}>{C(id as CatalogSearchMessage)}</option>)}</select></label><p>{T('draftHint')}</p>{error&&<p role="alert" className="alert error">{T('required')}</p>}<div className="product-setup-actions"><button type="button" className="button secondary" onClick={onClose}>{T('close')}</button><button type="button" className="button" disabled={!language||!group||!type} onClick={next}>{T('next')}</button></div></section></Modal>;
}
