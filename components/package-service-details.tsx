'use client';
import {useEffect,useRef} from 'react';
import {useI18n} from './i18n';
import {packageDurationUnits,packageServiceLanguages,packageServiceRanges,packageServiceCopy,packageServiceFacts,type PackageServiceDetails} from '@/lib/package-service-details';

export function PackageServiceSummary({details}:{details?:PackageServiceDetails}){
 const {locale}=useI18n(),facts=packageServiceFacts(details,locale),copy=packageServiceCopy(locale);
 if(!facts.length)return null;
 return <section className="package-service-summary"><h4>{copy.title}</h4><dl>{facts.map(f=><div key={f.key}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl></section>;
}
export function PackageServiceEditor({value,onChange,disabled=false,scopeKey}:{value?:PackageServiceDetails;onChange:(next:PackageServiceDetails|undefined)=>void;disabled?:boolean;scopeKey:string}){
 const {locale}=useI18n(),copy=packageServiceCopy(locale),alive=useRef(false),latest=useRef({value,onChange,disabled,scopeKey});latest.current={value,onChange,disabled,scopeKey};
 useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[]);
 const change=(edit:(draft:PackageServiceDetails)=>void)=>{const current=latest.current;if(!alive.current||current.disabled||current.scopeKey!==scopeKey)return;const next=structuredClone(current.value??{});edit(next);const compact=Object.keys(next).length?next:undefined;current.value=compact?structuredClone(compact):undefined;current.onChange(compact)};
 const duration=value?.duration,badDuration=!!duration&&(!Number.isSafeInteger(duration.value)||duration.value<1);
 return <fieldset className="package-service-editor" disabled={disabled}><legend>{copy.title}</legend><div className="cm-form-grid">
  <label className="cm-field"><span>{copy.language}</span><select value={value?.language??''} onChange={e=>{const selected=e.target.value;change(d=>{if(selected)d.language=selected as PackageServiceDetails['language'];else delete d.language})}}><option value="">{copy.unset}</option>{packageServiceLanguages.map(k=><option key={k} value={k}>{copy.languages[k]}</option>)}</select></label>
  <label className="cm-field"><span>{copy.range}</span><select value={value?.range??''} onChange={e=>{const selected=e.target.value;change(d=>{if(selected)d.range=selected as PackageServiceDetails['range'];else delete d.range})}}><option value="">{copy.unset}</option>{packageServiceRanges.map(k=><option key={k} value={k}>{copy.ranges[k]}</option>)}</select></label>
 </div><label className="cm-check"><input type="checkbox" checked={!!duration} onChange={e=>{const enabled=e.target.checked;change(d=>{if(enabled)d.duration={value:1,unit:'HOUR'};else delete d.duration})}}/>{copy.setDuration}</label>
 {duration&&<div className="cm-form-grid"><label className="cm-field"><span>{copy.duration}</span><input type="number" min={1} step={1} value={Number.isFinite(duration.value)?duration.value:''} aria-invalid={badDuration||undefined} onChange={e=>{const amount=Number(e.target.value);change(d=>{if(d.duration)d.duration.value=amount})}}/></label><label className="cm-field"><span>{copy.unit}</span><select value={duration.unit} onChange={e=>{const unit=e.target.value;change(d=>{if(d.duration)d.duration.unit=unit as typeof duration.unit})}}>{packageDurationUnits.map(k=><option key={k} value={k}>{copy.units[k]}</option>)}</select></label></div>}
 </fieldset>;
}
