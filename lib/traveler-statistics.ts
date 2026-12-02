import {env} from 'cloudflare:workers';
import {catalog} from './catalog';
import {AppError} from './booking-logic';
import {countPeriod} from './statistics-period';
import {bookingTagChoices,bookingTagFilter,classificationJoin,recordedClassification} from './booking-tag-filter';
import {fareStatisticsCtes,fareStatisticsColumns,knownFareStatistics} from './fare-statistics-sql';
const db=()=>{if(!env.DB)throw new AppError('데이터베이스 연결이 필요합니다.',503);return env.DB};
const metrics=['bookings','orders','quantity','travelers','adults','children','infants','pax','seniors','youths','students','unclassifiedTravelers','unknownQuantityBookings','unknownClassificationBookings'] as const;
export const emptyCount=()=>Object.fromEntries(metrics.map(k=>[k,0])) as Record<typeof metrics[number],number>;
const count=(row:any)=>{const result=emptyCount();for(const k of metrics){const n=Number(row?.[k]??0);if(!Number.isSafeInteger(n)||n<0)throw new AppError('통계 수치의 정수 범위를 확인해 주세요.',503);result[k]=n}return result};
export async function countProductChoices(includeCurrent:boolean){
 const [stored,historic]=await db().batch<any>([db().prepare("SELECT id,json_extract(document,'$.title') AS title,json_extract(document,'$.status') AS status FROM products ORDER BY id LIMIT 1001"),db().prepare('SELECT product_id AS id,product_title AS title FROM(SELECT product_id,product_title,ROW_NUMBER() OVER(PARTITION BY product_id ORDER BY created_at DESC,id DESC) AS position FROM bookings) WHERE position=1 ORDER BY product_id LIMIT 5001')]);
 if(stored.results.length>1000||historic.results.length>5000)throw new AppError('상품 선택 한도를 초과했습니다. 현재 상품1,000개·예약 상품5,000개까지 지원합니다.',413);
 const history=new Map<string,any>(historic.results.map(p=>[p.id,p])),map=new Map<string,any>(historic.results.map(p=>[p.id,{...p,status:'HISTORICAL'}]));for(const p of catalog)map.set(p.id,{id:p.id,title:p.title,status:'PUBLISHED'});for(const p of stored.results){if(includeCurrent||p.status==='PUBLISHED')map.set(p.id,p);else if(history.has(p.id))map.set(p.id,{...history.get(p.id),status:'HISTORICAL'});else map.delete(p.id)}return[...map.values()].sort((a,b)=>a.title.localeCompare(b.title,'ko')||a.id.localeCompare(b.id));
}
export async function travelerChoices(includeCurrent:boolean){const[products,tagChoices]=await Promise.all([countProductChoices(includeCurrent),bookingTagChoices(includeCurrent)]);return{products,tagChoices}}
const validQuantity="json_type(b.snapshot,'$.quantity')='integer' AND json_extract(b.snapshot,'$.quantity')>=0";
const sums="COUNT(*) AS bookings,COUNT(DISTINCT order_key) AS orders,"+metrics.filter(k=>!['bookings','orders'].includes(k)).map(k=>`COALESCE(SUM(${k}),0) AS ${k}`).join(',');
export async function travelerReport(params:URLSearchParams,includeCurrent:boolean){
 let period:ReturnType<typeof countPeriod>;try{period=countPeriod(params.get('anchor'),params.get('view')||'WEEK')}catch(e){throw new AppError((e as Error).message)}
 let productIds:any;try{productIds=JSON.parse(params.get('productIds')||'[]')}catch{throw new AppError('상품 목록을 확인해 주세요.')}if(!Array.isArray(productIds)||!productIds.length||productIds.length>200||productIds.some(id=>typeof id!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(id))||new Set(productIds).size!==productIds.length)throw new AppError('중복 없이 상품1~200개를 선택해 주세요.');
 const statuses=(params.get('statuses')??'REQUESTED,CONFIRMED').split(',');if(!statuses.length||statuses.some(s=>!['REQUESTED','CONFIRMED','CANCELLED','REJECTED'].includes(s))||new Set(statuses).size!==statuses.length)throw new AppError('예약 상태를 확인해 주세요.');const tags=bookingTagFilter(params),where=['b.product_id IN(SELECT value FROM json_each(?))','b.service_date>=? AND b.service_date<=?','b.status IN(SELECT value FROM json_each(?))',...tags.clauses].join(' AND '),args=[JSON.stringify(productIds),period.from,period.to,JSON.stringify(statuses),...tags.args];
 const cte="WITH base AS(SELECT b.id,b.created_at,b.service_date,b.product_id,b.product_title,b.travelers,b.snapshot,CASE WHEN oi.order_id IS NULL THEN 'JT:'||b.id ELSE 'JO:'||oi.order_id END AS order_key,CASE WHEN "+validQuantity+" THEN json_extract(b.snapshot,'$.quantity') ELSE 0 END AS quantity,CASE WHEN "+validQuantity+" THEN 0 ELSE 1 END AS unknownQuantityBookings,CASE WHEN "+recordedClassification+" THEN 0 ELSE 1 END AS unknownClassificationBookings FROM bookings b LEFT JOIN order_items oi ON oi.booking_id=b.id"+classificationJoin+' WHERE '+where+'),'+fareStatisticsCtes+',filtered AS(SELECT b.*,'+fareStatisticsColumns+',CASE WHEN '+knownFareStatistics+' THEN 0 ELSE b.travelers END AS unclassifiedTravelers FROM base b LEFT JOIN fare_summary fs ON fs.id=b.id) ';
 const asOf=Date.now(),[total,daily,productDays,productTotals,names]=await db().batch<any>([
  db().prepare(cte+'SELECT '+sums+' FROM filtered').bind(...args),
  db().prepare(cte+'SELECT service_date AS date,'+sums+' FROM filtered GROUP BY service_date ORDER BY service_date').bind(...args),
  db().prepare(cte+'SELECT product_id AS productId,service_date AS date,'+sums+' FROM filtered GROUP BY product_id,service_date ORDER BY product_id,service_date').bind(...args),
  db().prepare(cte+'SELECT f.product_id AS productId,(SELECT product_title FROM filtered latest WHERE latest.product_id=f.product_id ORDER BY created_at DESC,id DESC LIMIT 1) AS title,'+sums+' FROM filtered f GROUP BY product_id ORDER BY product_id').bind(...args),
  db().prepare("SELECT id,json_extract(document,'$.title') AS title,json_extract(document,'$.status') AS status FROM products WHERE id IN(SELECT value FROM json_each(?))").bind(JSON.stringify(productIds))
 ]);
 const totals=count(total.results[0]),dayMap=new Map(daily.results.map(r=>[r.date,r])),pdMap=new Map(productDays.results.map(r=>[r.productId+'/'+r.date,r])),ptMap=new Map(productTotals.results.map(r=>[r.productId,r])),nameMap=new Map<string,string>(catalog.map(p=>[p.id,p.title]));for(const r of productTotals.results)nameMap.set(r.productId,r.title);for(const r of names.results){if(includeCurrent||r.status==='PUBLISHED')nameMap.set(r.id,r.title);else if(!ptMap.has(r.id))nameMap.delete(r.id)}
 const days=period.days.map(date=>({date,...count(dayMap.get(date))})),products=productIds.map((id:string)=>({id,title:nameMap.get(id)??id,totals:count(ptMap.get(id)),days:period.days.map(date=>({date,...count(pdMap.get(id+'/'+date))}))}));
 for(const k of metrics.filter(k=>k!=='orders'))if(days.reduce((sum,d)=>sum+d[k],0)!==totals[k]||products.reduce((sum,p)=>sum+p.totals[k],0)!==totals[k])throw new AppError('통계 합계가 일치하지 않습니다.',503);
 return{period,asOf,statuses,tagSelection:tags.selection,totals,days,products,definitions:{bookings:'JT 예약1건을1회 집계',orders:'같은 JO는 기간 내1회, JO 없는 JT는 각각1회. 날짜/상품별 고유 주문 수는 서로 합산하지 않음',quantity:'예약 당시 수량. 재고 점유량·고유 여행자 수와 별개',travelers:'각 예약의 기록 인원 합계. 동일 사람이 여러 서비스를 예약하면 서비스별로 다시 합산. 참석/검표 여부 아님',ages:'예약 당시 고정한 요금 분류의 합계가 기록 인원과 일치할 때만 7종별 집계. 기존 예약은 기록된 성인/아동/유아만 사용하며 불명확한 인원은 미분류',classification:'현재 예약 버전에 고정한 분류 경로. 현재 상품 분류 편집으로 소급 변경하지 않음'}};
}
