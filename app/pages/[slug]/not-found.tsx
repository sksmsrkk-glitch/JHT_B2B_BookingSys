'use client';
import {useI18n} from '@/components/i18n';
import {Brand} from '@/components/shared';
import {siteContentText} from '@/lib/site-content-messages';
export default function NotFound(){const {locale}=useI18n();return <><header className="header"><div className="header-inner"><Brand/></div></header><main className="empty"><h1>{siteContentText(locale,'unavailable')}</h1><a className="button secondary" href={'/catalog?lang='+encodeURIComponent(locale)}>{siteContentText(locale,'allProducts')}</a></main></>;}
