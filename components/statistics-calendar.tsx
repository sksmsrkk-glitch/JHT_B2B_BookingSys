'use client';
import {useI18n} from './i18n';
import {SaleHolidayIndex,saleDayAttributes,useSaleHolidayCountry} from './admin-sale-calendar';
import {statisticsDate,statisticsNumber,statisticsOffset,statisticsText,statisticsWeekdays} from '@/lib/statistics-locale';
import {calendarMonth} from '@/lib/calendar-locale';
import {countryName,holidayCountries,holidayYear,isHolidayCountry} from '@/lib/holidays';
import type {CountView} from '@/lib/statistics-period';

export default function StatisticsCalendar({days,metric,label,view,from}:{days:any[];metric:string;label:string;view:CountView;from:string}){
 const {locale,t}=useI18n(),{country,choose}=useSaleHolidayCountry(),tr=(source:string)=>statisticsText(locale,source),number=(value:number)=>statisticsNumber(locale,value),year=holidayYear(country,Number(from.slice(0,4)));
 return <section className="statistics-calendar">
  <div className="statistics-calendar-heading"><strong>{view==='MONTH'?calendarMonth(from,locale):tr('월요일~일요일 주간')}</strong><label className="sale-calendar-country">{t('휴일 기준 국가')}<select aria-label={t('휴일 기준 국가')} value={country} onChange={event=>{if(isHolidayCountry(event.target.value))choose(event.target.value)}}>{holidayCountries.map(code=><option key={code} value={code}>{countryName(code,locale)}</option>)}</select></label></div>
  <p className="statistics-holiday-legend"><span>● {t('주말')} · {t('공휴일')}</span> · {countryName(country,locale)} · {t(year.quality==='UNAVAILABLE'?'해당 연도 공휴일 자료가 없습니다.':year.quality==='PROVISIONAL'?'잠정 공휴일 · 공식 발표 확인 필요':'전국 공휴일 · 지역 휴일 별도')}</p>
  <div className="count-calendar-scroll"><div className="count-calendar" role="group" aria-label={tr('이용일별 통계 달력')}>
   {statisticsWeekdays(locale,view).map(day=><span className="count-weekday" key={day.day} data-weekend={[0,6].includes(day.day)||undefined}>{day.label}</span>)}
   {Array.from({length:statisticsOffset(locale,view,from)},(_,i)=><span key={'blank'+i} aria-hidden="true"/>)}
   {days.map(day=><article key={day.date} {...saleDayAttributes(day.date,country,locale)}><time dateTime={day.date} title={statisticsDate(locale,day.date,true)}>{statisticsDate(locale,day.date)}</time><SaleHolidayIndex date={day.date} country={country}/><strong>{number(day[metric])}</strong><span>{label}</span><small>{tr('예약')} {number(day.bookings)} {tr('· 수량')} {number(day.quantity)} {tr('· 인원')} {number(day.travelers)}</small></article>)}
  </div></div>
  <p>{tr('휴일 표시는 집계 날짜·수치·예약 상태를 변경하지 않습니다.')}</p>
 </section>;
}
