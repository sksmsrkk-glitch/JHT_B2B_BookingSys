import {AppError} from './booking-logic';
import {isProductType,productGroups,productTypes} from './product-discovery';
import {currencies,dateValue,minor} from './commerce';
import {localDate} from './product-rules';

const fields=['q','status','country','city','region','poi','category','group','type','tagId','supplierId','creatorId','operatorId','sourceOperator','currency','priceBasis','minPrice','maxPrice','from','to','stock','threshold','nextMonth','salesFrom','salesTo','minSales','sort','cursor','limit'] as const;
function integer(v:string,min:number,max:number){if(!/^\d+$/.test(v)||!Number.isSafeInteger(Number(v))||Number(v)<min||Number(v)>max)throw new AppError('Check the search number.');return Number(v)}
export function adminCatalogQuery(params:URLSearchParams){
 for(const key of params.keys())if(!(fields as readonly string[]).includes(key)||params.getAll(key).length!==1)throw new AppError('Check the catalog search field: '+key);
 const q=Object.fromEntries(fields.map(k=>[k,(params.get(k)??'').trim().normalize('NFC')])) as Record<typeof fields[number],string>;
 if(Object.values(q).some(v=>v.length>1500||/[\u0000-\u001f\u007f]/.test(v)))throw new AppError('Check the search text.');
 for(const k of ['q','country','city','region','poi','category','tagId','supplierId','creatorId','operatorId','sourceOperator'] as const)if(q[k].length>200)throw new AppError('Search text is too long.');
 q.status||='ALL';q.priceBasis||='BASE';q.stock||='ALL';q.sort||='ID';q.nextMonth||='0';
  if(!['ALL','DRAFT','PUBLISHED','ARCHIVED','DELETED'].includes(q.status)||!['BASE','DATE'].includes(q.priceBasis)||!['ALL','LOW','NONE','AVAILABLE'].includes(q.stock)||!['ID','SALES'].includes(q.sort)||!['0','1'].includes(q.nextMonth)||q.group&&!(productGroups as readonly string[]).includes(q.group)||q.type&&!isProductType(q.type)||q.currency&&!Object.hasOwn(currencies,q.currency))throw new AppError('Check the catalog search selection.');
 if(q.type&&q.group&&productTypes[q.type as keyof typeof productTypes]!==q.group)throw new AppError('The product type does not belong to this group.');
 const threshold=q.threshold?integer(q.threshold,0,100000):0,limit=q.limit?integer(q.limit,1,50):25;
 const amount=(value:string)=>{if(!value)return null;if(!q.currency||!/^\d+(?:\.\d+)?$/.test(value))throw new AppError('Select a currency and a valid price.');return minor(Number(value),q.currency)};
 const minPrice=amount(q.minPrice),maxPrice=amount(q.maxPrice);if(minPrice!==null&&maxPrice!==null&&minPrice>maxPrice)throw new AppError('Check the price range.');
 const dateRange=(from:string,to:string,max:number)=>{if(!from||!to)throw new AppError('Both date boundaries are required.');const a=dateValue(from),b=dateValue(to);if(b<a||Date.parse(b)-Date.parse(a)>max*86400000)throw new AppError('Check the search date range.');};
 if(q.from||q.to||q.priceBasis==='DATE'||q.stock!=='ALL')dateRange(q.from,q.to,30);
 if(q.salesFrom||q.salesTo||q.minSales||q.sort==='SALES')dateRange(q.salesFrom,q.salesTo,365);
 const minSales=q.minSales?integer(q.minSales,0,100000000):null;
 return {...q,threshold,limit,minPrice,maxPrice,minSales,metrics:q.priceBasis==='DATE'||q.stock!=='ALL'||q.nextMonth==='1',sales:!!q.salesFrom};
}
export type AdminCatalogQuery=ReturnType<typeof adminCatalogQuery>;
export function nextProductMonth(now:number,timezone:string){const date=localDate(now,timezone),[y,m]=date.split('-').map(Number);return {from:new Date(Date.UTC(y,m,1)).toISOString().slice(0,10),to:new Date(Date.UTC(y,m+1,0)).toISOString().slice(0,10)}}
export function escapeCatalogLike(value:string){return '%'+value.replace(/[\\%_]/g,'\\$&')+'%'}
