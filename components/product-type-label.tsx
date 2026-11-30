'use client';
import {useI18n} from './i18n';
import {catalogSearchText} from '@/lib/catalog-search-messages';
import {isProductType,productTypes} from '@/lib/product-discovery';
export default function ProductTypeLabel({value}:{value:unknown}){const {locale}=useI18n();return isProductType(value)?<span className="discovery-type">{catalogSearchText(locale,productTypes[value])} · {catalogSearchText(locale,value)}</span>:null;}
