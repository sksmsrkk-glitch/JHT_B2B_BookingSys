import type {Product} from './catalog';
import type {PoiLocale} from './poi-library-types';
// These texts were reviewed with the pinned POI version, not fetched from a live library.
export function localizePoiSnapshot(product:Product,locale:string):Product{
 if(!product.content?.pois.some(p=>p.library&&p.localized?.[locale as PoiLocale]))return product;
 return {...product,content:{...product.content,pois:product.content.pois.map(p=>{const t=p.library&&p.localized?.[locale as PoiLocale];return t?{...p,name:t.name,address:t.address}:p})}};
}
