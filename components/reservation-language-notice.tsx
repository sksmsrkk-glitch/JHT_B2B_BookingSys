'use client';
import {useI18n} from './i18n';
import {reservationDisplayNeedsNotice} from '@/lib/reservation-display';
const copy:Record<string,string>={ko:'일부 내용은 예약 당시 원문으로 표시됩니다. 조건이 불분명하면 담당자에게 확인해 주세요.',en:'Some details are shown in the original booking language. Ask your operator if any terms are unclear.','zh-CN':'部分内容以预订时的原文显示。如有条款不明确，请向负责人员确认。',ja:'一部は予約時の原文で表示されています。条件が不明な場合は担当者にご確認ください。',id:'Sebagian detail ditampilkan dalam bahasa asli pemesanan. Hubungi operator jika ada ketentuan yang kurang jelas.',es:'Algunos detalles se muestran en el idioma original de la reserva. Consulte con su operador si alguna condición no está clara.'};
export default function ReservationLanguageNotice({snapshot}:{snapshot:any}){const {locale}=useI18n();if(!reservationDisplayNeedsNotice(snapshot,locale))return null;return <p className="cm-hint" role="note">{copy[locale]??copy.en}</p>;}
