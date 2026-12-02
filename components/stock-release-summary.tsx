'use client';
import {reservationStockGroups} from '@/lib/reservation-display';
import {formatOperationMessage} from '@/lib/operations-locale';
import {useI18n} from './i18n';
export default function StockReleaseSummary({snapshot,release}:{snapshot:any;release:boolean}){
 const {t,locale}=useI18n(),stocks=reservationStockGroups(snapshot);
 if(!release)return <p>{t('기존 재고 점유량을 유지하고 파트너 예약 내역에 확정 상태를 표시합니다.')}</p>;
 return stocks.length?<ul className="stock-release-summary">{stocks.map((stock:any)=><li key={stock.poolId+':'+stock.slotId}>{formatOperationMessage(locale,'{0} · {1}{2}의 점유를 해제합니다. 같은 재고를 사용하는 다른 패키지·옵션에 자동 반영됩니다.',[stock.poolName,stock.quantity,' '+t(stock.unitLabel)])}</li>)}</ul>:<p>{formatOperationMessage(locale,'이 예약의 재고 {0}{1} 점유를 해제합니다.',[snapshot.quantity,' '+t(snapshot.product.unit==='PERSON'?'명':'개')])}</p>;
}
