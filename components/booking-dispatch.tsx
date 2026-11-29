'use client';
import '@/app/dispatch.css';
import {lazy,Suspense,useState} from 'react';
import {useI18n} from './i18n';
import {useAdminPermissions} from './admin-permissions';
import {dispatchLabels} from '@/lib/dispatch-types';
import DispatchEditor from './dispatch-editor';
const BookingResourceReservations=lazy(()=>import('./booking-resource-reservations'));
export default function BookingDispatch({booking:b,data,onRefresh,openCancellation}:{booking:any;data:any;onRefresh:()=>Promise<any>;openCancellation:boolean}){const {t:tr,locale:uiLocale}=useI18n();

 const {t,locale}=useI18n(),{can}=useAdminPermissions(),[editor,setEditor]=useState<any>(null),[resourcesOpen,setResourcesOpen]=useState(false);if(!data)return null;const internal=data.mode==='INTERNAL',a=data.assignment,d=internal?a?.details:a;if(!internal&&!a)return null;
 const rows=[{id:b.id,reference:b.reference,serviceDate:b.service_date,timezone:b.snapshot.timezone??'Asia/Seoul',productTitle:b.product_title,bookingVersion:b.statusVersion,assignment:a}],editable=internal&&can('dispatch.write')&&['REQUESTED','CONFIRMED'].includes(b.status);
 const person=(p:any,label:string)=>p&&(p.name||p.phone||p.imValue)?<div><dt>{t(label)}</dt><dd>{p.name}{p.phone&&<span>{p.dialCode} {p.phone}</span>}{p.imValue&&<span>{p.imType} · {p.imValue}</span>}</dd></div>:null;
 return <section className="booking-dispatch"><div className="reservation-section-title"><h4>{t('배정·미팅 안내')}</h4>{internal&&<span>{tr(dispatchLabels[(a?.status??'UNASSIGNED') as keyof typeof dispatchLabels])}</span>}</div>{d?<dl>{internal&&<><div><dt>{t("공급사")}</dt><dd>{d.supplier?.name||'—'}<span>{d.resource?.name}</span></dd></div><div><dt>{t("공개 설정")}</dt><dd>{d.shareWithPartner?t('배정 완료·예약 확정 시 파트너 공개'):t('내부 전용')}</dd></div></>}{person(d.driver,tr("기사"))}{person(d.guide,tr("가이드"))}<div><dt>{t('차량번호')}</dt><dd>{d.licensePlate||'—'}</dd></div><div><dt>{t('서비스 언어')}</dt><dd>{d.language||'—'}</dd></div><div><dt>{t('픽업 시각')}</dt><dd>{d.pickupTime||'—'} · {b.snapshot.timezone??'Asia/Seoul'}</dd></div><div><dt>{t('그룹번호')}</dt><dd>{d.groupNumber||'—'}</dd></div><div className="dispatch-wide"><dt>{t('미팅 안내')}</dt><dd>{d.meetingNote||'—'}</dd></div>{internal&&<div className="dispatch-wide"><dt>{t("내부 배정 메모")}</dt><dd>{d.internalNote||'—'}</dd></div>}</dl>:<p>{t("등록된 배정이 없습니다.")}</p>}
 {editable&&<div className="dispatch-buttons"><button className="button secondary" disabled={openCancellation} onClick={()=>setEditor({clear:false})}>{t("배정 편집")}</button>{['DRAFT','ASSIGNED'].includes(a?.status)&&<button className="button secondary" onClick={()=>setEditor({clear:true})}>{t("배정 해제")}</button>}</div>}{internal&&openCancellation&&<p className="cm-hint">{t("취소 요청 검토 중에는 새 배정·변경을 할 수 없습니다. 기존 배정 해제만 가능합니다.")}</p>}
 {internal&&data.history?.length>0&&<details><summary>{t("배정 변경 이력 · 최근 50건")}</summary>{data.history.map((e:any)=><article className="dispatch-history" key={e.id}><strong>{({SAVE:tr("배정 저장"),CLEAR:tr("배정 해제"),BOOKING_CLOSED:tr("예약 종료로 배정 무효"),AMENDMENT_REVIEW:tr("예약 변경으로 배정 재검토")} as any)[e.operation]??e.operation}</strong><p>{new Date(e.createdAt).toLocaleString(locale,{timeZone:'Asia/Seoul'})} · {e.actor}</p><p>{e.reason}</p><details><summary>{t("변경 전·후")}</summary><pre>{JSON.stringify({before:e.before,after:e.after},null,2)}</pre></details></article>)}</details>}
 {editor&&<DispatchEditor rows={rows} clear={editor.clear} onClose={()=>setEditor(null)} onSaved={()=>onRefresh()}/>}
 {internal&&<button className="button secondary" onClick={()=>setResourcesOpen(true)}>{t('자원 점유 · 내부 일정')}</button>}
 {internal&&resourcesOpen&&<Suspense fallback={<p role="status">{t('화면을 불러오는 중입니다.')}</p>}><BookingResourceReservations key={b.id} booking={b}/></Suspense>}
 </section>;
}
