'use client';
import {useI18n,LanguageSwitcher} from './i18n';
import {Brand} from './shared';
import {adminDeniedText} from '@/lib/external-access-navigation';
export function AdminAccessMessage(){const {locale,t}=useI18n();return <section className="access-denied"><h1>{adminDeniedText(locale,'heading')}</h1><p>{adminDeniedText(locale,'body')}</p><a className="button" href="/catalog">{t('상품 둘러보기')}</a></section>;}
export default function AdminAccessDenied(){return <><header className="header"><div className="header-inner"><Brand/><LanguageSwitcher/></div></header><main><AdminAccessMessage/></main></>;}
