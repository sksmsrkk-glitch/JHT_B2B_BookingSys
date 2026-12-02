'use client';
import {reservationDisplaySnapshot} from '@/lib/reservation-display';

import {travelerFieldDefinitions,orderFieldDefinitions,type BookingAnswers,type BookingRequirements} from '@/lib/booking-requirements';
import {useI18n} from './i18n';
export default function BookingIntakeDetail({snapshot}:{snapshot:any}){const {t,locale}=useI18n();snapshot=reservationDisplaySnapshot(snapshot,locale);const answers=snapshot?.bookingAnswers as BookingAnswers|undefined,r=snapshot?.bookingRequirements as BookingRequirements|undefined;if(!answers)return null;
 const rows=(values:Record<string,string>,fields:typeof travelerFieldDefinitions)=><dl>{fields.filter(d=>values[d.id]).map(d=><div className="intake-detail-row" key={d.id}><dt>{t(d.label)}</dt><dd>{d.kind==='BRANCH'?(r?.branches.find(b=>b.id===values[d.id])?.name??values[d.id]):values[d.id]}</dd></div>)}</dl>;
 return <section className="booking-intake-detail"><h4>{t('예약 당시 여행자·추가 정보')}</h4>{answers.travelers.map((guest,i)=><details key={i} open={i===0||undefined}><summary>{t('여행자')} {i+1}</summary>{rows(guest,travelerFieldDefinitions)}</details>)}{!!Object.keys(answers.order).length&&<><h5>{t('예약 전체 정보')}</h5>{rows(answers.order,orderFieldDefinitions)}</>}{answers.contact&&<><h5>{t('현장 연락 담당자')}</h5><dl><dt>{t('현장 담당자 이름')}</dt><dd>{answers.contact.name}</dd><dt>{t('현장 담당자 전화번호')}</dt><dd>{answers.contact.phone}</dd>{answers.contact.email&&<><dt>{t('현장 담당자 이메일')}</dt><dd>{answers.contact.email}</dd></>}</dl></>}</section>;
}
