import type {Product} from './catalog';

// Only text consumed by productCard: labels, public classification/search,
// the cover image and the starting passenger fare. Detail translation stays full.
export const cardTranslationFieldSql="substr(key,1,12)<>'content.rich' AND (key IN('title','subtitle','region','category','duration','tag','content.country','content.city') OR key LIKE 'poi.%.name' OR key LIKE 'classification.group.%' OR key LIKE 'classification.tag.%' OR key LIKE 'media.%.alt' OR key LIKE 'option.%.fare.%.name')";
export function isCardTranslationField(key:string){return ['title','subtitle','region','category','duration','tag','content.country','content.city'].includes(key)||/^(?:poi\.[\s\S]*\.name|classification\.(?:group|tag)\.[\s\S]*|media\.[\s\S]*\.alt|option\.[\s\S]*\.fare\.[\s\S]*\.name)$/.test(key);}
export function cardTranslationProduct(p:Product):Product{
 const {source,bookingRequirements,bookingRules,...product}=p;
 return {...product,description:'',policy:'',meetingPoint:'',includes:[],excludes:[],videoUrl:'',media:p.media?.filter(m=>m.kind==='image').slice(0,1),
  ...(p.content?{content:{...p.content,instructions:'',bookingInfo:'',richHtml:'',richSections:undefined,itinerary:[]}}:{})};
}
