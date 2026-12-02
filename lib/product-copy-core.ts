import type {Product,Media} from './catalog';
import type {SellingModel} from './selling-types';
import {AppError} from './booking-logic';
import {mapProductContentHtml} from './product-sections';
import {replaceRichImages} from './rich-text';
import {productTextFields} from './translation-fields';
import {templateCopyBinding,type TemplateCopyBinding} from './product-template-types';
import {fareTextPrefix} from './fare-translation';

export type CopyMedia={id:string;object_key:string;placement:string;kind:'image'|'video';mime:string;name:string;alt:string;sort:number;created_at:number};
export type CopyRequest={sourceId:string;sourceHash:string;sourceRevision:number;revision:number;title:string;requestKey:string;template?:TemplateCopyBinding};
export function copyRequest(value:any):CopyRequest{
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['sourceId','sourceHash','sourceRevision','revision','title','requestKey','template'].includes(k)))throw new AppError('COPY_INPUT');
 if(typeof value.sourceId!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(value.sourceId)||typeof value.requestKey!=='string'||!/^[A-Za-z0-9_-]{16,100}$/.test(value.requestKey)||typeof value.sourceHash!=='string'||!/^[a-f0-9]{64}$/.test(value.sourceHash)||!Number.isSafeInteger(value.sourceRevision)||value.sourceRevision<0||!Number.isSafeInteger(value.revision)||value.revision<0||typeof value.title!=='string'||!value.title.trim()||value.title.length>200||/[\u0000-\u001f\u007f]/.test(value.title))throw new AppError('COPY_INPUT');
 return {sourceId:value.sourceId,sourceHash:value.sourceHash,sourceRevision:value.sourceRevision,revision:value.revision,title:value.title.trim().normalize('NFC'),requestKey:value.requestKey,...(Object.hasOwn(value,'template')?{template:templateCopyBinding(value.template)}:{})};
}
// Map every relation, including time slots inside their own shared stock pool.
// Only immutable file bytes are shared; all editable rows belong to the new ID.
export function productCopyDraft(source:Product,media:CopyMedia[],title:string,newId:()=>string=()=>crypto.randomUUID()){
 const p=structuredClone(source),targetId='p-'+newId(),fieldSources:Record<string,string>={};
 const rows=media.map(m=>({...m,id:newId()})),imageMap:Record<string,string>={};
 media.forEach((m,i)=>{imageMap['/api/media/'+m.id]='/api/media/'+rows[i].id;fieldSources['media.'+rows[i].id+'.alt']='media.'+m.id+'.alt'});
 p.id=targetId;p.title=title;p.status='DRAFT';p.revision=1;p.demo=!!source.demo;p.sortOrder=0;
 delete p.source;delete p.catalogKeys;delete p.hasDailyPrice;
 p.media=rows.filter(m=>m.placement==='GALLERY').map(m=>({id:m.id,url:'/api/media/'+m.id,kind:m.kind,name:m.name,alt:m.alt,sort:m.sort} satisfies Media));
 if(p.content){p.content=mapProductContentHtml(p.content,html=>replaceRichImages(html,imageMap));p.content.pois=p.content.pois.map(poi=>{const {library,localized,...copy}=poi;return copy})}
 const packages=new Map<string,string>();
 if(p.sellingModel){const m: SellingModel=p.sellingModel,pools=new Map(m.pools.map(pool=>[pool.id,newId()])),slots=new Map<string,Map<string,string>>();
  for(const pool of m.pools){const old=pool.id,next=pools.get(old)!;fieldSources['pool.'+next+'.name']='pool.'+old+'.name';fieldSources['pool.'+next+'.unitLabel']='pool.'+old+'.unitLabel';const mapping=new Map(pool.slots.map(slot=>[slot.id,newId()]));slots.set(old,mapping);for(const slot of pool.slots){const before=slot.id;slot.id=mapping.get(before)!;fieldSources['slot.'+slot.id+'.name']='slot.'+before+'.name'}pool.id=next;}
  for(const pkg of m.packages){const old=pkg.id;pkg.id=newId();packages.set(old,pkg.id);for(const k of ['name','description','transferInstructions'])fieldSources['package.'+pkg.id+'.'+k]='package.'+old+'.'+k;
   if(pkg.operations){const {supplierTemplateId,supplierResourceId,...safe}=pkg.operations;pkg.operations={...safe,voucherSource:'SYSTEM',confirmation:'MANUAL'}}
   for(const option of pkg.options){const before=option.id,pool=option.poolId;option.id=newId();option.poolId=pools.get(pool)!;option.slotIds=option.slotIds.map(id=>slots.get(pool)!.get(id)!);for(const k of ['name','description','language','pickup'])fieldSources['option.'+option.id+'.'+k]='option.'+before+'.'+k;for(const b of option.bookingRequirements?.branches??[])fieldSources['option.'+option.id+'.requirement.branch.'+b.id]='option.'+before+'.requirement.branch.'+b.id;for(const fare of option.fareCategories??[]){const oldFareId=fare.id;fare.id=newId();const prefix=fareTextPrefix(option.id,fare.id),originalPrefix=fareTextPrefix(before,oldFareId);for(const key of ['name','remarks'])fieldSources[prefix+key]=originalPrefix+key;for(const row of fare.returnTimes??[])fieldSources[prefix+'return.'+row.time+'.description']=originalPrefix+'return.'+row.time+'.description';if(fare.inventory){const originalPool=fare.inventory.poolId,nextPool=pools.get(originalPool);if(!nextPool)throw new AppError('COPY_PACKAGE_REFERENCE',409);fare.inventory.poolId=nextPool;fare.inventory.slots=fare.inventory.slots.map(binding=>{const slotId=slots.get(pool)?.get(binding.slotId),poolSlotId=slots.get(originalPool)?.get(binding.poolSlotId);if(!slotId||!poolSlotId)throw new AppError('COPY_PACKAGE_REFERENCE',409);return {slotId,poolSlotId}});}}}
  }
 }
 if(p.classification)p.classification=p.classification.map(c=>({...c,packageId:c.packageId?packages.get(c.packageId)??c.packageId:''}));
 // Even previously reviewed translations become drafts for the new name and
 // detached POI snapshots; no copied text is silently certified for publication.
 const translationFields=(original:Record<string,string>)=>Object.fromEntries(Object.entries(productTextFields(p)).map(([key,value])=>[key,key==='title'?value:original[fieldSources[key]??key]??value]));
 return {product:p,media:rows,packages,translationFields};
}
