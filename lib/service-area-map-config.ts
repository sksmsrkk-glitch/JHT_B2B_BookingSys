import {env} from 'cloudflare:workers';
import {AppError} from './booking-logic';
const escape=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function serviceAreaMapConfig(){
 const values=env as unknown as Record<string,unknown>,custom=values.PUBLIC_MAP_TILE_URL;
 if(custom===undefined||custom==='')return {tileUrl:'https://tile.openstreetmap.org/{z}/{x}/{y}.png',attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'};
 if(typeof custom!=='string'||custom.length>1000||!custom.startsWith('https://')||!['{z}','{x}','{y}'].every(k=>custom.includes(k)))throw new AppError('AREA_MAP_CONFIGURATION_INVALID',503);
 let url:URL;try{url=new URL(custom);}catch{throw new AppError('AREA_MAP_CONFIGURATION_INVALID',503);}if(url.username||url.password||url.hash)throw new AppError('AREA_MAP_CONFIGURATION_INVALID',503);
 const label=values.PUBLIC_MAP_ATTRIBUTION;if(typeof label!=='string'||!label.trim()||label.length>500)throw new AppError('AREA_MAP_CONFIGURATION_INVALID',503);
 return {tileUrl:custom,attribution:escape(label)};
}
