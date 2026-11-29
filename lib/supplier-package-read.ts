import {AppError} from './booking-logic';
import {stId} from './supplier-ticket-core';
import {supplierHeldEligibilitySql} from './supplier-ticket-sql';
import {supplierPackageDb,supplierPackageBinding,sameSupplierBinding} from './supplier-package-source';
import {bookingScope,partnerContext,type PortalUser} from './partners';
import {staffAccess,permits} from './staff-access';
const mask=(value:string)=>'••••••'+value.slice(-4);
async function access(id:string,user:PortalUser){
 const database=supplierPackageDb(),staff=await staffAccess(user),global=permits(staff,'supplier-tickets.read'),context=await partnerContext(user);let own=false;
 if(context.kind==='MEMBER'&&context.canBook){const scope=await bookingScope(user);own=!!await database.prepare('SELECT b.id FROM bookings b WHERE b.id=? AND '+scope.sql).bind(id,...scope.args).first()}
 if(!global&&!own)throw new AppError('예약을 찾을 수 없습니다.',404);const booking=await database.prepare('SELECT * FROM bookings WHERE id=?').bind(id).first<any>();if(!booking)throw new AppError('예약을 찾을 수 없습니다.',404);return {staff,own,booking};
}
const allocations=(id:string)=>supplierPackageDb().prepare("SELECT * FROM supplier_ticket_allocations WHERE booking_id=? AND status='ACTIVE' ORDER BY created_at,id").bind(id).all<any>();
const packageState=(id:string)=>supplierPackageDb().prepare('SELECT * FROM booking_supplier_ticket_states WHERE booking_id=?').bind(id).first<any>();
const equalItems=(ids:any,items:any[])=>Array.isArray(ids)&&ids.length===items.length&&new Set(ids).size===ids.length&&items.every(i=>ids.includes(i.id));
export async function readBookingSupplierTickets(value:any,user:PortalUser){
 const id=stId(value),database=supplierPackageDb(),initial=await access(id,user),b=initial.booking,snapshot=JSON.parse(b.snapshot),state=await packageState(id),rows=await allocations(id),stateDocument=state?JSON.parse(state.document):null,result:any[]=[];let binding:any=null;
 if(snapshot.operations?.policy.voucherSource==='PRELOADED'){try{binding=supplierPackageBinding(snapshot,b.product_id,b.travelers)}catch{}}
 let managedIssuedHealthy=false;
 for(const a of rows.results){
  const d=JSON.parse(a.document),items=await database.prepare("SELECT i.*,k.valid_from,k.valid_until,k.document AS batch_document FROM supplier_ticket_items i JOIN supplier_ticket_batches k ON k.id=i.batch_id WHERE i.allocation_id=? AND i.status='ISSUED' ORDER BY i.category,i.id").bind(a.id).all<any>(),consistent=equalItems(d.itemIds,items.results),managed=d.origin==='PACKAGE',bound=managed?!!state&&state.phase==='ISSUED'&&state.allocation_id===a.id&&state.booking_version===b.status_version&&sameSupplierBinding(stateDocument?.binding,binding)&&equalItems(stateDocument?.itemIds,items.results):a.booking_version===b.status_version,current=b.status==='CONFIRMED'&&bound&&consistent;
  if(managed&&current)managedIssuedHealthy=true;
  result.push({id:a.id,templateId:a.template_id,templateName:d.templateName,supplierName:d.supplierName,unit:d.unit,counts:d.counts,current,createdAt:a.created_at,items:current?items.results.map(i=>({id:i.id,category:i.category,validFrom:i.valid_from,validUntil:i.valid_until,timezone:JSON.parse(i.batch_document).timezone,...(initial.own||permits(initial.staff,'supplier-tickets.codes.read')?{code:i.code_value}:{mask:mask(i.code_value)})})):[]});
 }
 let supply:any=null;
 if(snapshot.operations?.policy.voucherSource==='PRELOADED'){
  let phase=state?.phase??'REVIEW',healthy=!!binding&&sameSupplierBinding(stateDocument?.binding,binding)&&state?.booking_version===b.status_version;
  if(phase==='HELD'){
   const held=await database.prepare("SELECT i.id,i.category,CASE WHEN "+supplierHeldEligibilitySql()+" THEN 1 ELSE 0 END AS eligible FROM supplier_ticket_holds h JOIN supplier_ticket_items i ON i.id=h.item_id JOIN supplier_ticket_batches k ON k.id=i.batch_id JOIN supplier_ticket_templates t ON t.id=i.template_id JOIN supplier_resources r ON r.id=t.resource_id JOIN suppliers s ON s.id=r.supplier_id JOIN booking_supplier_ticket_states ps ON ps.booking_id=h.booking_id WHERE h.booking_id=?").bind(id).all<any>();
   healthy=healthy&&b.status==='REQUESTED'&&equalItems(stateDocument?.itemIds,held.results)&&held.results.every(i=>i.eligible===1)&&Object.entries(binding?.counts??{}).every(([category,n])=>held.results.filter(i=>i.category===category).length===n);
   if(!healthy)phase='REVIEW';
  }else if(phase==='ISSUED'){if(!healthy||!managedIssuedHealthy)phase='REVIEW'}else if(phase==='NONE'&&['REQUESTED','CONFIRMED'].includes(b.status))phase='REVIEW';
  supply={phase,revision:state?.revision??0,bookingVersion:state?.booking_version??null,counts:binding?.counts??{},paxCounts:binding?.paxCounts??{},quantity:binding?Object.values(binding.counts).reduce((a:number,n)=>a+Number(n),0):0,unit:binding?.unit??snapshot.operations.policy.redeemMethod,operations:snapshot.operations};
 }
 // Scope, role, booking and supply bindings are all revalidated after reading
 // original credentials; a retired or superseded allocation cannot leak here.
 const fresh=await access(id,user),latestState=await packageState(id),latestRows=await allocations(id);
 if(fresh.booking.status!==b.status||fresh.booking.status_version!==b.status_version||fresh.booking.snapshot!==b.snapshot||JSON.stringify(latestState)!==JSON.stringify(state)||JSON.stringify(latestRows.results)!==JSON.stringify(rows.results))throw new AppError('조회 중 예약 또는 공급사 티켓이 변경되었습니다. 다시 조회해 주세요.',409);
 if(!fresh.own&&!permits(fresh.staff,'supplier-tickets.codes.read'))for(const a of result)for(const item of a.items)if(item.code){item.mask=mask(item.code);delete item.code}
 return {bookingId:id,bookingVersion:b.status_version,packageSupply:supply,allocations:result};
}
