'use client';
import {useI18n} from './i18n';
import {confirmationModes,redeemMethods,transferModes,voucherSources,type FrozenPackageOperations} from '@/lib/package-operations';
import {ticketDisclosure} from '@/lib/ticket-labels';
export function PackageOperationsSummary({operations}:{operations?:FrozenPackageOperations|null}){
 const{t,locale}=useI18n();if(!operations)return null;const p=operations.policy,stamp=(n:number)=>new Date(n).toLocaleString(locale,{timeZone:operations.timezone});
 return <section className="package-operations-summary"><h4>{t('패키지 운영 조건')}</h4><dl><dt>{t('티켓 출처')}</dt><dd>{t(voucherSources[p.voucherSource??'SYSTEM'])}</dd><dt>{t('확정 방식')}</dt><dd>{t(confirmationModes[p.confirmation])}</dd><dt>{t('코드 발행 단위')}</dt><dd>{t(redeemMethods[p.redeemMethod])}</dd><dt>{t('유효기간')}</dt><dd>{stamp(operations.validFrom)} — {stamp(operations.validUntil)} · {operations.timezone} · {t('종료 시각 미포함')}</dd><dt>{t('픽업 안내')}</dt><dd>{t(transferModes[p.transfer])}{p.transferInstructions&&<p>{p.transferInstructions}</p>}</dd></dl><p className="cm-hint">{t(p.voucherSource==='PER_ORDER'?'확정 후 담당자가 공급사 원본을 확인하여 제공합니다. 예약 확정과 원본 파일 발행은 별도입니다.':p.voucherSource==='PRELOADED'?'공급사 원본 코드를 사용합니다. 접수 시 티켓을 확보하고 확정 후 코드를 안내합니다.':ticketDisclosure)}</p></section>
}
export {default} from './supplier-package-editor';
