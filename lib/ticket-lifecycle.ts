import {prepareSupplierPackageTransitions} from './supplier-package-lifecycle';
import {env} from 'cloudflare:workers';
import {AppError,digest} from './booking-logic';
import {emptyTicketCounts,freezeOperations,totalTickets,type TicketCategory,type TicketCounts} from './package-operations';
import type {Issuer} from './document-types';
export const ticketDb=()=>{if(!env.DB)throw new AppError('데이터베이스 연결이 필요합니다.',503);return env.DB};
export type TicketTransition={booking:any;version:number;targetStatus:string;eventId?:string;conditionalCreate?:boolean;issuer?:Issuer;actor:string;reason:string;requestKey?:string;fingerprint?:string;reissue?:boolean;seats?:string[]};
const eligible="b.status=json_extract(p.value,'$.targetStatus') AND b.status_version=json_extract(p.value,'$.version') AND (json_extract(p.value,'$.eventId')='' OR EXISTS(SELECT 1 FROM booking_status_events e WHERE e.id=json_extract(p.value,'$.eventId') AND e.booking_id=b.id))";
const from=" FROM json_each(?) p JOIN bookings b ON b.id=json_extract(p.value,'$.bookingId') WHERE "+eligible;
const codeValue=()=> 'JHTR-'+Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
export function ticketSeats(v:unknown,count:number){if(v===undefined)return [] as string[];if(!Array.isArray(v)||v.length!==0&&v.length!==count||v.some(s=>typeof s!=='string'||s.length>60||/[\u0000-\u001f\u007f]/.test(s)))throw new AppError('좌석 안내는 여행자 수와 같은 개수 또는 빈 목록으로 입력해 주세요.');return v.map(s=>s.trim().normalize('NFC'))}

// Returned statements join the caller's booking transition transaction. One
// set-based insert per table also covers a multi-item order without N*PAX writes.
async function prepareSystemTicketTransitions(transitions:TicketTransition[]):Promise<D1PreparedStatement[]>{
 if(!transitions.length)return [];
 const ids=transitions.map(t=>t.booking.id);if(new Set(ids).size!==ids.length||ids.length>20)throw new AppError('티켓 발행 예약 구성을 확인해 주세요.');
 const old=(await ticketDb().prepare("SELECT j.value AS booking_id,s.revision,s.current_set_id,s.total_count,s.used_count,(SELECT COALESCE(MAX(edition),0) FROM ticket_sets t WHERE t.booking_id=j.value) AS last_edition FROM json_each(?) j LEFT JOIN booking_ticket_states s ON s.booking_id=j.value").bind(JSON.stringify(ids)).all<any>()).results;
 const plans:any[]=[],now=Date.now();
 for(const t of transitions){
  const b=t.booking,snapshot=typeof b.snapshot==='string'?JSON.parse(b.snapshot):b.snapshot,state=old.find(s=>s.booking_id===b.id),policy=snapshot.operations?.policy;
  const operations=t.targetStatus==='CONFIRMED'&&policy?.voucherSource==='SYSTEM'?freezeOperations(policy,{...snapshot,serviceDate:b.service_date,travelers:b.travelers}):undefined;
  if(operations&&JSON.stringify(operations)!==JSON.stringify(snapshot.operations))throw new AppError('예약에 보존된 패키지 운영 조건을 확인해 주세요.',409);
  if(!operations&&!state?.current_set_id)continue;
  if(state?.used_count)throw new AppError('검표된 이용 내역을 먼저 정정해야 티켓 변경·취소를 처리할 수 있습니다.',409);
  if(operations&&operations.validUntil<=now)throw new AppError('검표 유효기간이 지난 예약은 티켓을 발행할 수 없습니다.',409);
  if(operations&&!t.issuer)throw new AppError('티켓 발행사 정보를 확인해 주세요.',503);
  const revision=(state?.revision??0)+1,setId=operations?crypto.randomUUID():'',edition=(state?.last_edition??0)+1,codes:any[]=[],seats=ticketSeats(t.seats,b.travelers);
  if(operations){
   const groups:TicketCounts[]=operations.policy.redeemMethod==='ORDER'?[operations.counts]:(Object.keys(operations.counts) as TicketCategory[]).flatMap(k=>Array.from({length:operations.counts[k]},()=>({...emptyTicketCounts(),[k]:1})));
   for(const [i,counts]of groups.entries()){const value=codeValue();codes.push({id:crypto.randomUUID(),setId,bookingId:b.id,hash:await digest(value),value,ordinal:i+1,counts,used:emptyTicketCounts(),validFrom:operations.validFrom,validUntil:operations.validUntil,seats:operations.policy.redeemMethod==='ORDER'?seats:seats[i]?[seats[i]]:[],createdAt:now})}
  }
  const document=operations?{schema:1,bookingId:b.id,bookingVersion:t.version,reference:b.reference,productId:b.product_id,productTitle:b.product_title,serviceDate:b.service_date,travelers:b.travelers,quantity:snapshot.quantity,selection:snapshot.selection??null,partner:snapshot.partner??null,operations,issuer:t.issuer,issuedAt:now}:null;
  const sourceFingerprint=operations?await digest({document,codes:codes.map(c=>({id:c.id,hash:c.hash,ordinal:c.ordinal,counts:c.counts,seats:c.seats}))}):'';
  const operation=operations?(t.reissue||state?.current_set_id?'REISSUE':'ISSUE'):'VOID',eventId=crypto.randomUUID(),requestKey=t.requestKey??'workflow:'+(t.eventId||eventId),fingerprint=t.fingerprint??await digest({bookingId:b.id,bookingVersion:t.version,operation,sourceFingerprint});
  plans.push({bookingId:b.id,version:t.version,targetStatus:t.targetStatus,eventId:t.eventId??'',requiresBooking:!t.eventId&&!t.conditionalCreate,reissueOnly:!!t.reissue,oldRevision:state?.revision??0,oldSetId:state?.current_set_id??'',revision,setId,edition,document,documentId:crypto.randomUUID(),sourceFingerprint,codes,total:operations?totalTickets(operations.counts):0,validUntil:operations?.validUntil??0,actor:t.actor,reason:t.reason,operation,auditId:eventId,requestKey,fingerprint,createdAt:now});
 }
 if(!plans.length)return [];
 const json=JSON.stringify(plans),marker=crypto.randomUUID();
 const invalid="NOT EXISTS(SELECT 1 FROM json_each(?) p LEFT JOIN bookings b ON b.id=json_extract(p.value,'$.bookingId') WHERE (json_extract(p.value,'$.requiresBooking')=1 AND b.id IS NULL) OR (b.id IS NOT NULL AND (json_extract(p.value,'$.eventId')='' OR EXISTS(SELECT 1 FROM booking_status_events e WHERE e.id=json_extract(p.value,'$.eventId') AND e.booking_id=b.id)) AND (b.status<>json_extract(p.value,'$.targetStatus') OR b.status_version<>json_extract(p.value,'$.version') OR COALESCE((SELECT revision FROM booking_ticket_states s WHERE s.booking_id=b.id),0)<>json_extract(p.value,'$.oldRevision') OR COALESCE((SELECT used_count FROM booking_ticket_states s WHERE s.booking_id=b.id),0)<>0 OR EXISTS(SELECT 1 FROM ticket_codes active_used WHERE active_used.booking_id=b.id AND active_used.status='ACTIVE' AND (json_extract(active_used.used,'$.ADULT')+json_extract(active_used.used,'$.CHILD')+json_extract(active_used.used,'$.INFANT'))>0) OR (json_extract(p.value,'$.reissueOnly')=1 AND (EXISTS(SELECT 1 FROM booking_fulfillments f WHERE f.booking_id=b.id AND f.state IN ('COMPLETED','NO_SHOW')) OR EXISTS(SELECT 1 FROM cancellation_requests r WHERE r.booking_id=b.id AND r.status IN ('PENDING','AWAITING_CONSENT','CONSENTED')) OR EXISTS(SELECT 1 FROM change_requests r WHERE r.booking_id=b.id AND r.status IN ('PENDING','AWAITING_CONSENT','CONSENTED')))) OR (json_extract(p.value,'$.setId')<>'' AND CAST((julianday('now')-2440587.5)*86400000 AS INTEGER)>=json_extract(p.value,'$.validUntil')))))";
 const oldSets='SELECT json_extract(p.value,\'$.oldSetId\')'+from;
 return [
  ticketDb().prepare('INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN '+invalid+' THEN 1 ELSE 0 END').bind(marker,json),
  ticketDb().prepare("UPDATE ticket_documents SET status='VOID',revision=revision+1,lease_token='',lease_until=0,updated_at=? WHERE set_id IN("+oldSets+") AND status<>'VOID'").bind(now,json),
  ticketDb().prepare("UPDATE ticket_codes SET status='VOID',revision=revision+1 WHERE set_id IN("+oldSets+") AND status='ACTIVE'").bind(json),
  ticketDb().prepare("UPDATE ticket_sets SET status='VOID',voided_at=?,void_reason=? WHERE id IN("+oldSets+") AND status='ACTIVE'").bind(now,'예약 조건 또는 티켓 차수 변경',json),
  ticketDb().prepare("INSERT INTO ticket_sets(id,booking_id,booking_version,edition,status,document,fingerprint,created_at,voided_at,void_reason) SELECT json_extract(p.value,'$.setId'),b.id,json_extract(p.value,'$.version'),json_extract(p.value,'$.edition'),'ACTIVE',json_extract(p.value,'$.document'),json_extract(p.value,'$.sourceFingerprint'),json_extract(p.value,'$.createdAt'),0,''"+from+" AND json_extract(p.value,'$.setId')<>''").bind(json),
  ticketDb().prepare("INSERT INTO ticket_documents(id,set_id,locale,status,revision,object_key,sha256,bytes,lease_token,lease_until,attempts,error,created_at,updated_at) SELECT json_extract(p.value,'$.documentId'),json_extract(p.value,'$.setId'),'en','PENDING',1,'','',0,'',0,0,'',json_extract(p.value,'$.createdAt'),json_extract(p.value,'$.createdAt')"+from+" AND json_extract(p.value,'$.setId')<>''").bind(json),
  ticketDb().prepare("INSERT INTO ticket_codes(id,set_id,booking_id,code_hash,code_value,ordinal,counts,used,revision,valid_from,valid_until,status,seats,created_at) SELECT json_extract(c.value,'$.id'),json_extract(c.value,'$.setId'),b.id,json_extract(c.value,'$.hash'),json_extract(c.value,'$.value'),json_extract(c.value,'$.ordinal'),json_extract(c.value,'$.counts'),json_extract(c.value,'$.used'),1,json_extract(c.value,'$.validFrom'),json_extract(c.value,'$.validUntil'),'ACTIVE',json_extract(c.value,'$.seats'),json_extract(c.value,'$.createdAt') FROM json_each(?) p JOIN json_each(p.value,'$.codes') c JOIN bookings b ON b.id=json_extract(p.value,'$.bookingId') WHERE "+eligible).bind(json),
  ticketDb().prepare("INSERT INTO booking_ticket_states(booking_id,revision,booking_version,current_set_id,total_count,used_count,updated_at) SELECT b.id,json_extract(p.value,'$.revision'),json_extract(p.value,'$.version'),json_extract(p.value,'$.setId'),json_extract(p.value,'$.total'),0,json_extract(p.value,'$.createdAt')"+from+' ON CONFLICT(booking_id) DO UPDATE SET revision=excluded.revision,booking_version=excluded.booking_version,current_set_id=excluded.current_set_id,total_count=excluded.total_count,used_count=0,updated_at=excluded.updated_at').bind(json),
  ticketDb().prepare("INSERT INTO ticket_events(id,booking_id,set_id,code_id,revision,operation,actor,request_key,fingerprint,reason,document,reverses_id,created_at) SELECT json_extract(p.value,'$.auditId'),b.id,json_extract(p.value,'$.setId'),'',json_extract(p.value,'$.revision'),json_extract(p.value,'$.operation'),json_extract(p.value,'$.actor'),json_extract(p.value,'$.requestKey'),json_extract(p.value,'$.fingerprint'),json_extract(p.value,'$.reason'),json_object('bookingVersion',json_extract(p.value,'$.version'),'beforeSetId',json_extract(p.value,'$.oldSetId'),'setId',json_extract(p.value,'$.setId'),'total',json_extract(p.value,'$.total'),'sourceFingerprint',json_extract(p.value,'$.sourceFingerprint')),NULL,json_extract(p.value,'$.createdAt')"+from).bind(json),
  ticketDb().prepare('DELETE FROM mutation_guards WHERE id=?').bind(marker)
 ];
}

export async function prepareTicketTransitions(transitions:TicketTransition[]):Promise<D1PreparedStatement[]>{return [...await prepareSystemTicketTransitions(transitions),...await prepareSupplierPackageTransitions(transitions)]}
