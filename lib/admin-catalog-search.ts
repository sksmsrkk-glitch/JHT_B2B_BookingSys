import {env} from 'cloudflare:workers';
import {AppError,digest} from './booking-logic';
import {catalog,type Product} from './catalog';
import {currencies,findProduct,revision,minor,major} from './commerce';
import {adminCatalogQuery,escapeCatalogLike,nextProductMonth,type AdminCatalogQuery} from './admin-catalog-query';
import {productTypes} from './product-discovery';
import {authorizationFor,permits,type StaffAccess} from './staff-access';
import type {PortalUser} from './partners';
import type {AuthorizationGuard} from './authorization-transaction';
import {assertOperatorAccess,productOperatorChoices} from './product-operators';
import {sellingCalendar,optionEntries} from './selling';
import {bookingWindow} from './product-rules';
import {taxonomySource} from './catalog-organization-source';

const db=()=>{if(!env.DB)throw new AppError('Database connection required.',503);return env.DB};
const jsonIds=(ids:string[])=>JSON.stringify(ids);
function permissions(q:AdminCatalogQuery,access:StaffAccess){
 const needed=['catalog.read' as const];const extra:('suppliers.read'|'pricing.read'|'inventory.read'|'statistics.read')[]=[];
 if(q.supplierId)extra.push('suppliers.read');
 if(q.currency||q.minPrice!==null||q.maxPrice!==null||q.priceBasis==='DATE')extra.push('pricing.read');
 if(q.stock!=='ALL'||q.nextMonth==='1')extra.push('inventory.read');
 if(q.sales)extra.push('statistics.read');
 for(const p of extra)if(!permits(access,p))throw new AppError('Search permission required: '+p,403);
 return [...needed,...extra];
}
// Only compact fields leave SQL. Rich text, images, prices/costs in packages and
// supplier contacts are never loaded to build the default product list.
const base=`WITH p AS (SELECT id,document,revision,updated_at FROM products UNION ALL SELECT json_extract(value,'$.id'),value,0,0 FROM json_each(?) d WHERE NOT EXISTS(SELECT 1 FROM products s WHERE s.id=json_extract(d.value,'$.id'))), cards AS (
 SELECT p.id,p.revision,p.updated_at,json_extract(p.document,'$.title') title,COALESCE(json_extract(p.document,'$.status'),'PUBLISHED') status,COALESCE(json_extract(p.document,'$.currency'),'KRW') currency,json_extract(p.document,'$.price') price,json_extract(p.document,'$.unit') unit,COALESCE(json_extract(p.document,'$.content.country'),'') country,COALESCE(json_extract(p.document,'$.content.city'),'') city,json_extract(p.document,'$.region') region,json_extract(p.document,'$.category') category,json_extract(p.document,'$.productType') product_type,r.creator_user_id,r.creator_name,r.source_operator,r.created_at,o.user_id operator_id,o.name operator_name,p.document
 FROM p LEFT JOIN product_registrations r ON r.product_id=p.id LEFT JOIN product_operators o ON o.product_id=p.id)
`;
function where(q:AdminCatalogQuery){const clauses:string[]=[],args:any[]=[];const add=(sql:string,...values:any[])=>{clauses.push(sql);args.push(...values)};
 if(q.q)add("(title LIKE ? ESCAPE '\\' OR id LIKE ? ESCAPE '\\' OR region LIKE ? ESCAPE '\\' OR city LIKE ? ESCAPE '\\' OR country LIKE ? ESCAPE '\\' OR category LIKE ? ESCAPE '\\' OR EXISTS(SELECT 1 FROM json_each(cards.document,'$.content.pois') poi WHERE json_extract(poi.value,'$.name') LIKE ? ESCAPE '\\' OR json_extract(poi.value,'$.address') LIKE ? ESCAPE '\\'))",...Array(8).fill(escapeCatalogLike(q.q)));
  if(q.status!=='ALL')add('status=?',q.status);else add("status<>'DELETED'");
 for(const key of ['country','city','region','category'] as const)if(q[key])add(key+'=?',q[key]);
 if(q.poi)add("EXISTS(SELECT 1 FROM json_each(cards.document,'$.content.pois') poi WHERE json_extract(poi.value,'$.name') LIKE ? ESCAPE '\\' OR json_extract(poi.value,'$.address') LIKE ? ESCAPE '\\')",escapeCatalogLike(q.poi),escapeCatalogLike(q.poi));
 if(q.type)add('product_type=?',q.type);else if(q.group)add('product_type IN(SELECT value FROM json_each(?))',jsonIds(Object.keys(productTypes).filter(t=>productTypes[t as keyof typeof productTypes]===q.group)));
 if(q.tagId)add('EXISTS(SELECT 1 FROM catalog_tag_links l WHERE l.product_id=cards.id AND l.tag_id=?)',q.tagId);
 if(q.supplierId)add('EXISTS(SELECT 1 FROM supplier_resource_links l JOIN supplier_resources r ON r.id=l.resource_id WHERE l.product_id=cards.id AND r.supplier_id=?)',q.supplierId);
 for(const [key,column]of [['creatorId','creator_user_id'],['operatorId','operator_id'],['sourceOperator','source_operator']] as const)if(q[key])q[key]==='~NONE'?add("COALESCE("+column+",'')=''"):add(column+'=?',q[key]);
 if(q.currency)add('currency=?',q.currency);
 if(q.priceBasis==='BASE'){if(q.minPrice!==null)add('price>=?',major(q.minPrice,q.currency));if(q.maxPrice!==null)add('price<=?',major(q.maxPrice,q.currency));}
 return {sql:clauses.length?clauses.join(' AND '):'1=1',args};
}
async function metricContext(ids:string[],from:string,to:string){const args=[jsonIds(ids),from,to];const rows=await Promise.all([
 db().prepare('SELECT product_id,document FROM selling_models WHERE product_id IN(SELECT value FROM json_each(?))').bind(args[0]).all<any>(),
 db().prepare('SELECT * FROM product_calendar WHERE product_id IN(SELECT value FROM json_each(?)) AND date>=? AND date<=?').bind(...args).all<any>(),
 db().prepare('SELECT * FROM option_calendar WHERE product_id IN(SELECT value FROM json_each(?)) AND date>=? AND date<=?').bind(...args).all<any>(),
 db().prepare('SELECT * FROM pool_calendar WHERE product_id IN(SELECT value FROM json_each(?)) AND date>=? AND date<=?').bind(...args).all<any>(),
 db().prepare("SELECT 'SEARCH_AGGREGATE' booking_id,a.product_id,a.option_id,a.pool_id,a.date,a.slot_id,a.start_minute,a.end_minute,SUM(a.quantity) quantity FROM all_stock_allocations a JOIN bookings b ON b.id=a.booking_id WHERE a.product_id IN(SELECT value FROM json_each(?)) AND a.date>=? AND a.date<=? AND b.status IN('REQUESTED','CONFIRMED') GROUP BY a.product_id,a.option_id,a.pool_id,a.date,a.slot_id,a.start_minute,a.end_minute").bind(...args).all<any>(),
 db().prepare("SELECT product_id,service_date,SUM(CAST(json_extract(snapshot,'$.quantity') AS INTEGER)) used FROM bookings WHERE product_id IN(SELECT value FROM json_each(?)) AND service_date>=? AND service_date<=? AND status IN('REQUESTED','CONFIRMED') GROUP BY product_id,service_date").bind(...args).all<any>()]);
 return {models:rows[0].results,legacy:rows[1].results,optionRows:rows[2].results,poolRows:rows[3].results,used:rows[4].results,legacyUsed:rows[5].results};
}
async function metrics(p:Product,from:string,to:string,context:Awaited<ReturnType<typeof metricContext>>,rev:number){
 const model=context.models.find(r=>r.product_id===p.id);if(model)p={...p,sellingModel:JSON.parse(model.document)};
 const daily:{date:string;available:boolean;remaining:number|null;price:number|null}[]=[];
 if(p.sellingModel?.enabled){for(const {pkg,option}of optionEntries(p.sellingModel).filter(e=>e.pkg.enabled&&e.option.enabled)){
  const result=await sellingCalendar(p.id,from,to,option.id,undefined,undefined,false,'',{product:p,revision:rev,optionRows:context.optionRows,poolRows:context.poolRows,used:context.used});
  for(const d of result.days)daily.push({date:d.date,available:d.available,remaining:d.remaining,price:option.pricingMode==='PAX'?d.adultPrice:d.unitPrice});
 }}else{for(let at=Date.parse(from);at<=Date.parse(to);at+=86400000){const date=new Date(at).toISOString().slice(0,10),r=context.legacy.find(r=>r.product_id===p.id&&r.date===date),used=Number(context.legacyUsed.find(r=>r.product_id===p.id&&r.service_date===date)?.used??0),price=r?.price===null||r?.price===undefined?p.price:major(r.price,p.currency??'KRW'),remaining=Math.max(0,(r?.capacity??0)-used);daily.push({date,remaining,price,available:!!r&&!r.blackout&&price!==null&&remaining>0&&bookingWindow(p,date).open})}}
 const available=daily.filter(d=>d.available),prices=daily.flatMap(d=>d.price===null?[]:[minor(d.price,p.currency??'KRW')]);
 return {from,to,available:available.length>0,maxAvailable:available.some(d=>d.remaining===null)?null:available.length?Math.max(...available.map(d=>d.remaining!)):0,prices,priceMin:prices.length?Math.min(...prices):null,priceMax:prices.length?Math.max(...prices):null};
}
export async function adminCatalogChoices(user:PortalUser,access:StaffAccess){
 const guard=authorizationFor(access,user.userId,['catalog.read',...(permits(access,'suppliers.read')?['suppliers.read' as const]:[])]);await assertOperatorAccess(guard);
 const [operators,registrations,suppliers,taxonomy]=await Promise.all([productOperatorChoices(user),db().prepare("SELECT DISTINCT creator_user_id,creator_name,source_operator FROM product_registrations ORDER BY creator_name,source_operator LIMIT 2001").all<any>(),permits(access,'suppliers.read')?db().prepare('SELECT id,name FROM suppliers ORDER BY name,id LIMIT 2001').all<any>():{results:[]},taxonomySource()]);
 if(registrations.results.length>2000||suppliers.results.length>2000)throw new AppError('Narrow the catalog choice scope.',413);
 await assertOperatorAccess(guard);return {viewerSubject:user.userId,operators,creators:[...new Map(registrations.results.map(r=>[r.creator_user_id,{id:r.creator_user_id,name:r.creator_name||r.creator_user_id}])).values()],sourceOperators:[...new Set(registrations.results.map(r=>r.source_operator).filter(Boolean))],suppliers:suppliers.results,taxonomy:taxonomy.document,currencies:Object.keys(currencies)};
}
export async function adminCatalogDetail(id:string,user:PortalUser,guard:AuthorizationGuard){await assertOperatorAccess(guard);const product=await findProduct(id,true),rev=await revision();await assertOperatorAccess(guard);return {viewerSubject:user.userId,product,revision:rev,currencies:Object.keys(currencies)}}
export async function adminCatalogSearch(params:URLSearchParams,user:PortalUser,access:StaffAccess){
 const q=adminCatalogQuery(params),required=permissions(q,access),guard=authorizationFor(access,user.userId,required);await assertOperatorAccess(guard);
 const startRevision=await revision(),fingerprint=await digest({...q,cursor:'',viewerSubject:user.userId,revision:startRevision,permissions:access.permissions}),filter=where(q);let cursor:{id:string;sales:number}|null=null;
 if(q.cursor){try{const c=JSON.parse(atob(q.cursor));if(c.fp!==fingerprint||typeof c.id!=='string'||c.id.length>80||!Number.isSafeInteger(c.sales)||c.sales<0)throw Error();cursor=c;}catch{throw new AppError('The search changed. Start again from the first page.',409)}}
 const sales=q.sales?"(SELECT COUNT(*) FROM bookings b WHERE b.product_id=cards.id AND b.status IN('REQUESTED','CONFIRMED') AND b.service_date>=? AND b.service_date<=?)":'0';
 const cte=base+`, measured AS(SELECT id,title,status,currency,price,unit,country,city,region,category,product_type,revision,updated_at,creator_user_id,creator_name,created_at,operator_id,operator_name,source_operator,${sales} sales FROM cards WHERE ${filter.sql}), candidates AS(SELECT * FROM measured WHERE sales>=?) `;
 const args=[JSON.stringify(catalog),...(q.sales?[q.salesFrom,q.salesTo]:[]),...filter.args,q.minSales??0];
 const boundary=cursor?(q.sort==='SALES'?'(sales<? OR (sales=? AND id>?))':'id>?'):'1=1',boundaryArgs=cursor?(q.sort==='SALES'?[cursor.sales,cursor.sales,cursor.id]:[cursor.id]):[];
 const take=q.metrics?Math.max(25,q.limit):q.limit+1;
 let found=(await db().prepare(cte+'SELECT * FROM candidates WHERE '+boundary+' ORDER BY '+(q.sort==='SALES'?'sales DESC,':'')+'id LIMIT ?').bind(...args,...boundaryArgs,take).all<any>()).results;
 const rows:any[]=[];let last=cursor,hasMore=found.length===take,cellsUsed=0;const now=Date.now(),products=new Map<string,Product>(),contexts=new Map<string,Awaited<ReturnType<typeof metricContext>>>();
 if(q.metrics&&found.length){
  const slim=(await db().prepare("SELECT p.id,json_object('id',p.id,'price',json_extract(p.document,'$.price'),'currency',COALESCE(json_extract(p.document,'$.currency'),'KRW'),'unit',json_extract(p.document,'$.unit'),'timezone',COALESCE(json_extract(p.document,'$.timezone'),'Asia/Seoul'),'bookingRules',json_extract(p.document,'$.bookingRules')) document,m.document model FROM products p LEFT JOIN selling_models m ON m.product_id=p.id WHERE p.id IN(SELECT value FROM json_each(?))").bind(jsonIds(found.map(c=>c.id))).all<any>()).results;
  let budget=0,planned=0;for(const c of found){const stored=slim.find(p=>p.id===c.id),p=stored?JSON.parse(stored.document):catalog.find(p=>p.id===c.id);if(!p)throw new AppError('Product changed during search.',409);p.timezone||='Asia/Seoul';const month=nextProductMonth(now,p.timezone),days=(q.from?(Date.parse(q.to)-Date.parse(q.from))/86400000+1:0)+(q.nextMonth==='1'?(Date.parse(month.to)-Date.parse(month.from))/86400000+1:0),m=stored?.model?JSON.parse(stored.model):null,cells=(m?.enabled?m.packages.reduce((n:number,p:any)=>n+p.options.reduce((v:number,o:any)=>v+o.slotIds.length,0),0):1)*days;if(cells>60000)throw new AppError('Narrow the inventory dates or product options before searching.',413);if(budget+cells>60000){hasMore=true;break;}budget+=cells;planned++;products.set(c.id,p);}
  found=found.slice(0,planned);
  const ranges=new Map<string,{from:string;to:string;ids:string[]}>();
  const addRange=(from:string,to:string,id:string)=>{const key=from+'/'+to,r=ranges.get(key)??{from,to,ids:[]};if(!r.ids.includes(id))r.ids.push(id);ranges.set(key,r)};
  for(const [id,p]of products){if(q.from)addRange(q.from,q.to,id);if(q.nextMonth==='1'){const m=nextProductMonth(now,p.timezone!);addRange(m.from,m.to,id)}}
  for(const [key,r]of ranges)contexts.set(key,await metricContext(r.ids,r.from,r.to));
 }
 for(const c of found){if(rows.length===q.limit){hasMore=true;break;}
  let period:any=null,nextMonth:any=null;
  if(q.metrics){const p=products.get(c.id)!,month=nextProductMonth(now,p.timezone!),ctx=contexts.get((q.from?q.from+'/'+q.to:month.from+'/'+month.to))!;
   const model=ctx.models.find(r=>r.product_id===c.id),m=model?JSON.parse(model.document):null,days=(q.from?(Date.parse(q.to)-Date.parse(q.from))/86400000+1:0)+(q.nextMonth==='1'?(Date.parse(month.to)-Date.parse(month.from))/86400000+1:0),cells=(m?.enabled?m.packages.reduce((n:number,p:any)=>n+p.options.reduce((v:number,o:any)=>v+o.slotIds.length,0),0):1)*days;
   if(cells>60000)throw new AppError('Narrow the inventory dates or product options before searching.',413);
   if(cellsUsed+cells>60000){hasMore=true;break;}cellsUsed+=cells;
   if(q.from)period=await metrics(p,q.from,q.to,ctx,startRevision);
   if(q.nextMonth==='1')nextMonth=await metrics(p,month.from,month.to,contexts.get(month.from+'/'+month.to)!,startRevision);
  }
  last={id:c.id,sales:c.sales};
  if(q.priceBasis==='DATE'&&!period.prices.some((price:number)=>(q.minPrice===null||price>=q.minPrice)&&(q.maxPrice===null||price<=q.maxPrice)))continue;
  if(q.stock==='NONE'&&period.available||q.stock==='AVAILABLE'&&!period.available||q.stock==='LOW'&&(period.maxAvailable===null||period.maxAvailable>q.threshold)||q.nextMonth==='1'&&nextMonth.available)continue;
  rows.push({id:c.id,title:c.title,status:c.status,region:c.region,category:c.category,country:c.country,city:c.city,productType:c.product_type,revision:c.revision,creator:c.creator_user_id?{id:c.creator_user_id,name:c.creator_name}:null,operator:c.operator_id?{id:c.operator_id,name:c.operator_name}:null,sourceOperator:c.source_operator||null,...(permits(access,'pricing.read')?{currency:c.currency,price:c.price}:{}),...(q.sales?{sales:c.sales}:{}),...(period?{period:{from:period.from,to:period.to,...(permits(access,'inventory.read')?{available:period.available,maxAvailable:period.maxAvailable}:{}),...(permits(access,'pricing.read')?{priceMin:period.priceMin,priceMax:period.priceMax}:{})}}:{}),...(nextMonth?{nextMonth:{from:nextMonth.from,to:nextMonth.to,available:nextMonth.available}}:{})});
 }
 await assertOperatorAccess(guard);if(await revision()!==startRevision)throw new AppError('Product conditions changed during search. Search again.',409);
 return {viewerSubject:user.userId,rows,nextCursor:hasMore&&last?btoa(JSON.stringify({...last,fp:fingerprint})):null,scanned:found.length,revision:startRevision,contract:{sales:'REQUESTED_OR_CONFIRMED_BOOKING_ROWS_BY_SERVICE_DATE',price:'BASE_OR_DATE_ADULT_UNIT_BEFORE_DISCOUNTS',stock:'ANY_BOOKABLE_OPTION_SLOT_IN_PERIOD',lowStock:'MAX_BOOKABLE_OPTION_SLOT_REMAINING_AT_MOST_THRESHOLD',nextMonth:'PRODUCT_TIMEZONE_CALENDAR_MONTH',consistency:'LIVE_KEYSET_NOT_SNAPSHOT'}};
}
