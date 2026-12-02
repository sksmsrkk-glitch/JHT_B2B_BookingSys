import {env} from 'cloudflare:workers';
import {AppError} from './booking-logic';
import {commit,dates,minor,major} from './commerce';
import type {Product} from './catalog';
import type {SellingModel} from './selling-types';
import type {AuthorizationGuard} from './authorization-transaction';
import {fareCategoryId} from './fare-categories';
import {normalizeFareCalendarPatch,planFareCalendar} from './fare-calendar-core';
import {fareCalendarQuotaGuard,fareUsageProjection,fareUsageRows,fareUsage} from './fare-stock';

export async function editFareCalendar(input:any,product:Product,model:SellingModel,expected:number,actor:string,authorization?:AuthorizationGuard){
 const option=model.packages.flatMap(p=>p.options).find(o=>o.id===fareCategoryId(input.optionId)),fare=option?.fareCategories?.find(f=>f.id===fareCategoryId(input.fareId));if(!option||!fare)throw new AppError('Select a passenger fare category.');
 if(!Array.isArray(input.slotIds)||!input.slotIds.length||input.slotIds.length>24||input.slotIds.some((id:any)=>!option.slotIds.includes(fareCategoryId(id)))||new Set(input.slotIds).size!==input.slotIds.length)throw new AppError('Select valid fare service times.');
 const currency=product.currency??'KRW',ds=dates(input.from,input.to,input.weekdays),patch=normalizeFareCalendarPatch(input.patch,value=>minor(value,currency));if(!ds.length)throw new AppError('Select operating dates.');
 const db=env.DB!,[rows,bookings]=await Promise.all([db.prepare('SELECT * FROM fare_calendar WHERE product_id=? AND option_id=? AND fare_id=? AND date>=? AND date<=?').bind(product.id,option.id,fare.id,ds[0],ds.at(-1)).all<any>(),db.prepare(fareUsageProjection+" WHERE b.product_id=? AND b.service_date>=? AND b.service_date<=? AND b.status IN ('REQUESTED','CONFIRMED')").bind(product.id,ds[0],ds.at(-1)).all<any>()]),usage=fareUsageRows(bookings.results),plan=planFareCalendar({productId:product.id,optionId:option.id,fareId:fare.id},ds,input.slotIds,rows.results,patch).map(cell=>{const used=fareUsage(usage,product.id,option.id,cell.slotId,cell.date).fares[fare.id]??0;if(cell.quota!==null&&cell.quota<used)throw new AppError('A fare quota cannot be lower than its existing live passenger count.',409);return {...cell,used}});
 if(input.op==='fare-preview')return {preview:plan.map(row=>{const old=rows.results.find(r=>r.date===row.date&&r.slot_id===row.slotId);return {...row,price:row.priceMinor===null?null:major(row.priceMinor,currency),previous:{configured:!!old,price:old?.price_minor==null?null:major(old.price_minor,currency),quota:old?.quota??null,blackout:!!old?.blackout,note:old?.note??''}}}),revision:expected,option,fare};
 const guard=fareCalendarQuotaGuard(plan,product.id,option.id,fare.id),statement=db.prepare(`INSERT INTO fare_calendar(product_id,option_id,fare_id,date,slot_id,price_minor,quota,blackout,note,revision) SELECT ?,?,?,json_extract(j.value,'$.date'),json_extract(j.value,'$.slotId'),json_extract(j.value,'$.priceMinor'),json_extract(j.value,'$.quota'),json_extract(j.value,'$.blackout'),json_extract(j.value,'$.note'),? FROM json_each(?) j WHERE (SELECT COALESCE(MAX(revision),0) FROM commerce_state WHERE id='global')=? ${guard.sql} ON CONFLICT(product_id,option_id,fare_id,date,slot_id) DO UPDATE SET price_minor=excluded.price_minor,quota=excluded.quota,blackout=excluded.blackout,note=excluded.note,revision=excluded.revision`).bind(product.id,option.id,fare.id,expected+1,JSON.stringify(plan),expected,...guard.args);
 return {...await commit(expected,actor,input.op,`${product.title} · ${option.name} · ${fare.name||fare.kind} · ${plan.length} dates/times`,[statement],guard.sql,guard.args,authorization),affected:plan.length};
}
