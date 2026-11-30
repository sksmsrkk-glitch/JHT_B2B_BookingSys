import {AppError} from './booking-logic';
export const poiLocales=['ko','en','zh-CN','ja','id','es'] as const;
export type PoiLocale=typeof poiLocales[number];
export type PoiTranslation={name:string;address:string};
export type PoiReference={id:string;revision:number};
export type PoiGalleryReference=PoiReference&{assetId:string};
export type PoiAsset={id:string;objectKey:string;kind:'image'|'video';mime:string;name:string;alt:string};
export type PoiDocument={name:string;address:string;country:string;city:string;region:string;aliases:string[];latitude:number|null;longitude:number|null;status:'ACTIVE'|'ARCHIVED';translations:Partial<Record<PoiLocale,PoiTranslation>>;gallery:PoiAsset[]};
export type PoiView=Omit<PoiDocument,'gallery'>&{id:string;revision:number;gallery:(Omit<PoiAsset,'objectKey'|'mime'>&{url:string})[]};
export const poiText=(v:unknown,max:number,required=false)=>{if(typeof v!=='string'||v.length>max||/[\u0000-\u001f\u007f]/.test(v)||required&&!v.trim())throw new AppError('POI_INVALID');return v.trim().normalize('NFC')};
export function poiId(v:unknown){const id=poiText(v,80,true);if(!/^[a-zA-Z0-9_-]+$/.test(id))throw new AppError('POI_INVALID');return id;}
export function poiRevision(v:unknown){if(!Number.isSafeInteger(v)||Number(v)<0)throw new AppError('POI_INVALID');return Number(v);}
export function poiReference(v:any):PoiReference{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!['id','revision'].includes(k)))throw new AppError('POI_INVALID');const revision=poiRevision(v.revision);if(!revision)throw new AppError('POI_INVALID');return {id:poiId(v.id),revision};}
export function normalizePoiDocument(v:any):Omit<PoiDocument,'gallery'>{
 if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!['name','address','country','city','region','aliases','latitude','longitude','status','translations'].includes(k)))throw new AppError('POI_INVALID');
 if(!['ACTIVE','ARCHIVED'].includes(v.status)||!Array.isArray(v.aliases)||v.aliases.length>20)throw new AppError('POI_INVALID');
 const aliases=[...new Set<string>(v.aliases.map((a:unknown)=>poiText(a,200,true)))];
 const latitude=v.latitude??null,longitude=v.longitude??null;
 if((latitude===null)!==(longitude===null)||latitude!==null&&(!Number.isFinite(latitude)||latitude< -90||latitude>90||!Number.isFinite(longitude)||longitude< -180||longitude>180))throw new AppError('POI_INVALID');
 const translations:PoiDocument['translations']={};if(!v.translations||typeof v.translations!=='object'||Array.isArray(v.translations))throw new AppError('POI_INVALID');
 for(const [lang,value]of Object.entries(v.translations) as [PoiLocale,any][]){if(!(poiLocales as readonly string[]).includes(lang)||!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['name','address'].includes(k)))throw new AppError('POI_INVALID');translations[lang]={name:poiText(value.name,200,true),address:poiText(value.address,500)};}
 return {name:poiText(v.name,200,true),address:poiText(v.address,500),country:poiText(v.country,100,true),city:poiText(v.city,100,true),region:poiText(v.region,100),aliases,latitude,longitude,status:v.status,translations};
}
export function poiView(id:string,revision:number,doc:PoiDocument):PoiView{return {...doc,id,revision,gallery:doc.gallery.map(({objectKey,mime,...a})=>({...a,url:'/api/admin/poi-library-media?'+new URLSearchParams({id,revision:String(revision),assetId:a.id})}))};}
