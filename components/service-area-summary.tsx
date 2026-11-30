'use client';
import '@/app/service-area-booking.css';
import {serviceAreaDocumentFields} from '@/lib/service-area-document';
import {useI18n} from './i18n';
export default function ServiceAreaSummary({snapshot}:{snapshot:any}){const {locale}=useI18n();if(!snapshot?.serviceArea)return null;const rows=serviceAreaDocumentFields(snapshot,locale);return <section className="cm-price-breakdown service-area-summary"><h4>{snapshot.serviceArea.route.name[locale]}</h4><dl>{rows.filter((_,index)=>index!==2).map(([label,value])=><div key={label}><dt>{label}</dt><dd style={{whiteSpace:'pre-line',overflowWrap:'anywhere'}}>{value}</dd></div>)}</dl></section>;}
