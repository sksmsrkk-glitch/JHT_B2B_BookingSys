import type {Locale} from './i18n-data';
// The shell needs only this title; defer the complete history/editor dictionary.
export const quoteLogTitleRows=['운송 견적 조회 이력','Transfer quote history','接送报价记录','送迎見積履歴','Riwayat penawaran transfer','Historial de cotizaciones de traslado'] as const;
export function quoteLogTitle(locale:Locale){return quoteLogTitleRows[(['ko','en','zh-CN','ja','id','es'] as const).indexOf(locale)]??quoteLogTitleRows[1];}
