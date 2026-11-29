import {env} from 'cloudflare:workers';
import {AppError,digest} from './booking-logic';
import {authorizedBatch,type AuthorizationGuard} from './authorization-transaction';
import {normalizePhysicalResource,normalizeResourceReservation,assertResourceCapacity,resourceId,resourceVersion} from './dispatch-resource-logic';
import type {PortalUser} from './partners';
const db=()=>{if(!env.DB)throw new AppError('Database unavailable.',503);return env.DB;};
const view=(r:any)=>r?{id:r.id??r.booking_id,revision:r.revision,bookingVersion:r.booking_version,status:r.status,document:JSON.parse(r.document),updatedAt:r.updated_at}:null;
const booking=async(id:string)=>{const b=await db().prepare('SELECT id,reference,status,status_version,service_date,travelers,snapshot FROM bookings WHERE id=?').bind(id).first<any>();if(!b)throw new AppError('Booking not found.',404);return b;};
export async function physicalResourceList(params:URLSearchParams){
 const id=params.get('id'),page=Number(params.get('page')||1),q=params.get('q')||'';if(!Number.isSafeInteger(page)||page<1||page>10000||q.length>100)throw new AppError('Check the resource search.');
 if(id){resourceId(id);const r=await db().prepare('SELECT * FROM physical_resources WHERE id=?').bind(id).first<any>();if(!r)throw new AppError('Resource not found.',404);const [holds,events]=await db().batch<any>([db().prepare('SELECT h.booking_id,h.busy_start,h.busy_end,b.reference,b.status FROM physical_holds h JOIN bookings b ON b.id=h.booking_id WHERE h.resource_id=? AND h.busy_end>? ORDER BY h.busy_start LIMIT 101').bind(id,Date.now()),db().prepare('SELECT operation,actor,reason,before_json,after_json,created_at FROM physical_events WHERE target_id=? AND operation=\'save-resource\' ORDER BY created_at DESC,id DESC LIMIT 50').bind(id)]);return {resource:view(r),holds:holds.results.slice(0,100),hasMoreHolds:holds.results.length>100,history:events.results.map(e=>({...e,before:JSON.parse(e.before_json),after:JSON.parse(e.after_json),before_json:undefined,after_json:undefined}))};}
 const where="json_extract(document,'$.name') LIKE ? OR json_extract(document,'$.plate') LIKE ?",[count,rows]=await db().batch<any>([db().prepare('SELECT COUNT(*) AS total FROM physical_resources WHERE '+where).bind('%'+q+'%','%'+q+'%'),db().prepare('SELECT * FROM physical_resources WHERE '+where+' ORDER BY updated_at DESC,id LIMIT 50 OFFSET ?').bind('%'+q+'%','%'+q+'%',(page-1)*50)]);return {resources:rows.results.map(view),total:count.results[0].total,page,pageSize:50};
}
export async function physicalReservationDetail(id:string){
 resourceId(id);const b=await booking(id),[state,history]=await db().batch<any>([db().prepare('SELECT * FROM physical_reservations WHERE booking_id=?').bind(id),db().prepare('SELECT operation,reason,actor,after_json,created_at FROM physical_events WHERE target_id=? AND operation<>\'save-resource\' ORDER BY created_at DESC,id DESC LIMIT 50').bind(id)]);
 return {bookingId:id,bookingVersion:b.status_version,bookingStatus:b.status,reservation:view(state.results[0]),history:history.results.map(e=>({...e,after:JSON.parse(e.after_json),after_json:undefined}))};
}
async function replay(actor:string,key:string,fp:string){const r=await db().prepare('SELECT fingerprint,result FROM physical_events WHERE actor=? AND request_key=?').bind(actor,key).first<any>();if(!r)return null;if(r.fingerprint!==fp)throw new AppError('The same request key has different resource content.',409);return {...JSON.parse(r.result),replayed:true};}
async function applyPhysicalResource(input:any,user:PortalUser,authorization:AuthorizationGuard){
 const op=input.op,key=input.requestKey,reason=input.reason;if(!['save-resource','reserve','release'].includes(op)||typeof key!=='string'||key.length<8||key.length>100||typeof reason!=='string'||reason.trim().length<2||reason.length>500)throw new AppError('Check the resource action, request key and reason.');
 const fp=await digest(input),again=await replay(user.userId,key,fp);if(again)return again;const now=Date.now(),id=op==='save-resource'?(input.id?resourceId(input.id):crypto.randomUUID()):resourceId(input.bookingId),expected=resourceVersion(input.revision),marker=crypto.randomUUID(),statements:D1PreparedStatement[]=[];
 let condition='',args:any[]=[],before:any=null,after:any,result:any;
 if(op==='save-resource'){
  const document=normalizePhysicalResource(input.document),old=await db().prepare('SELECT * FROM physical_resources WHERE id=?').bind(id).first<any>();before=view(old);if((old?.revision??0)!==expected)throw new AppError('Resource version changed. Refresh and review.',409);
  condition='COALESCE((SELECT revision FROM physical_resources WHERE id=?),0)=? AND NOT EXISTS(SELECT 1 FROM physical_holds WHERE resource_id=? AND busy_end>?)';args=[id,expected,id,now];
  if(document.kind==='VEHICLE'){condition+=" AND NOT EXISTS(SELECT 1 FROM physical_resources WHERE id<>? AND json_extract(document,'$.kind')='VEHICLE' AND json_extract(document,'$.plate')=?)";args.push(id,document.plate);}
  if(document.supplierId){condition+=" AND EXISTS(SELECT 1 FROM suppliers WHERE id=? AND status='ACTIVE')";args.push(document.supplierId);}
  after={id,revision:expected+1,document,updatedAt:now};result={resourceId:id,revision:expected+1};
  statements.push(db().prepare('INSERT INTO physical_resources(id,revision,document,updated_at) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,document=excluded.document,updated_at=excluded.updated_at').bind(id,expected+1,JSON.stringify(document),now));
 }else{
  const b=await booking(id),bookingVersion=resourceVersion(input.bookingVersion),old=await db().prepare('SELECT * FROM physical_reservations WHERE booking_id=?').bind(id).first<any>();before=view(old);if((old?.revision??0)!==expected||b.status_version!==bookingVersion)throw new AppError('Booking or resource reservation changed. Refresh and review.',409);
  condition='EXISTS(SELECT 1 FROM bookings WHERE id=? AND status_version=?) AND COALESCE((SELECT revision FROM physical_reservations WHERE booking_id=?),0)=?';args=[id,bookingVersion,id,expected];
  if(op==='release'){if(old?.status!=='ACTIVE')throw new AppError('There is no active resource reservation to release.',409);after={...before,status:'RELEASED',revision:expected+1,updatedAt:now};}
  else{
   if(!['REQUESTED','CONFIRMED'].includes(b.status))throw new AppError('Only active bookings can reserve resources.',409);
   const reservation=normalizeResourceReservation(input.document,b),selected=JSON.stringify(reservation.resources),resources=(await db().prepare("SELECT r.* FROM physical_resources r JOIN json_each(?) j ON r.id=json_extract(j.value,'$.id') AND r.revision=json_extract(j.value,'$.revision')").bind(selected).all<any>()).results;
   if(resources.length!==reservation.resources.length)throw new AppError('Resource version changed. Refresh and review.',409);assertResourceCapacity(reservation,resources.map(r=>JSON.parse(r.document)),b);
   condition+=" AND EXISTS(SELECT 1 FROM bookings WHERE id=? AND status IN('REQUESTED','CONFIRMED')) AND NOT EXISTS(SELECT 1 FROM cancellation_requests WHERE booking_id=? AND status IN('PENDING','AWAITING_CONSENT','CONSENTED')) AND (SELECT COUNT(*) FROM physical_resources r JOIN json_each(?) j ON r.id=json_extract(j.value,'$.id') AND r.revision=json_extract(j.value,'$.revision'))=? AND NOT EXISTS(SELECT 1 FROM physical_holds WHERE resource_id IN(SELECT json_extract(value,'$.id') FROM json_each(?)) AND booking_id<>? AND busy_start<? AND busy_end>?)";
   args.push(id,id,selected,resources.length,selected,id,reservation.busyEnd,reservation.busyStart);
   condition+=" AND NOT EXISTS(SELECT 1 FROM physical_resources r JOIN json_each(?) j ON r.id=json_extract(j.value,'$.id') WHERE COALESCE(json_extract(r.document,'$.supplierId'),'')<>'' AND NOT EXISTS(SELECT 1 FROM suppliers s WHERE s.id=json_extract(r.document,'$.supplierId') AND s.status='ACTIVE'))";args.push(selected);
   after={id,bookingVersion,revision:expected+1,status:'ACTIVE',document:{...reservation,resources:resources.map(r=>view(r))},updatedAt:now};
   statements.push(db().prepare('DELETE FROM physical_holds WHERE booking_id=?').bind(id),db().prepare("INSERT INTO physical_holds(booking_id,resource_id,busy_start,busy_end) SELECT ?,json_extract(value,'$.id'),?,? FROM json_each(?)").bind(id,reservation.busyStart,reservation.busyEnd,selected));
  }
  if(op==='release')statements.push(db().prepare('DELETE FROM physical_holds WHERE booking_id=?').bind(id));
  statements.push(db().prepare('INSERT INTO physical_reservations(booking_id,revision,booking_version,status,document,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(booking_id) DO UPDATE SET revision=excluded.revision,booking_version=excluded.booking_version,status=excluded.status,document=excluded.document,updated_at=excluded.updated_at').bind(id,after.revision,bookingVersion,after.status,JSON.stringify(after.document),now));result={bookingId:id,revision:expected+1,status:after.status};
 }
 const event=db().prepare('INSERT INTO physical_events(id,actor,request_key,fingerprint,operation,target_id,reason,before_json,after_json,result,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),user.userId,key,fp,op,id,reason.trim(),JSON.stringify(before),JSON.stringify(after),JSON.stringify(result),now);
 try{await authorizedBatch(db(),[db().prepare('INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN '+condition+' THEN 1 ELSE 0 END').bind(marker,...args),...statements,event,db().prepare('DELETE FROM mutation_guards WHERE id=?').bind(marker)],authorization);}catch(e){const r=await replay(user.userId,key,fp);if(r)return r;if(e instanceof AppError)throw e;if(String(e).includes('mutation_guard_valid'))throw new AppError('Resource overlap, active reservations or changed booking/resource versions prevented this operation. Refresh and review.',409);throw e;}
 return {...result,replayed:false};
}
export async function editPhysicalResource(input:any,user:PortalUser,authorization:AuthorizationGuard){
 try{return await applyPhysicalResource(input,user,authorization);}catch(error){
  if(typeof input?.requestKey==='string'&&input.requestKey.length>=8&&input.requestKey.length<=100){const previous=await replay(user.userId,input.requestKey,await digest(input));if(previous)return previous;}
  throw error;
 }
}
