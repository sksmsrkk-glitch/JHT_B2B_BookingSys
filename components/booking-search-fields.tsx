'use client';
import {useI18n} from './i18n';
import DateInput from './date-input';
import {bookingSearchKeys,bookingSearchIdKeys,bookingSearchPermissions,type BookingSearch} from '@/lib/booking-search';
import {bookingSearchCopy} from '@/lib/booking-search-copy';
import type {Permission} from '@/lib/permissions';
import '@/app/booking-search.css';
type Props={value:Record<string,string>;onChange:(value:Record<string,string>)=>void;can?:(permission:Permission)=>boolean;staff?:boolean;exporting?:boolean};
export default function BookingSearchFields({value,onChange,can=()=>false,staff=false,exporting=false}:Props){
 const {locale}=useI18n(),S=bookingSearchCopy(locale),allowed=(key:typeof bookingSearchKeys[number])=>bookingSearchPermissions({[key]:value[key]||'active'} as BookingSearch,exporting).every(can),update=(key:string,next:string)=>onChange({...value,[key]:next});
 const denied=bookingSearchKeys.filter(key=>value[key]&&!allowed(key)),active=bookingSearchKeys.filter(key=>value[key]&&!(key==='referenceMatch'&&value[key]==='CONTAINS')).length;
 const textKeys=['productName','packageName','optionName','agencyName','accountCode','partnerReference','contactName','travelerName','supplierName','supplierReference','purchaseCode','operatorName','marker','tagName'] as const;
 const enumFields=[['referenceMatch',['CONTAINS','EXACT'],['contains','exact']],['assignment',['ASSIGNED','UNASSIGNED'],['assigned','unassigned']],['pendingParty',['NONE','AGENT','SUPPLIER','OP','UNRECORDED'],['none','agent','supplier','op','unrecorded']],['workflowReview',['CURRENT','REVIEW'],['current','review']],['tagCoverage',['RECORDED','UNRECORDED','UNTAGGED'],['recorded','unrecorded','untagged']]] as const;
 return <details className="booking-search-details"><summary>{S.advanced}{active>0&&<span> ({active})</span>}</summary><p>{S.hint}</p>{denied.length>0&&<div className="alert error" role="alert"><p>{S.permission}</p><button type="button" className="button secondary small" onClick={()=>onChange({...value,...Object.fromEntries(denied.map(key=>[key,'']))})}>{S.clearRestricted}</button></div>}<div className="booking-search-grid">
 {(['bookedFrom','bookedTo','serviceFrom','serviceTo'] as const).map(key=><div className="booking-search-date" key={key}><span>{S[key]}</span><DateInput aria-label={S[key]} value={value[key]??''} onValueChange={next=>update(key,next)}/></div>)}
 {textKeys.filter(key=>(staff||key!=='agencyName'||value[key])&&(allowed(key)||value[key])).map(key=><label key={key}><span>{S[key]}</span><input aria-label={S[key]} name={key} maxLength={key==='marker'?40:200} disabled={!allowed(key)} value={value[key]??''} onChange={e=>update(key,e.target.value)}/></label>)}
 {enumFields.filter(([key])=>allowed(key)||value[key]).map(([key,values,labels])=><label key={key}><span>{S[key]}</span><select aria-label={S[key]} name={key} disabled={!allowed(key)} value={value[key]??''} onChange={e=>update(key,e.target.value)}><option value="">{S.any}</option>{values.map((v,i)=><option key={v} value={v}>{S[labels[i] as keyof typeof S]}</option>)}</select></label>)}
 {bookingSearchIdKeys.filter(key=>value[key]).map(key=><div className="booking-search-exact" key={key}><label><span>{S[key]}</span><input aria-label={S[key]} value={value[key]} readOnly disabled={!allowed(key)}/></label><button type="button" className="text-link" aria-label={S.remove+' · '+S[key]} onClick={()=>update(key,'')}>{S.remove}</button></div>)}
 </div>{staff&&<p>{S.recordsHint}</p>}</details>;
}
