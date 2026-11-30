import type {Locale} from './i18n-data';
// Keep the initial portal navigation independent of the deferred editor/map label dictionary.
export const serviceAreaTitles=['서비스 지역·공항·경로','Service areas, airports and routes','服务区域、机场与路线','サービス地域・空港・経路','Wilayah layanan, bandara, dan rute','Áreas de servicio, aeropuertos y rutas'] as const;
export const serviceAreaTitle=(locale:Locale)=>serviceAreaTitles[(['ko','en','zh-CN','ja','id','es'] as const).indexOf(locale)]??serviceAreaTitles[1];
