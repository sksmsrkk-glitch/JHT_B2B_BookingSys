'use client';
import 'leaflet/dist/leaflet.css';
import '@/app/service-areas.css';
import {useEffect,useRef,useState} from 'react';
import type * as Leaflet from 'leaflet';
import type {AreaGeometry,AreaPoint,AreaPosition} from '@/lib/service-area-geometry';
import {normalizeAreaPoint} from '@/lib/service-area-geometry';
import {serviceAreaText} from '@/lib/service-area-messages';
import {useI18n} from './i18n';
type Props={geometry?:AreaGeometry;point?:AreaPoint;center:AreaPoint;readOnly?:boolean;onGeometry?:(value:AreaGeometry)=>void;onPoint?:(point:AreaPoint)=>void;onDraftChange?:(editing:boolean)=>void};
/** Leaflet is loaded only after the operator opens this map. No tile prefetch or geocoding is performed. */
export default function ServiceAreaMap(props:Props){
 const {locale}=useI18n(),T=(key:Parameters<typeof serviceAreaText>[1])=>serviceAreaText(locale,key),host=useRef<HTMLDivElement>(null),map=useRef<Leaflet.Map|null>(null),leaflet=useRef<typeof Leaflet|null>(null),layers=useRef<Leaflet.LayerGroup|null>(null),latest=useRef(props),draftRef=useRef<AreaPosition[]|null>(null),ringRef=useRef<[number,number]>([0,0]),[open,setOpen]=useState(false),[ready,setReady]=useState(false),[error,setError]=useState(false),[ring,setRing]=useState<[number,number]>([0,0]),[draft,setDraft]=useState<AreaPosition[]|null>(null),[newKind,setNewKind]=useState<'PART'|'HOLE'>('PART');
 latest.current=props;draftRef.current=draft;ringRef.current=ring;
 useEffect(()=>{props.onDraftChange?.(draft!==null);return()=>props.onDraftChange?.(false);},[draft!==null]);
 const parts=props.geometry?props.geometry.type==='Polygon'?[props.geometry.coordinates]:props.geometry.coordinates:[];
 function assign(parts:AreaPosition[][][]){props.onGeometry?.(parts.length===1?{type:'Polygon',coordinates:parts[0]}:{type:'MultiPolygon',coordinates:parts});}
 useEffect(()=>{if(!open||!host.current)return;let active=true;setReady(false);setError(false);void (async()=>{const L=await import('leaflet');if(!active||!host.current)return;const response=await fetch('/api/maps/config');if(!response.ok)throw Error('map config');const config:any=await response.json();if(typeof config?.tileUrl!=='string'||typeof config?.attribution!=='string')throw Error('map config');if(!active||!host.current)return;leaflet.current=L;const instance=L.map(host.current,{zoomControl:false,worldCopyJump:true}).setView([latest.current.center.lat,latest.current.center.lng],10);map.current=instance;layers.current=L.layerGroup().addTo(instance);L.tileLayer(config.tileUrl,{maxZoom:19,attribution:config.attribution}).addTo(instance);instance.on('click',(event:Leaflet.LeafletMouseEvent)=>{const current=latest.current;if(current.readOnly)return;const p=normalizeAreaPoint({lng:((event.latlng.lng+180)%360+360)%360-180,lat:event.latlng.lat});if(draftRef.current){setDraft(value=>value?[...value,[p.lng,p.lat]]:value);}else current.onPoint?.(p);});const size=new ResizeObserver(()=>instance.invalidateSize());size.observe(host.current);instance.on('unload',()=>size.disconnect());setReady(true);})().catch(()=>{if(active)setError(true);});return()=>{active=false;map.current?.remove();map.current=null;leaflet.current=null;layers.current=null;};},[open]);
 useEffect(()=>{const L=leaflet.current,instance=map.current,group=layers.current;if(!ready||!L||!instance||!group)return;group.clearLayers();if(props.geometry&&parts.length)L.geoJSON(props.geometry as any,{style:{color:'#177f79',weight:3,fillOpacity:.18}}).addTo(group);if(props.point)L.circleMarker([props.point.lat,props.point.lng],{radius:8,color:'#ad6200',fillOpacity:1}).addTo(group);
  if(draft){if(draft.length)L.polyline(draft.map(p=>[p[1],p[0]]),{color:'#a8460c',dashArray:'5 5'}).addTo(group);for(const p of draft)L.circleMarker([p[1],p[0]],{radius:5,color:'#a8460c'}).addTo(group);}
  else if(!props.readOnly&&props.onGeometry){const current=parts[ring[0]]?.[ring[1]];for(const [index,p] of (current?.slice(0,-1)??[]).entries()){const marker=L.marker([p[1],p[0]],{draggable:true,icon:L.divIcon({className:'area-vertex',html:'',iconSize:[14,14]}),title:String(index+1)}).addTo(group);marker.on('dragend',()=>{const value=marker.getLatLng(),position=normalizeAreaPoint({lng:value.lng,lat:value.lat}),next=structuredClone(parts);next[ring[0]][ring[1]][index]=[position.lng,position.lat];if(index===0)next[ring[0]][ring[1]][next[ring[0]][ring[1]].length-1]=[position.lng,position.lat];assign(next);});}}
 },[ready,props.geometry,props.point,props.readOnly,ring,draft]);
 const finish=()=>{if(!draft||draft.length<3)return;const next=structuredClone(parts),closed=[...draft,[...draft[0]] as AreaPosition];if(newKind==='PART'){next.push([closed]);setRing([next.length-1,0]);}else{if(!next[ring[0]])return;next[ring[0]].push(closed);setRing([ring[0],next[ring[0]].length-1]);}assign(next);setDraft(null);};
 return <div className="service-area-map">
  <button type="button" className="button secondary" onClick={()=>{setError(false);setDraft(null);setOpen(value=>!value)}}>{T(open?'closeMap':'openMap')}</button>
  {open&&<>
   {error&&<p role="alert">{T('mapFailed')}</p>}
   {!ready&&!error&&<p role="status">{T('loading')}</p>}
   <div className="area-map-host" ref={host} role="region" aria-label={T('map')}/>
   {ready&&!error&&<>
    <div className="area-map-tools">
     <button type="button" aria-label={T('zoomIn')} onClick={()=>map.current?.zoomIn()}>+</button>
     <button type="button" aria-label={T('zoomOut')} onClick={()=>map.current?.zoomOut()}>−</button>
     {!props.readOnly&&props.onGeometry&&<>
      {draft?<>
       <button type="button" disabled={draft.length<3} onClick={finish}>{T('finish')}</button>
       <button type="button" disabled={!draft.length} onClick={()=>setDraft(value=>value?.slice(0,-1)??null)}>{T('undo')}</button>
       <button type="button" onClick={()=>setDraft(null)}>{T('back')}</button>
      </>:<>
       <button type="button" onClick={()=>{setNewKind('PART');setDraft([])}}>{T('newPart')}</button>
       <button type="button" disabled={!parts[ring[0]]} onClick={()=>{setNewKind('HOLE');setDraft([])}}>{T('newHole')}</button>
       <label>{T('ring')}<select value={ring.join(':')} onChange={event=>setRing(event.target.value.split(':').map(Number) as [number,number])}>
        {parts.flatMap((part,i)=>part.map((_,j)=><option key={i+':'+j} value={i+':'+j}>{i+1} · {T(j?'hole':'exterior')} {j||''}</option>))}
       </select></label>
       <button type="button" disabled={!parts[ring[0]]} onClick={()=>{const next=structuredClone(parts);if(ring[1])next[ring[0]].splice(ring[1],1);else next.splice(ring[0],1);assign(next);setRing([0,0]);}}>{T('removeRing')}</button>
      </>}
     </>}
    </div>
    {!props.readOnly&&<p>{T(draft?'drawing':props.onGeometry?'vertexHelp':'pointHelp')}</p>}
   </>}
  </>}
 </div>;
}
