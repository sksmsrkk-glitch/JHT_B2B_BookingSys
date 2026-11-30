'use client';
import '@/app/service-area-booking.css';
import {useEffect,useState} from 'react';
import {request} from '@/lib/client';
import type {AreaLocale,ServiceAirport} from '@/lib/service-area-core';
import type {AreaLocationChoice,AreaSelection} from '@/lib/service-area-selection';
import {areaPickerText} from '@/lib/service-area-picker-messages';
import {useI18n} from './i18n';
type Coverage={required:boolean;revision:number;stateRevision:number;airports:ServiceAirport[];routes:Array<{id:string}>};
type Draft=Partial<AreaSelection>;
type SavedPlace={id:string;address:string};
function coverage(value:any):Coverage{if(!value||typeof value.required!=='boolean'||!Number.isSafeInteger(value.revision)||!Number.isSafeInteger(value.stateRevision)||!Array.isArray(value.airports)||!Array.isArray(value.routes)||value.airports.some((a:any)=>!a||typeof a.id!=='string'||!a.name||typeof a.iata!=='string'))throw Error('AREA_COVERAGE_INVALID');return value;}
const locationKey=(value?:AreaLocationChoice)=>value?value.kind==='AIRPORT'?'AIRPORT:'+value.airportId:'PLACE:'+value.placeId:'';
function originalPlaces(value:any):SavedPlace[]{const places:SavedPlace[]=[];for(const side of ['from','to']){const item=value?.[side],choice=value?.input?.[side];if(item?.kind==='PLACE'&&choice?.kind==='PLACE'&&item.id===choice.placeId&&typeof item.address==='string'&&!places.some(p=>p.id===item.id))places.push({id:item.id,address:item.address});}return places;}
/** The draft contains IDs only. The server resolves their owned/frozen coordinates again at quote time. */
export function useServiceAreaSelection({productId,optionId='',subject,bookingId,initial}:{productId:string;optionId?:string;subject?:string;bookingId?:string;initial?:any}){
 const scope=JSON.stringify([subject??'',bookingId??'']),[draft,setDraft]=useState<{scope:string;value:Draft;places:SavedPlace[]}>(()=>({scope,value:initial?.input??{},places:originalPlaces(initial)})),[source,setSource]=useState<{key:string;data?:Coverage;error?:string}|null>(null),[nonce,setNonce]=useState(0),key=JSON.stringify([scope,productId,optionId,nonce]);
 useEffect(()=>{let active=true;setSource(null);const query=new URLSearchParams({productId,optionId,...(bookingId?{bookingId}:{})});request('/api/service-areas?'+query,undefined,undefined,subject).then(data=>{if(active)setSource({key,data:coverage(data)});}).catch(error=>{if(active)setSource({key,error:error.message});});return()=>{active=false};},[key]);
 const current=source?.key===key?source:null,data=current?.data,owned=draft.scope===scope,places=owned?draft.places:[],raw=owned?draft.value:{},available=(choice?:AreaLocationChoice)=>choice&&(choice.kind==='AIRPORT'?data?.airports.some(a=>a.id===choice.airportId):places.some(p=>p.id===choice.placeId)),value:Draft={...(available(raw.from)?{from:raw.from}:{}),...(available(raw.to)?{to:raw.to}:{})},ready=!!data&&(!data.required||!!subject&&!!data.routes.length&&!!value.from&&!!value.to),body=data?.required&&ready?{serviceArea:value as AreaSelection}:{},signature=JSON.stringify([key,data?.stateRevision,data?.required,ready,body]);
 const setValue=(side:'from'|'to',choice?:AreaLocationChoice)=>setDraft(previous=>({scope,places:previous.scope===scope?previous.places:[],value:{...(previous.scope===scope?previous.value:{}),[side]:choice}}));
 const matches=(snapshot:any)=>!data?false:!data.required?!snapshot?.serviceArea:JSON.stringify(snapshot?.serviceArea?.input)===JSON.stringify(body.serviceArea)&&snapshot?.serviceArea?.stateRevision===data.stateRevision;
 return {data,value,places,ready,body,signature,matches,setValue,loading:!current,error:current?.error,authenticated:!!subject,retry:()=>setNonce(n=>n+1)};
}
export function ServiceAreaPicker({state}:{state:ReturnType<typeof useServiceAreaSelection>}){
 const {locale}=useI18n(),T=(key:Parameters<typeof areaPickerText>[1])=>areaPickerText(locale,key);
 if(state.loading)return <p role="status">{T('loading')}</p>;
 if(state.error)return <div className="alert error" role="alert"><p>{T('failed')}</p><button type="button" className="button secondary" onClick={state.retry}>{T('retry')}</button></div>;
 if(!state.data?.required)return null;
 return <section className="service-area-picker"><h3>{T('title')}</h3>{!state.authenticated&&<p className="alert">{T('login')}</p>}{!state.data.routes.length?<p className="alert error" role="alert">{T('unavailable')}</p>:<><div className="field-grid">{(['from','to'] as const).map(side=><label key={side}>{T(side)}<select required disabled={!state.authenticated} value={locationKey(state.value[side])} onChange={event=>{const [kind,id]=event.target.value.split(':');state.setValue(side,kind==='AIRPORT'?{kind,airportId:id}:kind==='PLACE'?{kind,placeId:id}:undefined);}}><option value="">{T('choose')}</option>{!!state.data!.airports.length&&<optgroup label={T('airports')}>{state.data!.airports.map(airport=><option key={airport.id} value={'AIRPORT:'+airport.id}>{airport.name[locale as AreaLocale]} ({airport.iata})</option>)}</optgroup>}{!!state.places.length&&<optgroup label={T('saved')}>{state.places.map(place=><option key={place.id} value={'PLACE:'+place.id}>{place.address}</option>)}</optgroup>}</select></label>)}</div><p>{T('calculate')}</p></>}<p className="cm-hint">{T('addressUnavailable')}</p></section>;
}
