import {AppError} from './booking-logic';
export const jobKinds=['DOCUMENT','ORDER_DOCUMENT','EMAIL','EXPORT'] as const;
export type JobKind=typeof jobKinds[number];
export const jobStates=['WAITING','RUNNING','FAILED','LEASE_EXPIRED','VERIFY','STALE','DONE','CLOSED'] as const;
export type JobState=typeof jobStates[number];
export const attentionJobStates:readonly JobState[]=['WAITING','FAILED','LEASE_EXPIRED','VERIFY','STALE'];
export type JobFilters={kind:'ALL'|JobKind;state:'ALL'|'ATTENTION'|JobState;from:string;to:string;q:string;page:number};
const validDate=(v:string)=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number(v.slice(0,4))>0&&Number.isFinite(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
export function jobFilters(params:URLSearchParams):JobFilters{
 const keys=['kind','state','from','to','q','page'];
 if([...params.keys()].some(k=>!keys.includes(k))||keys.some(k=>params.getAll(k).length>1))throw new AppError('JM_FILTER');
 const kind=params.get('kind')??'ALL',state=params.get('state')??'ATTENTION',from=params.get('from')??'',to=params.get('to')??'',q=(params.get('q')??'').trim().normalize('NFC'),page=params.get('page')??'1';
 if(!['ALL',...jobKinds].includes(kind)||!['ALL','ATTENTION',...jobStates].includes(state)||q.length>100||/[\u0000-\u001f\u007f]/.test(q)||!/^\d{1,5}$/.test(page)||Number(page)<1||Number(page)>200||!!from!==!!to||from&&(!validDate(from)||!validDate(to)||to<from||(Date.parse(to)-Date.parse(from))/86400000>=366))throw new AppError('JM_FILTER');
 return {kind:kind as JobFilters['kind'],state:state as JobFilters['state'],from,to,q,page:Number(page)};
}
export const jobSearchPattern=(q:string)=>'%'+q.replace(/[\\%_]/g,'\\$&')+'%';
export function selectedJobStates(state:JobFilters['state']):readonly JobState[]{return state==='ALL'?jobStates:state==='ATTENTION'?attentionJobStates:[state];}
export const jobMonitorSchema='job-monitor-v1';
export type MonitoredJob={kind:JobKind;id:string;targetId:string|null;reference:string;sourceStatus:string;state:JobState;createdAt:number;updatedAt:number;leaseUntil:number;attempts:number;hasError:boolean};
export type JobMonitorResult={schema:typeof jobMonitorSchema;viewerSubject:string;asOf:number;filters:JobFilters;allowedKinds:JobKind[];rows:MonitoredJob[];counts:Record<JobState,number>;total:number;page:number;pageSize:number;totalPages:number;maxCandidates:number};
