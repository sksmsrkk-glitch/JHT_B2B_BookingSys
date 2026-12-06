import {env} from 'cloudflare:workers';
import {AppError} from './booking-logic';
import {authorizationFor,permits,type StaffAccess} from './staff-access';
import type {PortalUser} from './partners';
import type {Permission} from './permissions';
import {jobKinds,jobStates,jobFilters,jobSearchPattern,selectedJobStates,jobMonitorSchema,type JobKind,type JobMonitorResult,type MonitoredJob} from './job-monitor-core';
const required:Record<JobKind,Permission[]>={DOCUMENT:['documents.read'],ORDER_DOCUMENT:['documents.read'],EMAIL:['documents.read','documents.send'],EXPORT:['bookings.export']};
const pageSize=50,maxCandidates=10000;
// Minimal metadata only: no recipient, body, error text, object key, lease token,
// request key, snapshot, file URL or monetary value enters this projection.
function source(kind:JobKind,exportsAudit:boolean){
 if(kind==='DOCUMENT')return `SELECT 'DOCUMENT' kind,d.id,b.id targetId,COALESCE(b.reference,'') reference,d.status rawStatus,d.issued_at createdAt,d.updated_at updatedAt,d.lease_until leaseUntil,d.attempts attempts,length(d.error)>0 hasError,
 CASE WHEN b.id IS NULL THEN 'VERIFY' WHEN d.status='VOID' OR b.status<>'CONFIRMED' THEN 'CLOSED' WHEN d.confirmation_version<>b.status_version THEN 'STALE' WHEN d.status='GENERATING' AND d.lease_until<=p.now THEN 'LEASE_EXPIRED' WHEN d.status='GENERATING' THEN 'RUNNING' WHEN d.status='PENDING' THEN 'WAITING' WHEN d.status='FAILED' THEN 'FAILED' WHEN d.status='READY' THEN 'DONE' ELSE 'VERIFY' END state FROM booking_documents d LEFT JOIN bookings b ON b.id=d.booking_id CROSS JOIN params p CROSS JOIN authority`;
 if(kind==='ORDER_DOCUMENT')return `SELECT 'ORDER_DOCUMENT' kind,d.id,o.id targetId,COALESCE(o.reference,'') reference,d.status rawStatus,d.issued_at createdAt,d.updated_at updatedAt,d.lease_until leaseUntil,d.attempts attempts,length(d.error)>0 hasError,
 CASE WHEN o.id IS NULL THEN 'VERIFY' WHEN d.status='VOID' OR (d.allow_confirmation=0 AND d.allow_invoice=0) THEN 'CLOSED' WHEN d.status='GENERATING' AND d.lease_until<=p.now THEN 'LEASE_EXPIRED' WHEN d.status='GENERATING' THEN 'RUNNING' WHEN d.status='PENDING' THEN 'WAITING' WHEN d.status='FAILED' THEN 'FAILED' WHEN d.status='READY' THEN 'DONE' ELSE 'VERIFY' END state FROM order_documents d LEFT JOIN orders o ON o.id=d.order_id CROSS JOIN params p CROSS JOIN authority`;
 if(kind==='EMAIL')return `SELECT 'EMAIL' kind,e.id,b.id targetId,COALESCE(b.reference,'') reference,e.status rawStatus,e.created_at createdAt,e.updated_at updatedAt,e.lease_until leaseUntil,0 attempts,length(e.error)>0 hasError,
 CASE WHEN e.status='UNKNOWN' OR (e.status='SENDING' AND e.lease_until<=p.now) THEN 'VERIFY' WHEN e.status='SENT' THEN 'DONE' WHEN e.status='VOID' THEN 'CLOSED' WHEN b.id IS NULL THEN 'VERIFY' WHEN e.status IN ('PENDING','FAILED') AND (b.status<>'CONFIRMED' OR NOT EXISTS(SELECT 1 FROM booking_documents d WHERE d.booking_id=e.booking_id AND d.id=e.document_id AND d.status='READY' AND d.confirmation_version=b.status_version)) THEN 'STALE' WHEN e.status='SENDING' THEN 'RUNNING' WHEN e.status='PENDING' THEN 'WAITING' WHEN e.status='FAILED' THEN 'FAILED' ELSE 'VERIFY' END state FROM booking_emails e LEFT JOIN bookings b ON b.id=e.booking_id CROSS JOIN params p CROSS JOIN authority`;
 return `SELECT 'EXPORT' kind,e.id,e.id targetId,'' reference,e.status rawStatus,e.created_at createdAt,e.updated_at updatedAt,e.lease_until leaseUntil,e.attempts attempts,length(e.error)>0 hasError,
 CASE WHEN e.expires_at<=p.now THEN 'CLOSED' WHEN e.status='READY' THEN 'DONE' WHEN e.status='RUNNING' AND e.lease_until<=p.now THEN 'LEASE_EXPIRED' WHEN e.status='RUNNING' THEN 'RUNNING' WHEN e.status='QUEUED' THEN 'WAITING' WHEN e.status='FAILED' THEN 'FAILED' ELSE 'VERIFY' END state FROM booking_exports e CROSS JOIN params p CROSS JOIN authority WHERE `+(exportsAudit?'1=1':'e.owner_id=p.subject');
}
export async function jobMonitor(params:URLSearchParams,user:PortalUser,access:StaffAccess):Promise<JobMonitorResult>{
 if(!env.DB)throw new AppError('데이터베이스 연결이 필요합니다.',503);
 if(!access.internal||!permits(access,'operations.read')||!permits(access,'bookings.read'))throw new AppError('JM_PERMISSION',403);
 const filters=jobFilters(params),allowedKinds=jobKinds.filter(k=>required[k].every(p=>permits(access,p))),kinds=filters.kind==='ALL'?allowedKinds:allowedKinds.filter(k=>k===filters.kind);
 if(filters.kind!=='ALL'&&!kinds.length)throw new AppError('JM_PERMISSION',403);
 const audit=kinds.includes('EXPORT')&&permits(access,'exports.audit'),permissions:Permission[]=[...new Set<Permission>(['operations.read','bookings.read',...kinds.flatMap(k=>required[k]),...(audit?['exports.audit' as const]:[])])],guard=authorizationFor(access,user.userId,permissions),now=Date.now();
 const emptyCounts=()=>Object.fromEntries(jobStates.map(s=>[s,0])) as JobMonitorResult['counts'];
 const assertCurrent=async()=>{if(!await env.DB!.prepare('SELECT 1 allowed WHERE '+guard.sql).bind(...guard.args).first())throw new AppError('JM_PERMISSION',403);};
 if(!kinds.length){await assertCurrent();return {schema:jobMonitorSchema,viewerSubject:user.userId,asOf:now,filters,allowedKinds,rows:[],counts:emptyCounts(),total:0,page:filters.page,pageSize,totalPages:0,maxCandidates};}
 const from=filters.from?Date.parse(filters.from+'T00:00:00+09:00'):null,to=filters.to?Date.parse(filters.to+'T23:59:59.999+09:00'):null;
 const prefix=`WITH params AS(SELECT ? now,? subject,? startAt,? endAt,? query,? pattern,? states),authority AS(SELECT 1 WHERE ${guard.sql}),jobs AS(${kinds.map(k=>source(k,audit)).join(' UNION ALL ')}),filtered AS(SELECT j.* FROM jobs j CROSS JOIN params p WHERE (p.startAt IS NULL OR j.updatedAt BETWEEN p.startAt AND p.endAt) AND (p.query='' OR j.id LIKE p.pattern ESCAPE '\\' OR j.reference LIKE p.pattern ESCAPE '\\') AND j.state IN(SELECT value FROM json_each(p.states)) LIMIT 10001) `;
 const args=[now,user.userId,from,to,filters.q,jobSearchPattern(filters.q),JSON.stringify(selectedJobStates(filters.state)),...guard.args];
 const result=await env.DB.batch<any>([
  env.DB.prepare(prefix+'SELECT state,COUNT(*) count FROM filtered GROUP BY state').bind(...args),
  env.DB.prepare(prefix+'SELECT kind,id,targetId,reference,CASE WHEN rawStatus IN(\'PENDING\',\'GENERATING\',\'READY\',\'FAILED\',\'VOID\',\'SENDING\',\'SENT\',\'UNKNOWN\',\'QUEUED\',\'RUNNING\') THEN rawStatus ELSE \'UNRECOGNIZED\' END sourceStatus,state,createdAt,updatedAt,leaseUntil,attempts,hasError FROM filtered ORDER BY updatedAt DESC,kind,id LIMIT ? OFFSET ?').bind(...args,pageSize,(filters.page-1)*pageSize)
 ]);
 await assertCurrent();const counts=emptyCounts();for(const row of result[0].results){if(!jobStates.includes(row.state)||!Number.isSafeInteger(row.count)||row.count<0)throw new AppError('JM_LIMIT',413);counts[row.state as keyof typeof counts]=row.count;}
 const total=Object.values(counts).reduce((a,b)=>a+b,0);if(total>maxCandidates)throw new AppError('JM_LIMIT',413);
 const rows=result[1].results.map((r:any)=>{if(typeof r.id!=='string'||r.id.length>160||typeof r.reference!=='string'||r.reference.length>160||r.targetId!==null&&(typeof r.targetId!=='string'||r.targetId.length>160)||['createdAt','updatedAt','leaseUntil','attempts'].some(k=>!Number.isSafeInteger(r[k])||r[k]<0))throw new AppError('JM_LIMIT',413);return {...r,hasError:!!r.hasError} as MonitoredJob;});
 return {schema:jobMonitorSchema,viewerSubject:user.userId,asOf:now,filters,allowedKinds,rows,counts,total,page:filters.page,pageSize,totalPages:Math.ceil(total/pageSize),maxCandidates};
}
