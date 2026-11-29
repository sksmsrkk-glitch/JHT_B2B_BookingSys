'use client';
import {useI18n} from './i18n';
import {statusLabel} from '@/lib/reservation-status';
export default function StatusBadge({status}:{status:string}){const {t}=useI18n();return <span className={'status reservation-status '+status.toLowerCase()}>{t(statusLabel(status))}</span>;}
