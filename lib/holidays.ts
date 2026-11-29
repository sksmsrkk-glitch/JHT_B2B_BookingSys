import data from './holiday-data.json';
import type {Locale} from './i18n-data';
import {parseCalendarDate} from './calendar-locale';
export const holidayCountries=['KR','US','CN','JP','ID','ES'] as const;
export type HolidayCountry=typeof holidayCountries[number];
export const defaultHolidayCountry:Record<Locale,HolidayCountry>={ko:'KR',en:'US','zh-CN':'CN',ja:'JP',id:'ID',es:'ES'};
export const isHolidayCountry=(s:unknown):s is HolidayCountry=>typeof s==='string'&&(holidayCountries as readonly string[]).includes(s);
type Entry={date:string;key:string;kind:'PUBLIC'|'COLLECTIVE';substitute?:boolean};
type Year={quality:'REVIEWED'|'PROVISIONAL'|'UNAVAILABLE';sources:string[];working:string[];days:Entry[]};
const countries=data.countries as unknown as Record<HolidayCountry,Record<string,Year>>,names=data.names as Record<string,string[]>;
export const holidayReviewedOn=data.reviewedOn;
export function holidayYear(country:HolidayCountry,year:number):Year{return countries[country]?.[String(year)]??{quality:'UNAVAILABLE',sources:[],working:[],days:[]};}
export function holidayName(country:HolidayCountry,key:string,locale:Locale){const index=['ko','en','zh-CN','ja','id','es'].indexOf(locale),row=names[country+':'+key]??names[key];return row?.[index]??row?.[1]??key;}
export function holidayDay(date:string,country:HolidayCountry,locale:Locale){const parsed=parseCalendarDate(date),year=holidayYear(country,Number(date.slice(0,4))),working=year.working.includes(date),weekend=!!parsed&&[0,6].includes(parsed.getUTCDay());return {weekend,working,holiday:!working&&year.days.some(d=>d.date===date),entries:working?[]:year.days.filter(d=>d.date===date).map(d=>({...d,name:holidayName(country,d.key,locale)}))};}
export function countryName(country:HolidayCountry,locale:Locale){return new Intl.DisplayNames([locale],{type:'region'}).of(country)??country;}
