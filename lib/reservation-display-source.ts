import {env} from 'cloudflare:workers';
import {catalog as demoCatalog} from './catalog';
import {enrichOrganization} from './catalog-organization-source';
import {AppError,digest} from './booking-logic';
import {productTranslationSource,productTextFields,overlayProductText,translationLocales} from './translation-fields';
import {sourceLocaleOf,legacyProductLocales} from './product-language';
import {translateText,type Locale} from './i18n-data';
import {projectReservationDisplay,type ReservationDisplay} from './reservation-display';
const database=()=>{if(!env.DB)throw new AppError('데이터베이스 연결이 필요합니다.',503);return env.DB;};
const revision=async()=>Number((await database().prepare("SELECT revision FROM commerce_state WHERE id='global'").first<any>())?.revision??0);
export function reservationReadSnapshots(data:any):any[]{return [data.booking?.snapshot,...(data.bookings??[]).map((b:any)=>b.snapshot),...(data.items??[]).map((i:any)=>i.booking?.snapshot),...(data.cart?.lines??[]).map((l:any)=>l.snapshot),...(data.quote?.items??[]).map((i:any)=>i.snapshot)].filter(Boolean);}
// One bounded set of queries, including inactive/archived products. Only
// matching frozen strings are returned, never the current private catalogue.
async function displaySources(ids:string[],locale:string){
 if(!ids.length)return [];
 const keys=JSON.stringify(ids),results=await database().batch<any>([
  database().prepare('SELECT id,document,revision FROM products WHERE id IN(SELECT value FROM json_each(?))').bind(keys),
  database().prepare('SELECT product_id,document FROM selling_models WHERE product_id IN(SELECT value FROM json_each(?))').bind(keys),
  database().prepare("SELECT * FROM(SELECT id,product_id,kind,name,alt,sort,ROW_NUMBER() OVER(PARTITION BY product_id ORDER BY sort,created_at) AS rn FROM product_media WHERE product_id IN(SELECT value FROM json_each(?)) AND deleted=0 AND placement='GALLERY') WHERE rn<=20 ORDER BY product_id,rn").bind(keys),
  database().prepare("SELECT product_id,source_hash,fields FROM product_translations WHERE product_id IN(SELECT value FROM json_each(?)) AND locale=? AND status='REVIEWED'").bind(keys,locale)
 ]);
 const stored=new Map(results[0].results.map(r=>[r.id,r])),models=new Map(results[1].results.map(r=>[r.product_id,r])),translations=new Map(results[3].results.map(r=>[r.product_id,r]));
 const products=await enrichOrganization(ids.flatMap(id=>{const row=stored.get(id),demo=demoCatalog.find(p=>p.id===id),base=row?{...JSON.parse(row.document),revision:row.revision}:demo?{...demo,currency:'KRW',status:'PUBLISHED',demo:true}:null;if(!base)return [];const model=models.get(id);return [{...base,...(model?{sellingModel:JSON.parse(model.document)}:{}),media:results[2].results.filter(m=>m.product_id===id).map(m=>({id:m.id,url:'/api/media/'+m.id,kind:m.kind,name:m.name,alt:m.alt,sort:m.sort}))}];}),true);
 return await Promise.all(products.map(async source=>{
  if(sourceLocaleOf(source)===locale)return {source,translated:source,status:'ORIGINAL' as const};
  const hash=await digest(productTranslationSource(source)),row=translations.get(source.id),demo=demoCatalog.find(p=>p.id===source.id),builtin=(legacyProductLocales as readonly string[]).includes(locale)&&sourceLocaleOf(source)==='ko'&&!!demo&&await digest(productTranslationSource(demo))===hash;
  if(row?.source_hash===hash)return {source,translated:overlayProductText(source,JSON.parse(row.fields)),status:'REVIEWED' as const};
  if(!row&&builtin)return {source,translated:overlayProductText(source,Object.fromEntries(Object.entries(productTextFields(source)).map(([k,v])=>[k,translateText(v,locale as Locale)]))),status:'REVIEWED' as const};
  return {source,translated:null,status:(row?'STALE':'MISSING') as ReservationDisplay['status']};
 }));
}
export async function localizeReservationRead(data:any,locale:string,assertCurrentAccess:()=>Promise<void>){
 if(!(translationLocales as readonly string[]).includes(locale))throw new AppError('번역 언어를 확인해 주세요.');
 const snapshots=reservationReadSnapshots(data),ids=[...new Set<string>(snapshots.map(s=>s.product?.id).filter(Boolean))];
 if(snapshots.length>100||ids.length>50)throw new AppError('예약 표시 조회 한도를 초과했습니다.',413);
 const before=await revision(),sources=new Map((await displaySources(ids,locale)).map(p=>[p.source.id,p])),stable=before===await revision();
 const decorate=(snapshot:any)=>{if(!snapshot)return snapshot;const found=stable?sources.get(snapshot.product?.id):null,display=projectReservationDisplay(snapshot,found?.source,found?.translated,locale,found?.status??'UNAVAILABLE');return {...snapshot,displayText:display};};
 const result={...data,...(data.booking?{booking:{...data.booking,snapshot:decorate(data.booking.snapshot)}}:{}),...(data.bookings?{bookings:data.bookings.map((b:any)=>({...b,snapshot:decorate(b.snapshot)}))}:{}),...(data.items?{items:data.items.map((i:any)=>i.booking?{...i,booking:{...i.booking,snapshot:decorate(i.booking.snapshot)}}:i)}:{}),...(data.cart?{cart:{...data.cart,lines:data.cart.lines.map((l:any)=>({...l,snapshot:decorate(l.snapshot)}))}}:{}),...(data.quote?.items?{quote:{...data.quote,items:data.quote.items.map((i:any)=>({...i,snapshot:decorate(i.snapshot)}))}}:{})};
 // All asynchronous catalogue/translation work precedes the final tenant and
 // staff-revocation fence supplied by the already-authorized reader.
 await assertCurrentAccess();return result;
}
