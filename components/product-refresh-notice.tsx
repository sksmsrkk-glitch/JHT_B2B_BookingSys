'use client';
import {useI18n} from './i18n';
export default function ProductRefreshNotice({loading,error,onRetry}:{loading?:boolean;error?:string;onRetry?:()=>void}){const {t}=useI18n();return <>{loading&&<p role="status">{t('상품을 불러오는 중입니다.')}</p>}{error&&<div className="alert error" role="alert"><p>{t(error)}</p>{onRetry&&<button type="button" className="button secondary" onClick={onRetry}>{t('새로고침')}</button>}</div>}</>;}
