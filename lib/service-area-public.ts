import {serviceAreaSource} from './service-area-state';
/** The caller has already checked public/agency product visibility and exact option ownership. */
export async function publicServiceAreas(productId:string,optionId=''){
 const source=await serviceAreaSource(),binding=source.document.bindings.find(b=>b.productId===productId&&b.optionId===optionId);if(!binding)return {revision:source.revision,stateRevision:source.stateRevision,required:false,cities:[],areas:[],airports:[],routes:[]};
 const document=source.document,routes=document.routes.filter(r=>r.status==='ACTIVE'&&binding.routeIds.includes(r.id)),ends=routes.flatMap(r=>[r.from,r.to]),areaIds=new Set(ends.filter(e=>e.kind==='AREAS').flatMap(e=>e.ids)),airportIds=new Set(ends.filter(e=>e.kind==='AIRPORTS').flatMap(e=>e.ids));for(const airport of document.airports)if(airportIds.has(airport.id))for(const id of airport.areaIds)areaIds.add(id);
 const cities=new Set([...document.areas.filter(a=>areaIds.has(a.id)).map(a=>a.cityId),...document.airports.filter(a=>airportIds.has(a.id)).map(a=>a.cityId)]),activeCities=document.cities.filter(c=>c.status==='ACTIVE'&&cities.has(c.id)),cityIds=new Set(activeCities.map(c=>c.id)),areas=document.areas.filter(a=>a.status==='ACTIVE'&&cityIds.has(a.cityId)&&areaIds.has(a.id)),activeAreas=new Set(areas.map(a=>a.id)),airports=document.airports.filter(a=>a.status==='ACTIVE'&&cityIds.has(a.cityId)&&a.areaIds.some(id=>activeAreas.has(id)));
 return {revision:source.revision,stateRevision:source.stateRevision,required:true,cities:activeCities,areas,airports,routes};
}
