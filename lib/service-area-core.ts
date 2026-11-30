import {normalizeAreaPoint,prepareAreaGeometry,preparedAreaRelation,type AreaPoint,type AreaGeometry,type PreparedAreaGeometry} from './service-area-geometry';
import {currencyDigits} from './procurement-types';
export const areaLocales=['ko','en','zh-CN','ja','id','es'] as const;
export type AreaLocale=typeof areaLocales[number];
export type AreaNames=Record<AreaLocale,string>;
type State='ACTIVE'|'INACTIVE';
export type ServiceCity={id:string;name:AreaNames;countryCode:string;timezone:string;center:AreaPoint;status:State};
export type ServiceArea={id:string;cityId:string;name:AreaNames;geometry:AreaGeometry;status:State};
export type ServiceAirport={id:string;cityId:string;name:AreaNames;iata:string;point:AreaPoint;areaIds:string[];status:State};
export type AreaRouteEnd={kind:'AREAS'|'AIRPORTS';ids:string[]};
export type AreaFee={mode:'NONE'}|{mode:'FIXED';currency:string;minor:number}|{mode:'PERCENT';basisPoints:number};
export type AreaRoute={id:string;name:AreaNames;status:State;from:AreaRouteEnd;to:AreaRouteEnd;direction:'FORWARD'|'EITHER';priority:number;fee:AreaFee};
export type AreaBinding={productId:string;optionId:string;routeIds:string[]};
export type ServiceAreaSet={cities:ServiceCity[];areas:ServiceArea[];airports:ServiceAirport[];routes:AreaRoute[];bindings:AreaBinding[]};
/** PLACE values must be resolved by the server from an owned selection ID; the public request never supplies their coordinates or price. */
export type ResolvedAreaPlace={kind:'PLACE';placeId:string;address:string;countryCode:string;point:AreaPoint;provider:string};
export type AreaLocation=ResolvedAreaPlace|{kind:'AIRPORT';airportId:string};
export class ServiceAreaError extends Error{constructor(readonly code:string,readonly status=400,readonly path=''){super(code);this.name='ServiceAreaError';}}
function fail(code:string,path='',status=400):never{throw new ServiceAreaError(code,status,path);}
function fields(value:any,keys:string[],path:string){if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!keys.includes(k)))fail('AREA_INVALID',path);}
export function areaId(value:unknown,path='id'){if(typeof value!=='string'||!/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(value))fail('AREA_REFERENCE_INVALID',path);return value;}
function integer(value:unknown,min:number,max:number,path:string){if(typeof value!=='number'||!Number.isSafeInteger(value)||value<min||value>max)fail('AREA_NUMBER_INVALID',path);return value;}
function text(value:unknown,max:number,path:string){if(typeof value!=='string'||!value.trim()||value.length>max||/[\u0000-\u001f\u007f]/.test(value))fail('AREA_TEXT_INVALID',path);return value.trim();}
function names(value:any,path:string):AreaNames{fields(value,[...areaLocales],path);return Object.fromEntries(areaLocales.map(locale=>[locale,text(value[locale],120,path+'.'+locale)])) as AreaNames;}
function state(value:unknown,path:string):State{if(value!=='ACTIVE'&&value!=='INACTIVE')fail('AREA_STATUS_INVALID',path);return value;}
function country(value:unknown,path:string){if(typeof value!=='string'||!/^[A-Z]{2}$/.test(value))fail('AREA_COUNTRY_INVALID',path);return value;}
function ids(value:unknown,max:number,path:string){if(!Array.isArray(value)||!value.length||value.length>max)fail('AREA_REFERENCE_INVALID',path);const result=value.map((id,index)=>areaId(id,path+'.'+index));if(new Set(result).size!==result.length)fail('AREA_REFERENCE_DUPLICATE',path);return result;}
function currency(value:unknown,path:string){if(typeof value!=='string'||!Object.hasOwn(currencyDigits,value))fail('AREA_CURRENCY_INVALID',path);return value;}
export function normalizeServiceCity(value:any):ServiceCity{
 fields(value,['id','name','countryCode','timezone','center','status'],'city');if(typeof value.timezone!=='string'||value.timezone.length>80)fail('AREA_TIMEZONE_INVALID','city.timezone');try{new Intl.DateTimeFormat('en',{timeZone:value.timezone}).format(0);}catch{fail('AREA_TIMEZONE_INVALID','city.timezone');}
 return {id:areaId(value.id),name:names(value.name,'city.name'),countryCode:country(value.countryCode,'city.countryCode'),timezone:value.timezone,center:normalizeAreaPoint(value.center),status:state(value.status,'city.status')};
}
function prepareServiceArea(value:any):{area:ServiceArea;prepared:PreparedAreaGeometry}{
 fields(value,['id','cityId','name','geometry','status'],'area');const id=areaId(value.id),cityId=areaId(value.cityId,'area.cityId'),name=names(value.name,'area.name'),statusValue=state(value.status,'area.status'),prepared=prepareAreaGeometry(value.geometry);return {area:{id,cityId,name,geometry:prepared.geometry,status:statusValue},prepared};
}
export const normalizeServiceArea=(value:any):ServiceArea=>prepareServiceArea(value).area;
export function normalizeServiceAirport(value:any):ServiceAirport{
 fields(value,['id','cityId','name','iata','point','areaIds','status'],'airport');if(typeof value.iata!=='string'||!/^[A-Z]{3}$/.test(value.iata))fail('AREA_AIRPORT_CODE_INVALID','airport.iata');return {id:areaId(value.id),cityId:areaId(value.cityId,'airport.cityId'),name:names(value.name,'airport.name'),iata:value.iata,point:normalizeAreaPoint(value.point),areaIds:ids(value.areaIds,8,'airport.areaIds'),status:state(value.status,'airport.status')};
}
function endpoint(value:any,path:string):AreaRouteEnd{fields(value,['kind','ids'],path);if(value.kind!=='AREAS'&&value.kind!=='AIRPORTS')fail('AREA_ENDPOINT_INVALID',path);return {kind:value.kind,ids:ids(value.ids,20,path+'.ids')};}
export function normalizeAreaFee(value:any):AreaFee{
 if(value?.mode==='NONE'){fields(value,['mode'],'route.fee');return {mode:'NONE'};}
 if(value?.mode==='FIXED'){fields(value,['mode','currency','minor'],'route.fee');return {mode:'FIXED',currency:currency(value.currency,'route.fee.currency'),minor:integer(value.minor,0,1000000000000,'route.fee.minor')};}
 if(value?.mode==='PERCENT'){fields(value,['mode','basisPoints'],'route.fee');return {mode:'PERCENT',basisPoints:integer(value.basisPoints,0,100000,'route.fee.basisPoints')};}
 return fail('AREA_FEE_INVALID','route.fee');
}
export function normalizeAreaRoute(value:any):AreaRoute{
 fields(value,['id','name','status','from','to','direction','priority','fee'],'route');if(value.direction!=='FORWARD'&&value.direction!=='EITHER')fail('AREA_DIRECTION_INVALID','route.direction');return {id:areaId(value.id),name:names(value.name,'route.name'),status:state(value.status,'route.status'),from:endpoint(value.from,'route.from'),to:endpoint(value.to,'route.to'),direction:value.direction,priority:integer(value.priority,0,100000,'route.priority'),fee:normalizeAreaFee(value.fee)};
}
export function normalizeAreaBinding(value:any):AreaBinding{fields(value,['productId','optionId','routeIds'],'binding');return {productId:areaId(value.productId,'binding.productId'),optionId:value.optionId===''?'':areaId(value.optionId,'binding.optionId'),routeIds:ids(value.routeIds,50,'binding.routeIds')};}
export const emptyServiceAreas=():ServiceAreaSet=>({cities:[],areas:[],airports:[],routes:[],bindings:[]});
type CompiledServiceAreas={document:ServiceAreaSet;cities:Map<string,ServiceCity>;areas:Map<string,ServiceArea>;airports:Map<string,ServiceAirport>;routes:Map<string,AreaRoute>;geometry:Map<string,PreparedAreaGeometry>};
function collection<T extends {id:string}>(value:any,max:number,normalize:(v:any)=>T,path:string){if(!Array.isArray(value)||value.length>max)fail('AREA_SET_LIMIT',path);const all=value.map(normalize);if(new Set(all.map(v=>v.id)).size!==all.length)fail('AREA_REFERENCE_DUPLICATE',path);return all;}
export function compileServiceAreas(value:any):CompiledServiceAreas{
 fields(value,['cities','areas','airports','routes','bindings'],'model');
 const geometry=new Map<string,PreparedAreaGeometry>(),cities=collection(value.cities,200,normalizeServiceCity,'cities'),areas=collection(value.areas,300,value=>{const result=prepareServiceArea(value);geometry.set(result.area.id,result.prepared);return result.area;},'areas'),airports=collection(value.airports,300,normalizeServiceAirport,'airports'),routes=collection(value.routes,1000,normalizeAreaRoute,'routes');
 if(!Array.isArray(value.bindings)||value.bindings.length>1000)fail('AREA_SET_LIMIT','bindings');const bindings:AreaBinding[]=value.bindings.map(normalizeAreaBinding);if(new Set(bindings.map(b=>JSON.stringify([b.productId,b.optionId]))).size!==bindings.length)fail('AREA_REFERENCE_DUPLICATE','bindings');
 const document={cities,areas,airports,routes,bindings},cityById=new Map(cities.map(c=>[c.id,c])),areaById=new Map(areas.map(a=>[a.id,a])),airportById=new Map(airports.map(a=>[a.id,a])),routeById=new Map(routes.map(r=>[r.id,r]));
 if([...geometry.values()].reduce((n,p)=>n+p.vertices,0)>40000||new TextEncoder().encode(JSON.stringify(document)).byteLength>1500000)fail('AREA_SET_LIMIT','model');
 for(const area of areas)if(!cityById.has(area.cityId))fail('AREA_REFERENCE_MISSING','area.cityId');
 const airportCodes=new Set<string>();for(const airport of airports){if(!cityById.has(airport.cityId))fail('AREA_REFERENCE_MISSING','airport.cityId');if(airportCodes.has(airport.iata))fail('AREA_AIRPORT_CODE_DUPLICATE','airport.iata');airportCodes.add(airport.iata);for(const id of airport.areaIds)if(areaById.get(id)?.cityId!==airport.cityId)fail('AREA_AIRPORT_ZONE_INVALID','airport.areaIds');if(!airport.areaIds.some(id=>preparedAreaRelation(geometry.get(id)!,airport.point)!=='OUTSIDE'))fail('AREA_AIRPORT_ZONE_INVALID','airport.point');}
 for(const route of routes)for(const end of [route.from,route.to])for(const id of end.ids)if(!(end.kind==='AREAS'?areaById:airportById).has(id))fail('AREA_REFERENCE_MISSING','route.'+end.kind);
 for(const binding of bindings)for(const id of binding.routeIds)if(!routeById.has(id))fail('AREA_REFERENCE_MISSING','binding.routeIds');
 return {document,cities:cityById,areas:areaById,airports:airportById,routes:routeById,geometry};
}
export const normalizeServiceAreas=(value:unknown)=>compileServiceAreas(value).document;
export function normalizeResolvedAreaLocation(value:any):AreaLocation{
 if(value?.kind==='AIRPORT'){fields(value,['kind','airportId'],'location');return {kind:'AIRPORT',airportId:areaId(value.airportId,'location.airportId')};}
 fields(value,['kind','placeId','address','countryCode','point','provider'],'location');if(value.kind!=='PLACE')fail('AREA_LOCATION_INVALID','location.kind');return {kind:'PLACE',placeId:areaId(value.placeId,'location.placeId'),address:text(value.address,500,'location.address'),countryCode:country(value.countryCode,'location.countryCode'),point:normalizeAreaPoint(value.point),provider:text(value.provider,100,'location.provider')};
}
type ClassifiedAreaLocation={kind:'PLACE'|'AIRPORT';id:string;address:string;countryCode:string;point:AreaPoint;provider:string;areaIds:string[];airportIds:string[]};
function classifyLocation(compiled:CompiledServiceAreas,input:any,locale:AreaLocale):ClassifiedAreaLocation{
 const value=normalizeResolvedAreaLocation(input);let selected:{kind:'PLACE'|'AIRPORT';id:string;address:string;countryCode:string;point:AreaPoint;provider:string};
 if(value.kind==='AIRPORT'){
  const a=compiled.airports.get(value.airportId),city=a?compiled.cities.get(a.cityId):null;if(!a||a.status!=='ACTIVE'||city?.status!=='ACTIVE')fail('AREA_AIRPORT_UNAVAILABLE','location.airportId',409);
  selected={kind:'AIRPORT',id:a.id,address:a.name[locale]+' ('+a.iata+')',countryCode:city.countryCode,point:a.point,provider:'JHT_AIRPORT'};
 }else selected={kind:'PLACE',id:value.placeId,address:value.address,countryCode:value.countryCode,point:value.point,provider:value.provider};
 const areaIds=[] as string[];for(const area of compiled.document.areas){const city=compiled.cities.get(area.cityId)!;if(area.status==='ACTIVE'&&city.status==='ACTIVE'&&city.countryCode===selected.countryCode&&preparedAreaRelation(compiled.geometry.get(area.id)!,selected.point)!=='OUTSIDE')areaIds.push(area.id);}
 const airportIds=compiled.document.airports.filter(a=>a.status==='ACTIVE'&&compiled.cities.get(a.cityId)!.status==='ACTIVE'&&a.areaIds.some(id=>areaIds.includes(id))).map(a=>a.id);
 if(value.kind==='AIRPORT'&&!airportIds.includes(value.airportId))fail('AREA_AIRPORT_UNAVAILABLE','location.airportId',409);
 return {...selected,point:{...selected.point},areaIds,airportIds};
}
function matches(end:AreaRouteEnd,location:ClassifiedAreaLocation){return end.ids.some(id=>(end.kind==='AREAS'?location.areaIds:location.airportIds).includes(id));}
export function calculateAreaFee(fee:AreaFee,base:{currency:string;netMinor:number}){
 const c=currency(base.currency,'base.currency'),minor=integer(base.netMinor,0,1000000000000,'base.netMinor'),normalized=normalizeAreaFee(fee);
 if(normalized.mode==='NONE')return {currency:c,minor:0};if(normalized.mode==='FIXED')return {currency:normalized.currency,minor:normalized.minor};
 const result=Number((BigInt(minor)*BigInt(normalized.basisPoints)+BigInt(5000))/BigInt(10000));if(!Number.isSafeInteger(result)||result>1000000000000)fail('AREA_FEE_LIMIT');return {currency:c,minor:result};
}
/** Bound products fail closed outside their configured routes. Lower priority number wins; an equal-priority match is an operator configuration conflict, never an arbitrary price. */
export function evaluateServiceAreaRoute(compiled:CompiledServiceAreas,target:{productId:string;optionId:string},input:{from:AreaLocation;to:AreaLocation},base:{currency:string;netMinor:number},locale:AreaLocale='en'){
 if(!areaLocales.includes(locale))fail('AREA_LOCALE_INVALID');fields(target,['productId','optionId'],'target');areaId(target.productId,'target.productId');if(target.optionId!=='')areaId(target.optionId,'target.optionId');const binding=compiled.document.bindings.find(b=>b.productId===target.productId&&b.optionId===target.optionId);if(!binding)fail('AREA_PRODUCT_NOT_BOUND','target',409);fields(input,['from','to'],'selection');
 const from=classifyLocation(compiled,input.from,locale),to=classifyLocation(compiled,input.to,locale),candidates=[] as {route:AreaRoute;reversed:boolean}[];
 for(const id of binding.routeIds){const route=compiled.routes.get(id);if(!route)fail('AREA_REFERENCE_MISSING','binding.routeIds');if(route.status!=='ACTIVE')continue;if(matches(route.from,from)&&matches(route.to,to))candidates.push({route,reversed:false});else if(route.direction==='EITHER'&&matches(route.from,to)&&matches(route.to,from))candidates.push({route,reversed:true});}
 if(!candidates.length)fail('AREA_ROUTE_UNAVAILABLE','selection',409);candidates.sort((a,b)=>a.route.priority-b.route.priority);if(candidates[1]?.route.priority===candidates[0].route.priority)fail('AREA_ROUTE_AMBIGUOUS','selection',409);
 const selected=candidates[0];return {from,to,route:structuredClone(selected.route),reversed:selected.reversed,fee:calculateAreaFee(selected.route.fee,base),calculation:'One selected route fee per booking. Lower numeric priority wins. Fixed minor-unit fee or percentage of the already priced source-currency net base; no distance estimate or external price is inferred.'};
}
