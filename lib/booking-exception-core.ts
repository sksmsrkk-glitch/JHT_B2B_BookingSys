import {IntakeValidationError,normalizeSnapshotBookingAnswers,validateAnswerSelection} from './booking-requirements';
export const exceptionKinds=['INFO','BELOW_COST','INVENTORY','MODIFIED','UNASSIGNED','SERVICE_SYNC','NO_SHOW'] as const;
export type ExceptionKind=typeof exceptionKinds[number];
export type ExceptionState='ISSUE'|'CLEAR'|'UNKNOWN'|'NOT_APPLICABLE';
export type ExceptionCheck={state:ExceptionState;code:string;evidence?:Record<string,number|string|boolean>};
export type ExceptionCapabilities={finance:boolean;inventory:boolean;dispatch:boolean};
const check=(state:ExceptionState,code:string,evidence?:ExceptionCheck['evidence']):ExceptionCheck=>({state,code,...(evidence?{evidence}:{})});
const active=(b:any)=>['REQUESTED','CONFIRMED'].includes(b.status);
const integer=(v:any)=>Number.isSafeInteger(v)&&v>=0;
const key=(...v:any[])=>JSON.stringify(v);
function peak(rows:any[],start:number,end:number){const changes=new Map<number,number>();for(const a of rows){if(!integer(a.quantity)||!integer(a.start_minute)||!integer(a.end_minute)||a.end_minute<=a.start_minute)throw Error('INVALID_STOCK');if(a.start_minute>=end||a.end_minute<=start)continue;const s=Math.max(start,a.start_minute),e=Math.min(end,a.end_minute);changes.set(s,(changes.get(s)??0)+a.quantity);changes.set(e,(changes.get(e)??0)-a.quantity);}let n=0,max=0;for(const [,delta]of [...changes].sort((a,b)=>a[0]-b[0])){n+=delta;if(!Number.isSafeInteger(n))throw Error('INVALID_STOCK');max=Math.max(max,n);}return max;}
export function exceptionInventoryContext(facts:{allocations:any[];poolDays:any[];optionDays:any[];addonDays:any[];classicDays:any[]}){
 const groups=new Map<string,any[]>(),own=new Map<string,any[]>();for(const a of facts.allocations){const k=key(a.product_id,a.pool_id,a.date),g=groups.get(k),o=own.get(a.booking_id);if(g)g.push(a);else groups.set(k,[a]);if(o)o.push(a);else own.set(a.booking_id,[a]);}
 const pools=new Map(facts.poolDays.map(r=>[key(r.product_id,r.pool_id,r.date),r])),options=new Map(facts.optionDays.map(r=>[key(r.product_id,r.option_id,r.slot_id,r.date),r])),addons=new Map(facts.addonDays.map(r=>[key(r.product_id,r.addon_id,r.date),r])),classic=new Map(facts.classicDays.map(r=>[key(r.product_id,r.date),r]));
 return {groups,own,pools,options,addons,classic};
}
export function inventoryException(b:any,s:any,c:ReturnType<typeof exceptionInventoryContext>):ExceptionCheck{
 if(!active(b))return check('NOT_APPLICABLE','NOT_ACTIVE');
 if(!Array.isArray(s.addOns??[])||!integer(s.quantity)||s.quantity<1)return check('UNKNOWN','INVALID_STOCK');
 const own=c.own.get(b.id)??[],expected=[...(s.stock?[{...s.stock,quantity:s.stock.quantity}]:[]),...(s.addOns??[]).filter((a:any)=>a.stock).map((a:any)=>({...a.stock,quantity:a.quantity}))];
 if(expected.length!==own.length||expected.some((x:any)=>!own.some(a=>a.product_id===b.product_id&&a.date===b.service_date&&a.pool_id===x.poolId&&a.option_id===x.optionId&&a.slot_id===x.slotId&&a.start_minute===x.startMinute&&a.end_minute===x.endMinute&&a.quantity===x.quantity)))return check('ISSUE','STOCK_MISMATCH');
 try{
  if(!s.stock){const d=c.classic.get(key(b.product_id,b.service_date));if(!d||d.capacity===null)return check('ISSUE','CAPACITY_MISSING');if(!integer(d.capacity)||!integer(d.used)||d.invalid>0)return check('UNKNOWN','INVALID_STOCK');if(d.blackout)return check('ISSUE','BLACKOUT');if(d.used>d.capacity)return check('ISSUE','OVER_CAPACITY',{capacity:d.capacity,used:d.used});}
  for(const a of own){const group=key(a.product_id,a.pool_id,a.date),d=c.pools.get(group);if(!d)return check('ISSUE','CAPACITY_MISSING');if(d.blackout)return check('ISSUE','BLACKOUT');const used=peak(c.groups.get(group)??[],a.start_minute,a.end_minute);if(!integer(d.capacity))return check('UNKNOWN','INVALID_STOCK');if(used>d.capacity)return check('ISSUE','OVER_CAPACITY',{capacity:d.capacity,used});
   if(!a.option_id.startsWith('addon:')){const o=c.options.get(key(a.product_id,a.option_id,a.slot_id,a.date));if(!o)return check('ISSUE','CAPACITY_MISSING');if(o.blackout)return check('ISSUE','BLACKOUT');const optionUsed=(c.groups.get(group)??[]).filter(x=>x.option_id===a.option_id&&x.slot_id===a.slot_id).reduce((n,x)=>n+x.quantity,0);if(o.quota!==null&&(!integer(o.quota)||!integer(optionUsed)))return check('UNKNOWN','INVALID_STOCK');if(o.quota!==null&&optionUsed>o.quota)return check('ISSUE','OVER_QUOTA',{capacity:o.quota,used:optionUsed});}
  }
  for(const a of s.addOns??[]){const d=c.addons.get(key(b.product_id,a.id,b.service_date));if(!d)return check('ISSUE','CAPACITY_MISSING');if(d.blackout)return check('ISSUE','BLACKOUT');}
  return check('CLEAR','WITHIN_CAPACITY');
 }catch{return check('UNKNOWN','INVALID_STOCK');}
}
export function evaluateBookingExceptions(b:any,cap:ExceptionCapabilities,inventory?:ReturnType<typeof exceptionInventoryContext>){
 const checks:Partial<Record<ExceptionKind,ExceptionCheck>>={};let s:any;try{s=JSON.parse(b.snapshot);if(!s||typeof s!=='object'||Array.isArray(s))throw Error();}catch{s=null;}
 if(!active(b))checks.INFO=check('NOT_APPLICABLE','NOT_ACTIVE');else if(!s)checks.INFO=check('UNKNOWN','SNAPSHOT_INVALID');else if(typeof b.contact_name!=='string'||!b.contact_name.trim()||typeof b.contact_email!=='string'||!/^\S+@\S+\.\S+$/.test(b.contact_email))checks.INFO=check('ISSUE','CONTACT_INVALID');else if(!Object.hasOwn(s,'bookingRequirements')&&!s.selection?.pickupSettings)checks.INFO=check('UNKNOWN','LEGACY_REQUIREMENTS');else try{validateAnswerSelection(normalizeSnapshotBookingAnswers(s.bookingAnswers,s,b.travelers,b.service_date),s);checks.INFO=check('CLEAR','INTAKE_VALID');}catch(e){checks.INFO=e instanceof IntakeValidationError?check('ISSUE','INTAKE_INVALID',{issues:e.issues.length}):check('UNKNOWN','REQUIREMENTS_INVALID');}
 if(cap.finance){checks.BELOW_COST=b.status!=='CONFIRMED'?check('NOT_APPLICABLE','NOT_CONFIRMED'):!b.cost_ready||b.finance_review||b.currency!=='KRW'?check('UNKNOWN','COST_UNREVIEWED'):!integer(b.current_charge)||!integer(b.supplier_cost)?check('UNKNOWN','COST_UNREVIEWED'):check(b.current_charge<b.supplier_cost?'ISSUE':'CLEAR',b.current_charge<b.supplier_cost?'BELOW_COST':'COST_COVERED',{chargeKrw:b.current_charge,costKrw:b.supplier_cost});}
 if(cap.inventory)checks.INVENTORY=s&&inventory?inventoryException(b,s,inventory):check('UNKNOWN','SNAPSHOT_INVALID');
 checks.MODIFIED=check(b.open_change||b.amendments?'ISSUE':'CLEAR',b.open_change?'CHANGE_PENDING':b.amendments?'AMENDED':'NO_CHANGE',{amendments:b.amendments,openRequests:b.open_change});
 if(cap.dispatch){const closed=['COMPLETED','NO_SHOW'].includes(b.fulfillment_state)&&b.fulfillment_version===b.status_version;checks.UNASSIGNED=b.status!=='CONFIRMED'||closed||s?.operations?.policy?.transfer==='NONE'?check('NOT_APPLICABLE','ASSIGNMENT_NOT_REQUIRED'):b.assignment_status==='ASSIGNED'?check('CLEAR','ASSIGNED'):check('ISSUE','ASSIGNMENT_MISSING');}
 checks.SERVICE_SYNC=active(b)?check('UNKNOWN','SYNC_UNCONNECTED'):check('NOT_APPLICABLE','NOT_ACTIVE');
 checks.NO_SHOW=b.fulfillment_state==='NO_SHOW'?b.fulfillment_version===b.status_version?check('ISSUE','NO_SHOW'):check('UNKNOWN','OUTCOME_STALE'):check('CLEAR','NO_NO_SHOW');
 return {id:b.id,reference:b.reference,productTitle:b.product_title,serviceDate:b.service_date,status:b.status,bookingVersion:b.status_version,agencyName:b.agency_name??'',operatorName:b.operator_name??'',checks};
}
