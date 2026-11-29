export type CatalogTagGroup={id:string;name:string;sort:number;public:boolean;status:'ACTIVE'|'ARCHIVED'};
export type CatalogTag={id:string;groupId:string;parentId:string;name:string;sort:number;status:'ACTIVE'|'ARCHIVED';path:{id:string;name:string}[];effectiveActive:boolean};
export type CatalogTaxonomy={groups:CatalogTagGroup[];tags:CatalogTag[]};
export type CatalogTagPath={groupId:string;groupName:string;tagId:string;packageId:string;path:{id:string;name:string}[];public:boolean};
export const emptyTaxonomy=():CatalogTaxonomy=>({groups:[],tags:[]});
const text=(v:any,max:number,label:string)=>{if(typeof v!=='string'||!v.trim()||v.length>max||/[\u0000-\u001f\u007f]/.test(v))throw Error(label+' 형식·길이를 확인해 주세요.');return v.trim().normalize('NFC')};
export const catalogId=(v:any)=>{if(typeof v!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(v))throw Error('분류 ID 형식을 확인해 주세요.');return v};
export const catalogSort=(v:any=0)=>{if(typeof v!=='number'||!Number.isSafeInteger(v)||Math.abs(v)>1000000)throw Error('표시 순서는 -1,000,000~1,000,000의 정수입니다.');return v};
const status=(v:any)=>{if(!['ACTIVE','ARCHIVED'].includes(v))throw Error('분류 상태를 확인해 주세요.');return v as 'ACTIVE'|'ARCHIVED'};
const order=(a:{sort:number;id:string},b:{sort:number;id:string})=>a.sort-b.sort||(a.id<b.id?-1:a.id>b.id?1:0);
export function normalizeTaxonomy(v:any):CatalogTaxonomy{
 if(!v||!Array.isArray(v.groups)||!Array.isArray(v.tags)||v.groups.length>50||v.tags.length>1000)throw Error('태그 그룹50개·태그1,000개 한도를 확인해 주세요.');
 const groups:CatalogTagGroup[]=v.groups.map((g:any)=>{if(typeof g.public!=='boolean')throw Error('태그 공개 여부를 확인해 주세요.');return{id:catalogId(g.id),name:text(g.name,120,'태그 그룹명'),sort:catalogSort(g.sort),public:g.public,status:status(g.status)}}),tags:CatalogTag[]=v.tags.map((n:any)=>({id:catalogId(n.id),groupId:catalogId(n.groupId),parentId:n.parentId?catalogId(n.parentId):'',name:text(n.name,120,'태그명'),sort:catalogSort(n.sort),status:status(n.status),path:[],effectiveActive:false}));
 if(new Set(groups.map(g=>g.id)).size!==groups.length||new Set(tags.map(t=>t.id)).size!==tags.length)throw Error('태그·그룹 ID가 중복됩니다.');
 const fold=(s:string)=>s.normalize('NFKC').toLocaleLowerCase('und'),names=new Set<string>(),byId=new Map(tags.map(t=>[t.id,t]));for(const g of groups){const k=fold(g.name);if(names.has(k))throw Error('태그 그룹명이 중복됩니다.');names.add(k)}names.clear();
 for(const n of tags){const g=groups.find(g=>g.id===n.groupId);if(!g)throw Error('태그의 그룹을 찾을 수 없습니다.');const seen=new Set<string>(),path:CatalogTag[]=[];let next:CatalogTag|undefined=n;while(next){if(seen.has(next.id))throw Error('태그에 순환 연결이 있습니다.');seen.add(next.id);if(next.groupId!==n.groupId)throw Error('상위 태그는 같은 그룹에 있어야 합니다.');path.unshift(next);if(path.length>6)throw Error('태그는 최대6단계입니다.');if(next.parentId&&!byId.has(next.parentId))throw Error('상위 태그를 찾을 수 없습니다.');next=byId.get(next.parentId)}n.path=path.map(p=>({id:p.id,name:p.name}));n.effectiveActive=g.status==='ACTIVE'&&path.every(p=>p.status==='ACTIVE');const key=n.groupId+'/'+n.parentId+'/'+fold(n.name);if(names.has(key))throw Error('같은 상위 분류의 태그명이 중복됩니다.');names.add(key)}
 groups.sort(order);const walk=(groupId:string,parentId=''):CatalogTag[]=>tags.filter(t=>t.groupId===groupId&&t.parentId===parentId).sort(order).flatMap(t=>[t,...walk(groupId,t.id)]);const result={groups,tags:groups.flatMap(g=>walk(g.id))};if(new TextEncoder().encode(JSON.stringify(result)).length>1500000)throw Error('태그 구조가1.5MB를 초과합니다.');return result;
}
export function selectedClassification(p:{classification?:CatalogTagPath[]},packageId=''){return(p.classification??[]).filter(t=>!t.packageId||t.packageId===packageId)}
export function productOrder<T extends{id:string;sortOrder?:number}>(a:T,b:T){return(a.sortOrder??0)-(b.sortOrder??0)||(a.id<b.id?-1:a.id>b.id?1:0)}

export function publicClassification(p:{classification?:CatalogTagPath[];sellingModel?:{enabled:boolean;packages:{id:string;enabled:boolean}[]}}){const active=new Set(p.sellingModel?.enabled?p.sellingModel.packages.filter(k=>k.enabled).map(k=>k.id):[]);return(p.classification??[]).filter(t=>t.public&&(!t.packageId||active.has(t.packageId)))}

export function taxonomyClassifier(graph:CatalogTaxonomy){const nodes=new Map(graph.tags.map(t=>[t.id,t])),groups=new Map(graph.groups.map(g=>[g.id,g])),rank=new Map(graph.tags.map((t,i)=>[t.id,i]));return(links:{tagId:string;packageId:string}[]):CatalogTagPath[]=>links.flatMap(l=>{const t=nodes.get(l.tagId),g=t&&groups.get(t.groupId);return t?.effectiveActive&&g?[{groupId:g.id,groupName:g.name,tagId:t.id,packageId:l.packageId,path:t.path,public:g.public}]:[]}).sort((a,b)=>(rank.get(a.tagId)??0)-(rank.get(b.tagId)??0)||(a.packageId<b.packageId?-1:a.packageId>b.packageId?1:0))}
