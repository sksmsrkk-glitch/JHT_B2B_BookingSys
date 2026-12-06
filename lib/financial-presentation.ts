import {translateText,type Locale} from './i18n-data';
const labels:Record<string,string>={BANK:'은행 이체',CARD:'카드',CASH:'현금',OTHER:'기타',ACTIVE:'사용 중',VOID:'정정 완료',PARTIALLY_VOID:'일부 정정됨',REQUESTED:'접수',CONFIRMED:'확정',CANCELLED:'취소',REJECTED:'반려'};
/** Translate known display codes without changing request values or employee-entered content. */
export function financialCodeText(locale:Locale,value:string){return labels[value]?translateText(labels[value],locale):value;}
