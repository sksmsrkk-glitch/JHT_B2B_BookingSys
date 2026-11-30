import {areaId,normalizeServiceAreas,type ServiceAreaSet,ServiceAreaError} from './service-area-core';
export const areaOperations=['CITY','AREA','AIRPORT','ROUTE','BINDING'] as const;
export type AreaOperation=typeof areaOperations[number];
const collections={CITY:'cities',AREA:'areas',AIRPORT:'airports',ROUTE:'routes',BINDING:'bindings'} as const;
export function canonicalAreaValue(value:any):any{return Array.isArray(value)?value.map(canonicalAreaValue):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonicalAreaValue(value[k])])):value;}
export function areaCommand(input:any){
 const keys=['phase','op','id','productId','optionId','value','revision','stateRevision','reason','requestKey','reviewed','previewHash'];
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!keys.includes(k))||!areaOperations.includes(input.op)||!['PREVIEW','APPLY'].includes(input.phase))throw new ServiceAreaError('AREA_COMMAND_INVALID');
 for(const key of ['revision','stateRevision'])if(!Number.isSafeInteger(input[key])||input[key]<0||input[key]>=Number.MAX_SAFE_INTEGER)throw new ServiceAreaError('AREA_REVISION_INVALID');
 if(typeof input.reason!=='string'||input.reason.trim().length<2||input.reason.length>500||/[\u0000-\u001f\u007f]/.test(input.reason))throw new ServiceAreaError('AREA_REASON_REQUIRED');
 if(!Object.hasOwn(input,'value')||input.value!==null&&(typeof input.value!=='object'||Array.isArray(input.value)))throw new ServiceAreaError('AREA_COMMAND_INVALID');
 const op:AreaOperation=input.op,target=op==='BINDING'?{productId:areaId(input.productId),optionId:input.optionId===''?'':areaId(input.optionId)}:{id:areaId(input.id)};
 if(op==='BINDING'?input.id!==undefined:input.productId!==undefined||input.optionId!==undefined)throw new ServiceAreaError('AREA_COMMAND_INVALID');
 if(input.value!==null&&Object.entries(target).some(([k,v])=>input.value[k]!==v))throw new ServiceAreaError('AREA_COMMAND_TARGET_CHANGED');
 if(input.phase==='APPLY'&&(input.reviewed!==true||typeof input.requestKey!=='string'||!/^[A-Za-z0-9_-]{8,100}$/.test(input.requestKey)||typeof input.previewHash!=='string'||!/^[a-f0-9]{64}$/.test(input.previewHash)))throw new ServiceAreaError('AREA_REVIEW_REQUIRED');
 return {op,target,value:input.value,revision:input.revision as number,stateRevision:input.stateRevision as number,reason:input.reason.trim()};
}
/** Shared by the editor and future CSV review. Validation happens against the complete resulting graph. */
export function planServiceAreaChange(document:ServiceAreaSet,command:ReturnType<typeof areaCommand>){
 const next=structuredClone(document),collection=collections[command.op],match=(v:any)=>Object.entries(command.target).every(([k,w])=>v[k]===w),before=(document[collection] as any[]).find(match)??null;
 if(command.value===null&&!before)throw new ServiceAreaError('AREA_ENTITY_NOT_FOUND',404);
 (next[collection] as any[])=(next[collection] as any[]).filter(v=>!match(v));if(command.value!==null)(next[collection] as any[]).push(command.value);
 const normalized=normalizeServiceAreas(next),after=(normalized[collection] as any[]).find(match)??null;
 if(JSON.stringify(canonicalAreaValue(before))===JSON.stringify(canonicalAreaValue(after)))throw new ServiceAreaError('AREA_CHANGE_EMPTY',409);
 const affected=[...document.bindings,...normalized.bindings].filter(b=>command.op==='BINDING'?match(b):command.op==='ROUTE'?b.routeIds.includes((command.target as {id:string}).id):true),impact=[...new Map(affected.map(b=>[JSON.stringify([b.productId,b.optionId]),{productId:b.productId,optionId:b.optionId}])).values()];
 return {document:normalized,before,after,impact};
}
