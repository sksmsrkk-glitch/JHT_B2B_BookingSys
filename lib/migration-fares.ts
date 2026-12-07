export {fareCalendarRelationIssues} from './fare-migration-relations';
import {normalizeFareCategories,type FareCategory} from './fare-categories';
import {dateValue,minor} from './commerce';
import type {ImportProduct} from './migration-plan';

export type FareMigrationDay={productId:string;optionId:string;fareId:string;slotId:string;date:string;priceMinor:number|null;quota:number|null;blackout:number;note:string};
type Row={file:string;record:number;entity:string;v:Record<string,string>};
type Issue=(row:{file:string;record:number},message:string,warning?:boolean)=>void;
const text=(v:string|undefined)=>v?.trim()??'';
function boolean(v:string|undefined,fallback:boolean){const s=text(v);if(!s)return fallback;if(['true','1','yes','Y'].includes(s))return true;if(['false','0','no','N'].includes(s))return false;throw Error('Fare boolean must be true/false or1/0.');}
function integer(v:string,max:number){if(!/^\d+$/.test(text(v)))throw Error('Fare quota/age must be an unsigned integer.');const n=Number(v);if(!Number.isSafeInteger(n)||n>max)throw Error('Fare quota/age is outside the supported range.');return n;}
function money(v:string,currency:string,required=false){if(!text(v)){if(required)throw Error('Fare price is required; enter0 for free.');return null;}const n=Number(v);minor(n,currency);return n;}
function age(v:Record<string,string>,prefix:'min'|'max'){const raw=text(v[prefix+'AgeValue']),unit=text(v[prefix+'AgeUnit']);if(!raw&&!unit)return undefined;if(!raw||!unit)throw Error('Fare age requires both a value and MONTH/YEAR unit.');return {value:integer(raw,99),unit};}
export const optionUsesFareRows=(rows:Row[],productExternalId:string,optionExternalId:string)=>rows.some(r=>r.entity==='fares'&&r.v.productExternalId===productExternalId&&r.v.optionExternalId===optionExternalId);
export async function attachMigrationFares(rows:Row[],products:ImportProduct[],models:Map<string,any>,child:(kind:string,pid:string,eid:string)=>string,ref:(kind:string,key:string)=>Promise<string>,issue:Issue){
 const selected=rows.filter(r=>r.entity==='fares'||r.entity==='fare_inventory'||r.entity==='fare_return_times');
 const byExternal=new Map(products.map(p=>[p.source.externalId,p])),fares=new Map<string,FareCategory>();
 const key=(v:Record<string,string>,id:string)=>JSON.stringify([v.productExternalId,v.optionExternalId,id]);
 const context=(v:Record<string,string>)=>{const p=byExternal.get(v.productExternalId);if(!p)throw Error('Fare product must exist in the same products CSV batch.');const model=models.get(p.id),option=model?.packages.flatMap((pkg:any)=>pkg.options).find((o:any)=>o.id===child('option',v.productExternalId,v.optionExternalId));if(!option)throw Error('Fare option must exist in the same options CSV batch.');if(option.pricingMode!=='PAX')throw Error('Passenger fares require a PAX option.');return {p,model,option};};
 for(const r of selected.filter(r=>r.entity==='fares'))try{
  const v=r.v,{p,option}=context(v),external=text(v.externalId);if(!external||external.length>200)throw Error('Fare source ID is required and must be at most200 characters.');const k=key(v,external);if(fares.has(k))throw Error('Duplicate fare source ID within the same option.');
  const lower=age(v,'min'),upper=age(v,'max'),id=await ref('fare',JSON.stringify([v.productExternalId,v.optionExternalId,external])),raw={id,kind:text(v.kind),name:text(v.name),enabled:boolean(v.enabled,true),price:v.priceConfigured==='false'&&v.price===''?0:money(v.price,p.currency!,true),...(v.priceConfigured==='false'?{priceConfigured:false}:{}),remarks:text(v.remarks),...(lower||upper?{age:{...(lower?{min:lower}:{}),...(upper?{max:upper}:{})}}:{})};
  const fare=normalizeFareCategories([raw],n=>{minor(n,p.currency!);return n as number})![0];(option.fareCategories??=[]).push(fare);fares.set(k,fare);
 }catch(e:any){issue(r,e.message);}
 const seen=new Set<string>();
 for(const r of selected.filter(r=>r.entity!=='fares'))try{
  const v=r.v,{p,option}=context(v),fare=fares.get(key(v,text(v.fareExternalId)));if(!fare)throw Error('Linked fare source ID does not exist in this option.');
  if(r.entity==='fare_inventory'){
   const poolId=child('pool',v.productExternalId,v.poolExternalId),slotId=child('slot',v.productExternalId,v.slotExternalId),poolSlotId=child('slot',v.productExternalId,v.poolSlotExternalId),k=key(v,v.fareExternalId)+'/'+slotId;
   if(seen.has(k))throw Error('Duplicate fare inventory service slot.');seen.add(k);if(fare.inventory&&fare.inventory.poolId!==poolId)throw Error('One fare can bind to only one physical pool.');if(!option.slotIds.includes(slotId))throw Error('Fare inventory service slot is not selected by the option.');
   (fare.inventory??={poolId,slots:[]}).slots.push({slotId,poolSlotId});
  }else{
   const candidate={...fare,returnTimes:[...(fare.returnTimes??[]),{time:text(v.time),description:text(v.description)}]},normalized=normalizeFareCategories([candidate],n=>{minor(n,p.currency!);return n as number})![0];fare.returnTimes=normalized.returnTimes;
  }
 }catch(e:any){issue(r,e.message);}
}
export async function migrationFareDays(rows:Row[],products:ImportProduct[],child:(kind:string,pid:string,eid:string)=>string,fareIdentity:(key:string)=>Promise<string>,unique:(kind:string,key:string)=>void,issue:Issue):Promise<FareMigrationDay[]>{
 const days:FareMigrationDay[]=[];
 for(const r of rows.filter(r=>r.entity==='fare_calendar'))try{
  const v=r.v,p=products.find(p=>p.source.externalId===v.productExternalId);if(!p)throw Error('Fare calendar product must exist in the same batch.');const optionId=child('option',v.productExternalId,v.optionExternalId),option=p.sellingModel?.packages.flatMap(pkg=>pkg.options).find(o=>o.id===optionId),fareId=await fareIdentity(JSON.stringify([v.productExternalId,v.optionExternalId,v.fareExternalId])),fare=option?.fareCategories?.find(f=>f.id===fareId),slotId=child('slot',v.productExternalId,v.slotExternalId),date=dateValue(v.date);
  if(!fare||!option?.slotIds.includes(slotId))throw Error('Fare calendar must reference its own fare and service slot.');unique('fare-date',JSON.stringify([p.id,optionId,fareId,slotId,date]));
  const price=money(v.price,p.currency!),note=text(v.note);if(note.length>1000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(note))throw Error('Fare calendar note must be at most1000 characters.');
  days.push({productId:p.id,optionId,fareId,slotId,date,priceMinor:price===null?null:minor(price,p.currency!),quota:text(v.quota)===''?null:integer(v.quota,100000),blackout:Number(boolean(v.blackout,false)),note});
 }catch(e:any){issue(r,e.message);}
 return days;
}
