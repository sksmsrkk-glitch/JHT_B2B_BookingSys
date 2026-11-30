import type {Product} from './catalog';
import {normalizeSourceLocale,legacyProductLocales} from './product-language';
import {normalizeProductType} from './product-discovery';
import {catalogSearchText,type CatalogSearchMessage} from './catalog-search-messages';
export function newProductDraft(language:unknown,type:unknown):Product{
 const sourceLocale=normalizeSourceLocale(language),productType=normalizeProductType(type);if(!productType)throw Error('PRODUCT_TYPE_REQUIRED');
 // No interface-language fallback may masquerade as original product content.
 const category=(legacyProductLocales as readonly string[]).includes(sourceLocale)?catalogSearchText(sourceLocale as typeof legacyProductLocales[number],productType as CatalogSearchMessage):'';
 return {id:'',sourceLocale,productType,title:'',subtitle:'',region:'',category,unit:'PERSON',price:null,currency:'KRW',status:'DRAFT',maxPeople:20,maxLuggage:0,duration:'',description:'',includes:[],excludes:[],policy:'',revision:0,tone:'navy',tag:'',sortOrder:0,demo:false,media:[]};
}
