import {env} from 'cloudflare:workers';
import {AppError} from './booking-logic';
import {taxonomySource} from './catalog-organization-source';
const db=()=>{if(!env.DB)throw new AppError('데이터베이스 연결이 필요합니다.',503);return env.DB};
const identifier=(v:unknown)=>{if(typeof v!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(v))throw new AppError('분류 ID를 확인해 주세요.');return v};
export const classificationJoin=' LEFT JOIN booking_classifications bc ON bc.booking_id=b.id AND bc.booking_version=b.status_version ';
export const recordedClassification="COALESCE(json_extract(bc.document,'$.coverage'),'UNRECORDED_LEGACY')<>'UNRECORDED_LEGACY'";
export function bookingTagFilter(params:URLSearchParams){
 const group=params.get('tagGroupId')||'',coverage=params.get('tagCoverage')||'ANY';let path:unknown;try{path=JSON.parse(params.get('tagPath')||'[]')}catch{throw new AppError('태그 경로를 확인해 주세요.')}
 if(!Array.isArray(path)||path.length>6||new Set(path).size!==path.length||!['ANY','RECORDED','UNRECORDED','UNTAGGED'].includes(coverage))throw new AppError('분류 조회 조건을 확인해 주세요.');const ids=path.map(identifier);if(group)identifier(group);if(ids.length&&!group||group&&['UNRECORDED','UNTAGGED'].includes(coverage))throw new AppError('태그 그룹과 분류 기록 조건을 확인해 주세요.');
 const clauses:string[]=[],args:any[]=[];if(coverage==='RECORDED')clauses.push('('+recordedClassification+')');if(coverage==='UNRECORDED')clauses.push('NOT('+recordedClassification+')');if(coverage==='UNTAGGED')clauses.push('('+recordedClassification+") AND COALESCE(json_array_length(bc.document,'$.tags'),0)=0");
 if(group){const parts=["json_extract(t.value,'$.groupId')=?",...ids.map((_,i)=>"json_extract(t.value,'$.path["+i+"].id')=?")];clauses.push("EXISTS(SELECT 1 FROM json_each(bc.document,'$.tags') t WHERE "+parts.join(' AND ')+')');args.push(group,...ids)}
 return{clauses,args,selection:{tagGroupId:group,tagPath:JSON.stringify(ids),tagCoverage:coverage}};
}
export async function bookingTagChoices(includeCurrent:boolean){
 const [current,historic]=await Promise.all([includeCurrent?taxonomySource():Promise.resolve({document:{groups:[],tags:[]}}),db().prepare("SELECT DISTINCT json_extract(t.value,'$.groupId') AS group_id,json_extract(t.value,'$.groupName') AS group_name,json_extract(t.value,'$.path') AS path FROM bookings b JOIN booking_classifications bc ON bc.booking_id=b.id AND bc.booking_version=b.status_version JOIN json_each(bc.document,'$.tags') t ORDER BY group_id,group_name,path LIMIT 10001").all<any>()]);
 if(historic.results.length>10000)throw new AppError('분류 이력 선택 항목이 10,000개를 초과했습니다. 조회 범위 조정이 필요합니다.',413);
 const groups=new Map<string,{id:string;name:string;aliases:string[];current:boolean}>(),paths=new Map<string,{groupId:string;ids:string[];names:string[];current:boolean}>();
 const add=(groupId:string,name:string,path:{id:string;name:string}[],isCurrent:boolean)=>{const old=groups.get(groupId);if(!old)groups.set(groupId,{id:groupId,name,aliases:[],current:isCurrent});else if(name!==old.name&&!old.aliases.includes(name))old.aliases.push(name);if(!Array.isArray(path)||!path.length||path.length>6)throw new AppError('보존된 분류 경로를 확인해 주세요.',503);const ids=path.map(p=>identifier(p.id)),key=JSON.stringify([groupId,ids,path.map(p=>p.name)]);if(!paths.has(key))paths.set(key,{groupId,ids,names:path.map(p=>p.name),current:isCurrent})};
 for(const g of current.document.groups)groups.set(g.id,{id:g.id,name:g.name,aliases:[],current:true});for(const t of current.document.tags){const g=current.document.groups.find(g=>g.id===t.groupId);if(g)add(g.id,g.name,t.path,true)}for(const r of historic.results)add(r.group_id,r.group_name,JSON.parse(r.path),false);
 const result={groups:[...groups.values()].sort((a,b)=>a.name.localeCompare(b.name,'ko')||a.id.localeCompare(b.id)),paths:[...paths.values()],currentDefinitionsIncluded:includeCurrent};if(new TextEncoder().encode(JSON.stringify(result)).length>2000000)throw new AppError('분류 선택 정보가2MB를 초과했습니다. 조회 범위 조정이 필요합니다.',413);return result;
}
