import {digest} from './booking-logic';
import type {Product} from './catalog';
import {productTranslationSource} from './translation-fields';
import {richTextFields} from './rich-text';

// One catalog request may contain the same supplier instructions in many tours.
// Reuse only their exact parsed fields; each product's complete source is hashed
// again. Unique/large bodies use the ordinary reader after either bound is met.
export function productCardSourceHasher(){
 const cache=new Map<string,Record<string,string>>();let remaining=1024*1024;
 const read=(html:string)=>{if(html==='')return {};const hit=cache.get(html);if(hit)return hit;const fields=richTextFields(html);if(cache.size<64){let bytes=2*html.length+64;for(const [key,value]of Object.entries(fields))bytes+=2*(key.length+value.length)+64;if(bytes<=remaining){cache.set(html,fields);remaining-=bytes;}}return fields;};
 return (product:Product)=>digest(productTranslationSource(product,read));
}
