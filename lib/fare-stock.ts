import {env} from 'cloudflare:workers';
import {AppError} from './booking-logic';
import type {FareSelection} from './fare-categories';

export type FareBookingUsage={id:string;product_id:string;date:string;travelers:number;selection:any;legacyQuantity:number};
export const fareUsageProjection="SELECT b.id,b.product_id,b.service_date AS date,b.travelers,json_extract(b.snapshot,'$.selection') AS selection,COALESCE(a.quantity,0) AS legacyQuantity FROM bookings b LEFT JOIN stock_allocations a ON a.booking_id=b.id";
export function fareUsageRows(rows:any[]):FareBookingUsage[]{return rows.map(row=>({...row,selection:typeof row.selection==='string'?JSON.parse(row.selection):row.selection}));}
export function fareUsage(rows:FareBookingUsage[],pid:string,optionId:string,slotId:string,date:string,excludeBookingId=''){
 let optionUsed=0;const fares:Record<string,number>={};
 for(const row of rows){if(row.id===excludeBookingId||row.product_id!==pid||row.date!==date||row.selection?.optionId!==optionId||row.selection?.slotId!==slotId)continue;const selected=row.selection.fares as FareSelection[]|undefined;
  if(selected){let total=0;const seen=new Set<string>();for(const fare of selected){if(!Number.isSafeInteger(fare.count)||fare.count<1||fare.count>100||seen.has(fare.id))throw new AppError('Stored passenger fare quantities require operational review.',409);seen.add(fare.id);total+=fare.count;fares[fare.id]=(fares[fare.id]??0)+fare.count}if(total!==row.travelers)throw new AppError('Stored passenger fare quantities require operational review.',409);optionUsed+=total;
  }else optionUsed+=row.legacyQuantity;
 }
 return {optionUsed,fares};
}
// For new fare-mode options the common option quota is people, not the sum of
// several physical pools. Legacy bookings keep their original stock-unit quota.
export const optionBookingQuantitySql="CASE WHEN json_type(b.snapshot,'$.selection.fares')='array' THEN b.travelers ELSE COALESCE((SELECT sa.quantity FROM stock_allocations sa WHERE sa.booking_id=b.id),0) END";
export function fareCalendarQuotaGuard(plan:any[],pid:string,optionId:string,fareId:string){
 return {sql:`AND NOT EXISTS(SELECT 1 FROM json_each(?) j WHERE json_extract(j.value,'$.quota') IS NOT NULL AND json_extract(j.value,'$.quota')<(SELECT COALESCE(SUM(CAST(json_extract(f.value,'$.count') AS INTEGER)),0) FROM bookings b,json_each(b.snapshot,'$.selection.fares') f WHERE b.product_id=? AND b.service_date=json_extract(j.value,'$.date') AND b.status IN ('REQUESTED','CONFIRMED') AND json_extract(b.snapshot,'$.selection.optionId')=? AND json_extract(b.snapshot,'$.selection.slotId')=json_extract(j.value,'$.slotId') AND json_extract(f.value,'$.id')=?))`,args:[JSON.stringify(plan),pid,optionId,fareId]};
}
export function fareBookingGuard(snapshot:any,excludeBookingId=''){
 const s=snapshot.selection,stocks=[snapshot.stock,...(snapshot.fareStocks??[])];
 if(!Array.isArray(s?.fares)||!s.fares.length||stocks.some(x=>!x))throw new AppError('Passenger fare inventory requires a new quote.',409);
 const selected=s.fares.map((f:FareSelection)=>({id:f.id,count:f.count})),pending=stocks.map(x=>({pool:x.poolId,start:x.startMinute,end:x.endMinute,qty:x.quantity}));
 const sql=`(WITH params AS(SELECT ? AS pid,? AS day,? AS option_id,? AS slot_id,? AS excluded,? AS people),
 pending AS(SELECT json_extract(value,'$.pool') AS pool,json_extract(value,'$.start') AS start,json_extract(value,'$.end') AS end,json_extract(value,'$.qty') AS qty FROM json_each(?)),
 selected AS(SELECT json_extract(value,'$.id') AS id,json_extract(value,'$.count') AS count FROM json_each(?)),
 resources AS(SELECT DISTINCT pool FROM pending),
 points AS(SELECT pool,start AS t FROM pending UNION SELECT a.pool_id,a.start_minute FROM all_stock_allocations a JOIN bookings b ON b.id=a.booking_id JOIN resources r ON r.pool=a.pool_id CROSS JOIN params z WHERE a.product_id=z.pid AND a.date=z.day AND b.id<>z.excluded AND b.status IN ('REQUESTED','CONFIRMED') AND EXISTS(SELECT 1 FROM pending p WHERE p.pool=a.pool_id AND a.start_minute<p.end AND a.end_minute>p.start)),
 capacities AS(SELECT r.pool,(SELECT pc.capacity FROM pool_calendar pc CROSS JOIN params z WHERE pc.product_id=z.pid AND pc.pool_id=r.pool AND pc.date=z.day AND pc.blackout=0) AS capacity FROM resources r)
 SELECT EXISTS(SELECT 1 FROM option_calendar oc CROSS JOIN params z WHERE oc.product_id=z.pid AND oc.option_id=z.option_id AND oc.slot_id=z.slot_id AND oc.date=z.day AND oc.blackout=0 AND (oc.quota IS NULL OR oc.quota>=z.people+(SELECT COALESCE(SUM(${optionBookingQuantitySql}),0) FROM bookings b WHERE b.product_id=z.pid AND b.service_date=z.day AND b.status IN ('REQUESTED','CONFIRMED') AND b.id<>z.excluded AND json_extract(b.snapshot,'$.selection.optionId')=z.option_id AND json_extract(b.snapshot,'$.selection.slotId')=z.slot_id)))
 AND NOT EXISTS(SELECT 1 FROM selected f CROSS JOIN params z JOIN fare_calendar fc ON fc.product_id=z.pid AND fc.option_id=z.option_id AND fc.fare_id=f.id AND fc.date=z.day AND fc.slot_id=z.slot_id WHERE fc.blackout=1 OR (fc.quota IS NOT NULL AND fc.quota<f.count+(SELECT COALESCE(SUM(CAST(json_extract(old.value,'$.count') AS INTEGER)),0) FROM bookings b,json_each(b.snapshot,'$.selection.fares') old WHERE b.product_id=z.pid AND b.service_date=z.day AND b.status IN ('REQUESTED','CONFIRMED') AND b.id<>z.excluded AND json_extract(b.snapshot,'$.selection.optionId')=z.option_id AND json_extract(b.snapshot,'$.selection.slotId')=z.slot_id AND json_extract(old.value,'$.id')=f.id)))
 AND NOT EXISTS(SELECT 1 FROM capacities c WHERE c.capacity IS NULL OR (c.capacity<>-1 AND c.capacity<(SELECT MAX(COALESCE((SELECT SUM(p.qty) FROM pending p WHERE p.pool=c.pool AND p.start<=pt.t AND p.end>pt.t),0)+COALESCE((SELECT SUM(a.quantity) FROM all_stock_allocations a JOIN bookings b ON b.id=a.booking_id CROSS JOIN params z WHERE a.product_id=z.pid AND a.pool_id=c.pool AND a.date=z.day AND b.id<>z.excluded AND b.status IN ('REQUESTED','CONFIRMED') AND a.start_minute<=pt.t AND a.end_minute>pt.t),0)) FROM points pt WHERE pt.pool=c.pool))))`;
 return {sql,args:[snapshot.product.id,snapshot.serviceDate,s.optionId,s.slotId,excludeBookingId,snapshot.travelers,JSON.stringify(pending),JSON.stringify(selected)]};
}
export function fareAllocationStatements(bookingId:string,snapshot:any){return (snapshot.fareStocks??[]).map((s:any)=>env.DB!.prepare("INSERT INTO fare_stock_allocations(booking_id,product_id,pool_id,option_id,slot_id,date,start_minute,end_minute,quantity) SELECT ?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM bookings b WHERE b.id=? AND b.product_id=? AND b.service_date=? AND json_extract(b.snapshot,'$.selection.optionId')=?) ON CONFLICT DO NOTHING").bind(bookingId,snapshot.product.id,s.poolId,s.optionId,s.slotId,snapshot.serviceDate,s.startMinute,s.endMinute,s.quantity,bookingId,snapshot.product.id,snapshot.serviceDate,snapshot.selection.optionId));}
