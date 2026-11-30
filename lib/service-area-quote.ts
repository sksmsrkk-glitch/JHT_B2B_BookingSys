import {AppError,digest} from './booking-logic';
import {compileServiceAreas,evaluateServiceAreaRoute,areaLocales,ServiceAreaError} from './service-area-core';
import {AreaGeometryError} from './service-area-geometry';
import {serviceAreaDatabase,serviceAreaSource} from './service-area-state';
import {resolveAreaSelection,type AreaQuoteActor} from './service-area-places';
import {convertCost,currencyDigits,decimalInteger} from './procurement-types';
import type {BatchPricingContext} from './commerce';
export async function serviceAreaQuoteSource(){const state=await serviceAreaSource();return {...state,compiled:null as ReturnType<typeof compileServiceAreas>|null,hashes:new Map<string,Promise<string>>()};}
export async function withServiceArea(base:any,input:any,context?:BatchPricingContext,actor?:AreaQuoteActor){
 try{
  const state=await(context?(context.serviceAreaData??=serviceAreaQuoteSource()):serviceAreaQuoteSource());if(state.revision!==base.commerceRevision)throw new AppError('AREA_CONDITIONS_CHANGED',409);
  const target={productId:base.product.id,optionId:base.selection?.optionId??''},binding=state.document.bindings.find(b=>b.productId===target.productId&&b.optionId===target.optionId);if(!binding){if(input.serviceArea!==undefined&&input.serviceArea!==null)throw new AppError('AREA_PRODUCT_NOT_BOUND',409);return base;}
  if(!actor)throw new AppError('AREA_LOCATION_IDENTITY_REQUIRED',403);if(input.serviceArea===undefined||input.serviceArea===null)throw new AppError('AREA_SELECTION_REQUIRED');
  const places=await resolveAreaSelection(input.serviceArea,actor),locale=input.locale??'en';if(!areaLocales.includes(locale))throw new AppError('AREA_LOCALE_INVALID');
  const sourceCurrency=base.pricing.sourceCurrency;let netMinor:number;try{netMinor=decimalInteger(String(base.pricing.net),currencyDigits[sourceCurrency]);}catch{throw new AppError('AREA_FEE_BASE_INVALID',409);}
  const compiled=state.compiled??=compileServiceAreas(state.document),result=evaluateServiceAreaRoute(compiled,target,{from:places.from,to:places.to},{currency:sourceCurrency,netMinor},locale),currency=result.fee.currency,day=context?.bookingDate??new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(Date.now());let fx:any=null,micros=1000000,feeKrw=0;
  if(currency==='KRW')fx={currency:'KRW',rate:1,from:'0000-01-01',to:'9999-12-31',source:'KRW'};
  else if(result.fee.minor){const rates=context?.rates??(await serviceAreaDatabase().prepare('SELECT document FROM exchange_rates').all<any>()).results.map(r=>JSON.parse(r.document));fx=rates.find((r:any)=>r.currency===currency);if(!fx||day<fx.from||day>fx.to||typeof fx.rate!=='number'||!Number.isFinite(fx.rate)||fx.rate<=0)throw new AppError('AREA_FX_UNAVAILABLE',409);micros=Math.round(fx.rate*1000000);if(!Number.isSafeInteger(micros)||micros<=0)throw new AppError('AREA_FX_UNAVAILABLE',409);}
  try{feeKrw=convertCost(result.fee.minor,currency,micros);}catch{throw new AppError('AREA_FEE_LIMIT');}
  const total=base.total+feeKrw;if(!Number.isSafeInteger(total)||total>10000000000)throw new AppError('AREA_FEE_LIMIT');
  const ids=[...new Set([...result.from.areaIds,...result.to.areaIds])],areas=await Promise.all(ids.map(async id=>{const area=compiled.areas.get(id)!,city=compiled.cities.get(area.cityId)!;let hash=state.hashes.get(id);if(!hash){hash=digest(area.geometry);state.hashes.set(id,hash);}return {id,name:area.name,city:{id:city.id,name:city.name,countryCode:city.countryCode,timezone:city.timezone},geometryHash:await hash};})),airportIds=[...new Set([...result.from.airportIds,...result.to.airportIds])],airports=airportIds.map(id=>structuredClone(compiled.airports.get(id)!));
  return {...base,total,locale,bookingCutoffAt:Math.min(base.bookingCutoffAt??Infinity,places.validUntil??Infinity),serviceArea:{version:1,input:places.input,from:result.from,to:result.to,route:result.route,reversed:result.reversed,areas,airports,stateRevision:state.stateRevision,commerceRevision:state.revision,sourceBase:{currency:sourceCurrency,netMinor},fee:{...result.fee,fx:fx?{...structuredClone(fx),micros}:null,totalKrw:feeKrw},feeKrw,baseKrw:base.total,calculation:result.calculation,locale}};
 }catch(error){if(error instanceof ServiceAreaError||error instanceof AreaGeometryError)throw new AppError(error.code,error.status);throw error;}
}
