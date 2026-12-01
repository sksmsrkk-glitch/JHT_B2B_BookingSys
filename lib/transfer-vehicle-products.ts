import {env} from 'cloudflare:workers';
import {AppError} from './booking-logic';
import {catalog} from './catalog';

export type VehicleProductRef={productId:string;optionId:string};
export const vehicleProductKey=(ref:VehicleProductRef)=>JSON.stringify([ref.productId,ref.optionId]);

// Look up exact references. Do not load rich product bodies, media or whole
// selling models, or let an unrelated newest-product page hide an existing SKU.
export const vehicleTargetProductsSql=`
 SELECT json_extract(ref.value,'$.productId') AS product_id,
        json_extract(ref.value,'$.optionId') AS option_id,
        p.id IS NOT NULL AS stored_product,
        (SELECT json_group_object(field.value,json_extract(p.document,'$.'||field.value))
           FROM json_each('["id","title","unit","status","maxPeople","maxLuggage"]') field
          WHERE json_type(p.document,'$.'||field.value) IS NOT NULL) AS product_json,
        m.product_id IS NOT NULL AS stored_model,
        json_extract(m.document,'$.enabled') AS model_enabled,
        CASE WHEN json_extract(ref.value,'$.optionId')<>'' THEN
          (SELECT json_object(
             'id',json_extract(package.value,'$.id'),
             'name',json_extract(package.value,'$.name'),
             'enabled',json_extract(package.value,'$.enabled'),
             'options',json_array(json_object(
               'id',json_extract(option.value,'$.id'),
               'name',json_extract(option.value,'$.name'),
               'enabled',json_extract(option.value,'$.enabled'),
               'pricingMode',json_extract(option.value,'$.pricingMode'),
               'maxPax',json_extract(option.value,'$.maxPax'))))
             FROM json_each(m.document,'$.packages') package,
                  json_each(package.value,'$.options') option
            WHERE json_extract(option.value,'$.id')=json_extract(ref.value,'$.optionId')
            LIMIT 1)
        END AS package_json
   FROM json_each(?) ref
   LEFT JOIN products p ON p.id=json_extract(ref.value,'$.productId')
   LEFT JOIN selling_models m ON m.product_id=json_extract(ref.value,'$.productId')`;

export async function readVehicleTargetProducts(refs:VehicleProductRef[]){
 const unique=[...new Map(refs.map(ref=>[vehicleProductKey(ref),{productId:ref.productId,optionId:ref.optionId}])).values()];
 // Existing limits: 5,000 mappings + 1,000 rule bindings + one reviewed change.
 if(unique.length>6001)throw new AppError('VM_LIMIT',409);
 const products=new Map<string,any>();
 if(!unique.length)return products;
 if(!env.DB)throw new AppError('Database unavailable.',503);
 const rows=await env.DB.prepare(vehicleTargetProductsSql).bind(JSON.stringify(unique)).all<any>();
 for(const row of rows.results){
  const demo=catalog.find(product=>product.id===row.product_id);
  const product=row.stored_product?JSON.parse(row.product_json):demo?{...demo,currency:'KRW',status:'PUBLISHED',demo:true}:null;
  if(!product||product.id!==row.product_id)continue;
  if(row.stored_model)product.sellingModel={enabled:!!row.model_enabled,packages:row.package_json?[JSON.parse(row.package_json)]:[]};
  products.set(vehicleProductKey({productId:row.product_id,optionId:row.option_id}),product);
 }
 return products;
}
