import {AppError} from './booking-logic';
import {sanitizeProductHtml,richImages} from './rich-text';
import {poiReference,type PoiReference,type PoiLocale,type PoiTranslation} from './poi-library-types';
import {normalizeRichSections,type ProductRichSections} from './product-sections';
export type ProductContent={country:string;city:string;instructions:string;bookingInfo:string;richHtml:string;richSections?:ProductRichSections;pois:{id:string;name:string;address:string;latitude:number|null;longitude:number|null;library?:PoiReference;localized?:Partial<Record<PoiLocale,PoiTranslation>>}[];itinerary:{id:string;title:string;description:string;time:string}[]};
const text=(v:unknown,max:number)=>{if(v===undefined||v===null)return '';if(typeof v!=='string'||v.length>max)throw new AppError('상품 상세 콘텐츠 길이·형식을 확인해 주세요.');return v.trim()};
export function normalizeProductContent(value:unknown):ProductContent{
 const v=(value??{}) as any;if(typeof v!=='object'||Array.isArray(v))throw new AppError('상품 상세 콘텐츠 형식을 확인해 주세요.');
 if(v.pois!==undefined&&!Array.isArray(v.pois)||v.itinerary!==undefined&&!Array.isArray(v.itinerary)||(v.pois?.length??0)>14||(v.itinerary?.length??0)>50)throw new AppError('방문지는 최대 14개, 일정은 최대 50개입니다.');
 const ids=new Set<string>(),id=(v:any,prefix:string,i:number)=>{const s=v===undefined?prefix+'-'+(i+1):text(v,80);if(!/^[a-zA-Z0-9_-]{1,80}$/.test(s)||ids.has(prefix+':'+s))throw new AppError('방문지·일정 ID가 중복되거나 올바르지 않습니다.');ids.add(prefix+':'+s);return s;};
 const pois=(v.pois??[]).map((p:any,i:number)=>{if(!p||typeof p!=='object'||Array.isArray(p))throw new AppError('방문지 형식을 확인해 주세요.');const latitude=p.latitude??null,longitude=p.longitude??null;if((latitude===null)!==(longitude===null)||latitude!==null&&(!Number.isFinite(latitude)||latitude< -90||latitude>90||!Number.isFinite(longitude)||longitude< -180||longitude>180))throw new AppError('방문지 위도·경도 범위를 확인해 주세요.');const name=text(p.name,200);if(!name)throw new AppError('방문지 이름이 필요합니다.');return {id:id(p.id,'poi',i),name,address:text(p.address,500),latitude,longitude,...(p.library?{library:poiReference(p.library)}:{})}});
 const itinerary=(v.itinerary??[]).map((p:any,i:number)=>{if(!p||typeof p!=='object'||Array.isArray(p))throw new AppError('일정 형식을 확인해 주세요.');const title=text(p.title,200),time=text(p.time,5);if(!title||time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw new AppError('일정 제목·시각을 확인해 주세요.');return {id:id(p.id,'stop',i),title,time,description:text(p.description,2000)}});
 const richHtml=sanitizeProductHtml(text(v.richHtml,100000));if(richImages(richHtml).length>100)throw new AppError('본문 이미지는 최대 100개입니다.');
 const richSections=normalizeRichSections(v.richSections);
 const result={country:text(v.country,100),city:text(v.city,100),instructions:text(v.instructions,5000),bookingInfo:text(v.bookingInfo,5000),richHtml,pois,itinerary,...(richSections?{richSections}:{})};if(JSON.stringify(result).length>(richSections?500000:130000))throw new AppError(richSections?'PRODUCT_SECTIONS_TOTAL':'상품 상세 콘텐츠는 총 130,000자 이내로 입력해 주세요.');return result;
}
