import type {Product} from './catalog';
export const commerceOperationsSchema='JHT_COMMERCE_OPERATIONS_V1' as const;
export const commerceOperationSections=['pricing','inventory','promotions','audit','fx','variants'] as const;
export type CommerceOperationSection=typeof commerceOperationSections[number];
export type OperationProductChoice=Pick<Product,'id'|'title'|'region'|'category'|'price'|'unit'|'sortOrder'|'revision'> & {currency:string;status:'DRAFT'|'PUBLISHED'|'ARCHIVED';hasDailyPrice:boolean;sellingEnabled:boolean};
export type CommerceOperationSelection={section:CommerceOperationSection;productId:string;from:string;to:string};
export type CommerceOperationsRead={schema:typeof commerceOperationsSchema;viewerSubject:string;selection:CommerceOperationSelection;selectionKey:string;products:OperationProductChoice[];revision:number;currencies:Record<string,number>;fxCurrencies:Record<string,number>;calendar:any[];promotions:any[];rates:any[];audit:any[]};
const calendarSection=(s:string)=>s==='pricing'||s==='inventory';
export function commerceOperationQuery(section:string,productId='',range?:{from:string;to:string}){
 const q=new URLSearchParams({view:'operations-v1',section});if(calendarSection(section)){if(productId)q.set('productId',productId);if(range){q.set('from',range.from);q.set('to',range.to);}}return q;
}
export function commerceOperationSelection(params:URLSearchParams):CommerceOperationSelection{
 const fields=['view','section','productId','from','to'];for(const key of params.keys())if(!fields.includes(key)||params.getAll(key).length!==1)throw Error('COMMERCE_READ_INPUT');
 const section=params.get('section')??'',productId=params.get('productId')??'',from=params.get('from')??'',to=params.get('to')??'';
 if(params.get('view')!=='operations-v1'||!(commerceOperationSections as readonly string[]).includes(section)||productId.length>80||productId.trim()!==productId||/[\u0000-\u001f\u007f]/.test(productId))throw Error('COMMERCE_READ_INPUT');
 const date=(v:string)=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
 if(calendarSection(section)){if(!date(from)||!date(to)||to<from||Date.parse(to)-Date.parse(from)>365*86400000)throw Error('COMMERCE_READ_INPUT');}
 else if(productId||from||to)throw Error('COMMERCE_READ_INPUT');
 return {section:section as CommerceOperationSection,productId,from,to};
}
export const commerceOperationKey=(s:CommerceOperationSelection)=>JSON.stringify([s.section,s.productId,s.from,s.to]);
const choiceKeys=['id','title','region','category','currency','price','unit','status','sortOrder','revision','sellingEnabled','hasDailyPrice'];
export function isCommerceOperationsRead(value:any,subject:string,selection:CommerceOperationSelection):value is CommerceOperationsRead{
 if(!value||value.schema!==commerceOperationsSchema||value.viewerSubject!==subject||value.selectionKey!==commerceOperationKey(selection)||!value.selection||commerceOperationKey(value.selection)!==commerceOperationKey(selection)||!Number.isSafeInteger(value.revision)||value.revision<0||!Array.isArray(value.products))return false;
 const ids=new Set<string>();for(const p of value.products){if(!p||Object.keys(p).some(k=>!choiceKeys.includes(k))||typeof p.id!=='string'||!p.id||ids.has(p.id)||!['title','region','category','currency'].every(k=>typeof p[k]==='string')||!['PERSON','VEHICLE','GROUP'].includes(p.unit)||!['DRAFT','PUBLISHED','ARCHIVED'].includes(p.status)||!(p.price===null||typeof p.price==='number'&&Number.isFinite(p.price))||!Number.isSafeInteger(p.revision)||typeof p.sellingEnabled!=='boolean'||typeof p.hasDailyPrice!=='boolean')return false;ids.add(p.id);}
 if(!['calendar','promotions','rates','audit'].every(k=>Array.isArray(value[k]))||!value.currencies||!value.fxCurrencies||selection.productId&&!ids.has(selection.productId))return false;
 const days=selection.productId?(Date.parse(selection.to)-Date.parse(selection.from))/86400000+1:0;if(value.calendar.length!==days)return false;
 return value.calendar.every((d:any,i:number)=>d.date===new Date(Date.parse(selection.from)+i*86400000).toISOString().slice(0,10)&&(!d.product_id||d.product_id===selection.productId));
}
