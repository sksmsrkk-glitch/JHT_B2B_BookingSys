import {SiteCustomPage} from '@/components/site-content-public';
import {publicSiteContent} from '@/lib/site-content-public';
import {isLocale} from '@/lib/i18n-data';
import {headers} from 'next/headers';
import {notFound} from 'next/navigation';
export const dynamic='force-dynamic';
export default async function Page({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{lang?:string}>}){
 const {slug}=await params,query=await searchParams;if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||slug.length>100)notFound();
 const locale=query.lang&&isLocale(query.lang)?query.lang:'en',requestHeaders=await headers(),surface=requestHeaders.get('sec-ch-ua-mobile')==='?1'||/Mobile|Android|iPhone|iPad/i.test(requestHeaders.get('user-agent')??'')?'MOBILE':'DESKTOP';
 const result=await publicSiteContent({locale,surface,slug});
 // Viewport changes can select a different device edition after hydration. A URL
 // with no eligible edition on either device is a genuine server-side 404.
 if(!result.body.page){const alternate=await publicSiteContent({locale,surface:surface==='DESKTOP'?'MOBILE':'DESKTOP',slug});if(!alternate.body.page)notFound();}
 return <SiteCustomPage initialBody={result.body} initialLocale={locale}/>;
}
