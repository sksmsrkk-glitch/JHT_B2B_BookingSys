import {env} from 'cloudflare:workers';
import {pendingStocks} from './addon-core';

// One pending reservation may use the same physical pool for its base service
// and several add-ons. Evaluate their combined demand at every interval boundary.
export function addonInventoryGuard(snapshot:any,excludeBookingId=''){
 const selected=snapshot.addOns??[];if(!selected.length)return {sql:'1=1',args:[] as any[]};
 const stocks=pendingStocks(snapshot).map(s=>({poolId:s.poolId,addonId:s.kind==='DAILY'?s.addonId:'',start:s.startMinute,end:s.endMinute,quantity:s.quantity}));
 const sql=`(WITH params AS(SELECT ? AS pid,? AS day,? AS excluded,? AS package_id),
 selected AS(SELECT value AS doc FROM json_each(?)),
 pending AS(SELECT json_extract(value,'$.poolId') AS pool,json_extract(value,'$.addonId') AS addon,json_extract(value,'$.start') AS start,json_extract(value,'$.end') AS end,json_extract(value,'$.quantity') AS qty FROM json_each(?)),
 resources AS(SELECT pool,MAX(addon) AS addon FROM pending GROUP BY pool),
 points AS(SELECT pool,start AS t FROM pending UNION SELECT a.pool_id,a.start_minute FROM all_stock_allocations a JOIN bookings b ON b.id=a.booking_id JOIN resources r ON r.pool=a.pool_id CROSS JOIN params z WHERE a.product_id=z.pid AND a.date=z.day AND b.id<>z.excluded AND b.status IN ('REQUESTED','CONFIRMED') AND EXISTS(SELECT 1 FROM pending p WHERE p.pool=a.pool_id AND a.start_minute<p.end AND a.end_minute>p.start)),
 capacities AS(SELECT r.pool,CASE WHEN r.addon<>'' THEN(SELECT c.capacity FROM addon_pool_calendar c CROSS JOIN params z WHERE c.product_id=z.pid AND c.addon_id=r.addon AND c.date=z.day AND c.blackout=0) ELSE(SELECT c.capacity FROM pool_calendar c CROSS JOIN params z WHERE c.product_id=z.pid AND c.pool_id=r.pool AND c.date=z.day AND c.blackout=0) END AS capacity FROM resources r)
 SELECT NOT EXISTS(SELECT 1 FROM selected s CROSS JOIN params z WHERE NOT EXISTS(
 SELECT 1 FROM product_addon_models m,json_each(m.document,'$.addons') d WHERE m.product_id=z.pid AND m.revision=json_extract(s.doc,'$.modelRevision') AND json_extract(d.value,'$.id')=json_extract(s.doc,'$.id') AND json_extract(d.value,'$.enabled')=1
 AND (json_array_length(d.value,'$.packageIds')=0 OR EXISTS(SELECT 1 FROM json_each(d.value,'$.packageIds') p WHERE p.value=z.package_id))
 AND (json_extract(d.value,'$.supplierId')='' OR EXISTS(SELECT 1 FROM suppliers sp WHERE sp.id=json_extract(d.value,'$.supplierId') AND sp.status='ACTIVE'))
 AND (json_extract(d.value,'$.resourceId')='' OR EXISTS(SELECT 1 FROM supplier_resources sr WHERE sr.id=json_extract(d.value,'$.resourceId') AND sr.supplier_id=json_extract(d.value,'$.supplierId') AND sr.status='ACTIVE'))
 AND EXISTS(SELECT 1 FROM addon_calendar c WHERE c.product_id=z.pid AND c.addon_id=json_extract(s.doc,'$.id') AND c.date=z.day AND c.blackout=0)))
 AND NOT EXISTS(SELECT 1 FROM capacities c WHERE c.capacity IS NULL OR (c.capacity<>-1 AND c.capacity<(SELECT MAX(
 COALESCE((SELECT SUM(p.qty) FROM pending p WHERE p.pool=c.pool AND p.start<=pt.t AND p.end>pt.t),0)+
 COALESCE((SELECT SUM(a.quantity) FROM all_stock_allocations a JOIN bookings b ON b.id=a.booking_id CROSS JOIN params z WHERE a.product_id=z.pid AND a.pool_id=c.pool AND a.date=z.day AND b.id<>z.excluded AND b.status IN ('REQUESTED','CONFIRMED') AND a.start_minute<=pt.t AND a.end_minute>pt.t),0)) FROM points pt WHERE pt.pool=c.pool))))`;
 return {sql,args:[snapshot.product.id,snapshot.serviceDate,excludeBookingId,snapshot.selection?.packageId??'',JSON.stringify(selected.map((a:any)=>({id:a.id,modelRevision:a.modelRevision}))),JSON.stringify(stocks)]};
}
export function withAddonInventory(base:{sql:string;args:any[]},snapshot:any,excludeBookingId=''){const a=addonInventoryGuard(snapshot,excludeBookingId);return a.sql==='1=1'?base:{sql:'('+base.sql+') AND '+a.sql,args:[...base.args,...a.args]};}
export function addonAllocationStatements(bookingId:string,snapshot:any){return (snapshot.addOns??[]).flatMap((a:any)=>a.stock?[env.DB!.prepare('INSERT INTO addon_allocations(booking_id,addon_id,product_id,pool_id,option_id,slot_id,date,start_minute,end_minute,quantity,kind) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM bookings WHERE id=?) ON CONFLICT DO NOTHING').bind(bookingId,a.id,snapshot.product.id,a.stock.poolId,a.stock.optionId,a.stock.slotId,snapshot.serviceDate,a.stock.startMinute,a.stock.endMinute,a.quantity,a.stock.kind,bookingId)]:[]);}
