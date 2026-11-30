import {minorText} from './procurement-types';
import {areaLocales,type AreaLocale} from './service-area-core';
const words={from:['출발지','Origin','出发地','出発地','Asal','Origen'],to:['도착지','Destination','目的地','目的地','Tujuan','Destino'],route:['운송 경로','Transfer route','接送路线','送迎経路','Rute transfer','Ruta de traslado'],fee:['지역 추가요금','Area surcharge','区域附加费','地域追加料金','Biaya tambahan wilayah','Recargo de área']} as const;
export function serviceAreaExportHeading(field:string,locale:AreaLocale){const key=({serviceOrigin:'from',serviceDestination:'to',serviceRoute:'route',serviceAreaFee:'fee'} as Record<string,keyof typeof words>)[field];return key?words[key][areaLocales.indexOf(locale)]:null;}
export function serviceAreaDocumentFields(snapshot:any,language?:string):[string,string][]{
 const area=snapshot?.serviceArea;if(!area)return [];const locale:AreaLocale=areaLocales.includes(language as AreaLocale)?language as AreaLocale:areaLocales.includes(area.locale)?area.locale:'en',index=areaLocales.indexOf(locale),place=(value:any)=>{const airport=value.kind==='AIRPORT'?area.airports?.find((a:any)=>a.id===value.id):null;return (airport?airport.name[locale]+' ('+airport.iata+')':value.address)+'\n'+value.point.lat+', '+value.point.lng;};
 return [[words.from[index],place(area.from)],[words.to[index],place(area.to)],[words.route[index],area.route.name[locale]],[words.fee[index],area.fee.currency+' '+minorText(area.fee.minor,area.fee.currency)+' = KRW '+area.feeKrw+(area.fee.currency!=='KRW'&&area.fee.fx?' (FX '+area.fee.fx.rate+')':'')]];
}
