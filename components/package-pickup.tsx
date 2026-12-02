'use client';
import {useEffect,useRef,useId} from 'react';
import {useI18n} from './i18n';
import {packagePickupCopy,packagePickupFacts,type PackagePickupSettings,type PackagePickupAnswers,type PickupIssue} from '@/lib/package-pickup';

export function PackagePickupSummary({settings,answers}:{settings?:PackagePickupSettings;answers?:PackagePickupAnswers}){
 const {locale}=useI18n(),copy=packagePickupCopy(locale),facts=packagePickupFacts(settings,answers,locale);if(!facts.length)return null;
 return <section className="package-service-summary package-pickup-summary"><h4>{copy.title}</h4><dl>{facts.map(f=><div key={f.key}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl>{settings?.defaultTime&&<p>{copy.provisional}</p>}</section>;
}
export function PackagePickupEditor({value,onChange,disabled=false,scopeKey}:{value?:PackagePickupSettings;onChange:(next:PackagePickupSettings|undefined)=>void;disabled?:boolean;scopeKey:string}){
 const {locale}=useI18n(),copy=packagePickupCopy(locale),alive=useRef(false),latest=useRef({value,onChange,disabled,scopeKey});latest.current={value,onChange,disabled,scopeKey};
 useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[]);
 const change=(edit:(draft:PackagePickupSettings)=>void)=>{const current=latest.current;if(!alive.current||current.disabled||current.scopeKey!==scopeKey)return;const next=structuredClone(current.value??{pickupHotel:false,dropoffHotel:false});edit(next);if(!(next.pickupHotel&&next.dropoffHotel))delete next.sameAddress;else next.sameAddress??=false;if(!next.defaultTime)delete next.defaultTime;const compact=next.pickupHotel||next.dropoffHotel||next.defaultTime?next:undefined;current.value=compact?structuredClone(compact):undefined;current.onChange(compact)};
 return <fieldset className="package-service-editor package-pickup-editor" disabled={disabled}><legend>{copy.title}</legend>
 <label className="cm-check"><input type="checkbox" checked={!!value?.pickupHotel} onChange={e=>{const checked=e.target.checked;change(d=>{d.pickupHotel=checked})}}/>{copy.collectPickup}</label>
 <label className="cm-check"><input type="checkbox" checked={!!value?.dropoffHotel} onChange={e=>{const checked=e.target.checked;change(d=>{d.dropoffHotel=checked})}}/>{copy.collectDropoff}</label>
 {value?.pickupHotel&&value.dropoffHotel&&<label className="cm-check"><input type="checkbox" checked={!!value.sameAddress} onChange={e=>{const checked=e.target.checked;change(d=>{d.sameAddress=checked})}}/>{copy.sameAddress}</label>}
 <label className="cm-field"><span>{copy.defaultTime}</span><input type="time" step={60} value={value?.defaultTime??''} onChange={e=>{const time=e.target.value;change(d=>{d.defaultTime=time})}}/></label><p>{copy.provisional}</p>
 </fieldset>;
}
export function PackagePickupHotelFields({settings,value,onChange,issues=[],disabled=false,scopeKey}:{settings?:PackagePickupSettings;value?:PackagePickupAnswers;onChange:(value:PackagePickupAnswers)=>void;issues?:PickupIssue[];disabled?:boolean;scopeKey:string}){
 const {locale,t}=useI18n(),copy=packagePickupCopy(locale),prefix=useId(),alive=useRef(false),latest=useRef({value,onChange,settings,disabled,scopeKey});latest.current={value,onChange,settings,disabled,scopeKey};
 useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[]);
 if(!settings?.pickupHotel&&!settings?.dropoffHotel)return null;
 const edit=(key:'pickupHotel'|'dropoffHotel',text:string)=>{const current=latest.current;if(!alive.current||current.disabled||current.scopeKey!==scopeKey||!current.settings?.[key]||key==='dropoffHotel'&&current.settings.sameAddress)return;const next={...current.value,[key]:text};if(current.settings.sameAddress)next.dropoffHotel=next.pickupHotel;current.value=next;current.onChange(next)};
 return <section className="package-pickup-intake"><h4>{copy.title}</h4>{(['pickupHotel','dropoffHotel'] as const).filter(key=>settings[key]&&!(key==='dropoffHotel'&&settings.sameAddress)).map(key=>{const error=issues.find(i=>i.field===key||!i.field),id=prefix+'-'+key;return <div className="intake-field" key={key}><label htmlFor={id}>{copy[key]} <b aria-label={copy.required}>*</b></label><textarea id={id} rows={2} required maxLength={1000} disabled={disabled} value={value?.[key]??''} aria-invalid={!!error} aria-describedby={error?id+'-error':undefined} onChange={e=>edit(key,e.target.value)}/>{error&&<small id={id+'-error'} className="intake-error">{t(error.code==='REQUIRED'?'필수 항목입니다.':error.code==='NOT_COLLECTED'?'수집하지 않는 항목입니다.':'입력 형식을 확인해 주세요.')}</small>}</div>})}
 {settings.sameAddress&&<p>{copy.sameAddress}</p>}{settings.defaultTime&&<p>{copy.defaultTime}: {settings.defaultTime}</p>}{settings.defaultTime&&<p>{copy.provisional}</p>}
 </section>;
}
