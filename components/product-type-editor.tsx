'use client';
import {useI18n} from './i18n';
import {catalogSearchText} from '@/lib/catalog-search-messages';
import {productGroups,productTypes,type ProductType} from '@/lib/product-discovery';
export default function ProductTypeEditor({value,onChange}:{value?:ProductType|null;onChange:(value:ProductType|null)=>void}){
 const {locale}=useI18n(),text=(key:Parameters<typeof catalogSearchText>[1])=>catalogSearchText(locale,key);
 return <label className="cm-field product-type-field"><span>{text('typeEditor')}</span><select aria-label={text('typeEditor')} value={value??''} onChange={e=>onChange((e.target.value||null) as ProductType|null)}><option value="">{text('unclassified')}</option>{productGroups.map(group=><optgroup key={group} label={text(group)}>{(Object.keys(productTypes) as ProductType[]).filter(type=>productTypes[type]===group).map(type=><option value={type} key={type}>{text(type)}</option>)}</optgroup>)}</select><small>{text('typeHint')}</small></label>;
}
