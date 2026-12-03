import {env} from 'cloudflare:workers';
import {AppError} from './booking-logic';
import {catalog} from './catalog';
import {productOrder} from './catalog-organization-types';
import type {OperationProductChoice} from './commerce-operations-types';
export async function operationProductChoices():Promise<OperationProductChoice[]>{
 if(!env.DB)throw new AppError('데이터베이스 연결이 필요합니다.',503);
 const defaults=JSON.stringify(catalog.map(p=>({...p,currency:'KRW',status:'PUBLISHED',demo:true}))),products:OperationProductChoice[]=[];let after='';
 for(;;){
  const result=await env.DB.prepare(`WITH records AS (
   SELECT id,document,revision FROM products WHERE id>?
   UNION ALL SELECT json_extract(value,'$.id'),value,json_extract(value,'$.revision') FROM json_each(?) d
    WHERE json_extract(value,'$.id')>? AND NOT EXISTS(SELECT 1 FROM products p WHERE p.id=json_extract(d.value,'$.id'))
  ),page AS(SELECT id,document,revision FROM records WHERE COALESCE(json_extract(document,'$.status'),'PUBLISHED')<>'DELETED' ORDER BY id LIMIT 200)
  SELECT p.id,p.revision,json_extract(p.document,'$.title') title,
   json_extract(p.document,'$.region') region,json_extract(p.document,'$.category') category,
   COALESCE(json_extract(p.document,'$.currency'),'KRW') currency,json_extract(p.document,'$.price') price,
   json_extract(p.document,'$.unit') unit,COALESCE(json_extract(p.document,'$.status'),'PUBLISHED') status,
   COALESCE(json_extract(p.document,'$.sortOrder'),0) sortOrder,
   CASE WHEN m.product_id IS NOT NULL THEN COALESCE(json_extract(m.document,'$.enabled'),0) ELSE COALESCE(json_extract(p.document,'$.sellingModel.enabled'),0) END sellingEnabled,
   EXISTS(SELECT 1 FROM product_calendar c WHERE c.product_id=p.id AND c.price IS NOT NULL) hasDailyPrice
  FROM page p LEFT JOIN selling_models m ON m.product_id=p.id ORDER BY p.id`).bind(after,defaults,after).all<any>();
  for(const r of result.results)products.push({...r,title:r.title??r.id,region:r.region??'',category:r.category??'',unit:r.unit??'PERSON',sellingEnabled:!!r.sellingEnabled,hasDailyPrice:!!r.hasDailyPrice});
  if(result.results.length<200)break;after=result.results.at(-1).id;
 }
 return products.sort(productOrder);
}
