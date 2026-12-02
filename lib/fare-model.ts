import type {SellingModel,SaleOption} from './selling-types';
type Change={optionId:string;fareId?:string;slotId?:string};
const options=(m:SellingModel)=>m.packages.flatMap(p=>p.options);
function source(m:SellingModel,o:SaleOption,fare:any,slotId:string){const pool=m.pools.find(p=>p.id===(fare.inventory?.poolId??o.poolId)),mapped=fare.inventory?fare.inventory.slots.find((s:any)=>s.slotId===slotId)?.poolSlotId:slotId,slot=pool?.slots.find(s=>s.id===mapped);return [pool?.id,pool?.scope,pool?.unit,pool?.countInfants,slot?.id,slot?.start,slot?.end]}
export function fareModelChanges(old:SellingModel,next:SellingModel){
 const changes:Change[]=[];for(const option of options(old)){const current=options(next).find(o=>o.id===option.id);if(!!option.fareCategories!==!!current?.fareCategories){changes.push({optionId:option.id});continue}if(!option.fareCategories)continue;
  for(const fare of option.fareCategories){const after=current?.fareCategories?.find(c=>c.id===fare.id);if(!after||after.kind!==fare.kind){changes.push({optionId:option.id,fareId:fare.id});continue}
   for(const slotId of option.slotIds){const base=old.pools.find(p=>p.id===option.poolId)?.slots.find(s=>s.id===slotId),newBase=next.pools.find(p=>p.id===current!.poolId)?.slots.find(s=>s.id===slotId);if(!current!.slotIds.includes(slotId)||!base||!newBase||base.start!==newBase.start||base.end!==newBase.end||JSON.stringify(source(old,option,fare,slotId))!==JSON.stringify(source(next,current!,after,slotId)))changes.push({optionId:option.id,fareId:fare.id,slotId});}
  }
 }return changes;
}
export function fareModelGuard(changes:Change[],productId:string,from:string){return changes.length?{sql:`AND NOT EXISTS(SELECT 1 FROM bookings b,json_each(?) change WHERE b.product_id=? AND b.service_date>=? AND b.status IN ('REQUESTED','CONFIRMED') AND json_extract(b.snapshot,'$.selection.optionId')=json_extract(change.value,'$.optionId') AND (json_extract(change.value,'$.slotId') IS NULL OR json_extract(b.snapshot,'$.selection.slotId')=json_extract(change.value,'$.slotId')) AND (json_extract(change.value,'$.fareId') IS NULL OR EXISTS(SELECT 1 FROM json_each(b.snapshot,'$.selection.fares') f WHERE json_extract(f.value,'$.id')=json_extract(change.value,'$.fareId'))))`,args:[JSON.stringify(changes),productId,from]}:{sql:'',args:[] as any[]};}
