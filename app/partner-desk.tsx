'use client';
import {jobMonitorText} from '@/lib/job-monitor-messages';
import {reservationDisplaySnapshot} from '@/lib/reservation-display';
import BookingSearchForm from '@/components/booking-search-form';
import {bookingSearchCopy,bookingSearchProblem} from '@/lib/booking-search-copy';

import {FareSummary} from '@/components/fare-categories';
import {voucherWorkflowText} from '@/lib/voucher-workflow-messages';
import {voucherTemplateText} from '@/lib/voucher-template-messages';
import {referenceNumberText} from '@/lib/reference-number-messages';
import {AdminAccessMessage} from '@/components/admin-access-denied';
import SupportSessionGuard from '@/components/support-session-guard';
import {SiteHome,SiteNavigation,SiteNotices,SiteFooter} from '@/components/site-content-public';
import {siteContentText} from '@/lib/site-content-messages';

import ReferralBridge from '@/components/referral-bridge';
import {supplierTicketText} from '@/lib/supplier-ticket-messages';

import {FulfillmentBadge} from '@/components/booking-fulfillment';
import {fulfillmentLabels} from '@/lib/fulfillment-types';

import {exceptionText} from '@/lib/booking-exception-messages';
import {externalNav} from '@/lib/external-access-navigation';
import {agreementNavTitle} from '@/lib/agreement-navigation';
import {quoteLogTitle} from '@/lib/quote-log-navigation';
import {transferText} from '@/lib/transfer-messages';
import {poiLibraryText} from '@/lib/poi-library-messages';
import {serviceAreaTitle} from '@/lib/service-area-navigation';

import {LanguageSwitcher,useI18n} from '@/components/i18n';

import ProductDetails from '@/components/product-details';
import CatalogBrowser from '@/components/catalog-browser';

import {AdminPermissionsProvider} from '@/components/admin-permissions';
import {adminReadIdentity} from '@/components/admin-read';
import {supportAuthorityKey} from '@/lib/support-session';
import {useSessionScope,useSessionState} from '@/components/use-session-scope';
import {requestedAdminSection,adminSectionUrl,permittedAdminNavigation} from '@/lib/admin-navigation';
import {sectionPermissions,type Permission} from '@/lib/permissions';
import {lazy,Suspense,useEffect,useRef,useState} from 'react';
import {welcomeTextLabel} from '@/lib/welcome-board-messages';
import {siteEditorText} from '@/lib/site-content-editor-messages';
import DeferredScreen,{ScreenLoading,ScreenUnavailable} from '@/components/deferred-screen';
import StatusBadge from '@/components/reservation-status-badge';
const VoucherFinancePanel=lazy(()=>import('@/components/voucher-finance-panel'));
const VoucherTemplateAdmin=lazy(()=>import('@/components/voucher-template-admin'));
const AgreementAdmin=lazy(()=>import('@/components/agreement-admin'));
const SupplierAccessAdmin=lazy(()=>import('@/components/supplier-access-admin'));
const SupportAccessAdmin=lazy(()=>import('@/components/support-access-admin'));
const AddonAdmin=lazy(()=>import('@/components/addon-admin'));
const CouponAdmin=lazy(()=>import('@/components/coupon-admin'));
const AffiliateAdmin=lazy(()=>import('@/components/affiliate-admin'));
const FxAdmin=lazy(()=>import('@/components/fx-admin'));
const SupplierTicketAdmin=lazy(()=>import('@/components/supplier-ticket-admin'));
const TicketAdmin=lazy(()=>import('@/components/ticket-admin'));
const JobMonitor=lazy(()=>import('@/components/job-monitor'));
const BookingExports=lazy(()=>import('@/components/booking-exports'));
const FinancialStatistics=lazy(()=>import('@/components/financial-statistics'));
const TravelerStatistics=lazy(()=>import('@/components/traveler-statistics'));
const WorkflowBoard=lazy(()=>import('@/components/workflow-board'));
const BookingExceptions=lazy(()=>import('@/components/booking-exceptions'));
const ReferenceNumberAdmin=lazy(()=>import('@/components/reference-number-admin'));
const CatalogOrganization=lazy(()=>import('@/components/catalog-organization'));
const AgencyPricingAdmin=lazy(()=>import('@/components/agency-pricing'));
const MigrationAdmin=lazy(()=>import('@/components/migration-admin'));
const PhysicalResources=lazy(()=>import('@/components/physical-resources'));
const QuoteLogAdmin=lazy(()=>import('@/components/quote-log-admin'));
const TransferRuleAdmin=lazy(()=>import('@/components/transfer-rule-admin'));
const ChannelSkuAdmin=lazy(()=>import('@/components/channel-sku-admin'));
import {channelSkuText} from '@/lib/channel-sku-messages';
const TransferVehicleAdmin=lazy(()=>import('@/components/transfer-vehicle-admin'));
import {vehicleText}from'@/lib/transfer-vehicle-messages';
const PoiLibrary=lazy(()=>import('@/components/poi-library'));
const ServiceAreaAdmin=lazy(()=>import('@/components/service-area-admin'));
const DispatchBoard=lazy(()=>import('@/components/dispatch-board'));
const SupplierAdmin=lazy(()=>import('@/components/supplier-admin'));
const StaffAdmin=lazy(()=>import('@/components/staff-admin'));
const ChangeRequestQueue=lazy(()=>import('@/components/change-request-queue'));
const CancellationQueue=lazy(()=>import('@/components/cancellation-queue'));
const CommerceAdmin=lazy(()=>import('@/components/commerce-admin'));
const SellingAdmin=lazy(()=>import('@/components/selling-admin'));
const ProcurementBoard=lazy(()=>import('@/components/procurement-admin'));
const SupplierFinanceBoard=lazy(()=>import('@/components/procurement-admin').then(m=>({default:m.SupplierFinanceBoard})));
const PartnerAccounts=lazy(()=>import('@/components/partner-accounts'));
const AgencyAdmin=lazy(()=>import('@/components/partner-accounts').then(m=>({default:m.AgencyAdmin})));
const SettlementDashboard=lazy(()=>import('@/components/settlement-dashboard'));
const OrderList=lazy(()=>import('@/components/orders'));
const OrderDetail=lazy(()=>import('@/components/orders').then(m=>({default:m.OrderDetail})));
const BookingDetail=lazy(()=>import('@/components/booking-status'));
const WelcomeBoardAdmin=lazy(()=>import('@/components/welcome-board-admin'));
const SiteContentAdmin=lazy(()=>import('@/components/site-content-admin'));
import {ArrowRight,CalendarDays,Layers3,Check,CheckCircle2,ChevronRight,ClipboardList,Inbox,LayoutDashboard,Loader2,MapPin,MessageCircle,Package,Search,Settings,ShieldCheck,Users} from 'lucide-react';
import type {Product} from '@/lib/catalog';
import type {ProductCard} from '@/lib/catalog-public';
import {money,request} from '@/lib/client';
import {Brand,Connection,Empty,Landscape,Modal} from '@/components/shared';
import OrderCart,{type CartLine} from '@/components/order-cart';
import useOrderCart from '@/components/use-order-cart';

import Checkout from '@/components/checkout';
import {useProductLocale} from '@/components/use-product-locale';
import ProductRefreshNotice from '@/components/product-refresh-notice';
import Support from '@/components/support';

import {SelectionLabel} from '@/components/reservation-selection';

import DocumentSettings from '@/components/document-settings';
import {useCatalogBootstrap} from '@/components/use-catalog-bootstrap';
import {reservationReasonText,reservationStatuses,statusLabel,statusDescription} from '@/lib/reservation-status';
export default function PartnerDesk({view,catalogOnly=false}:{view:'catalog'|'bookings'|'admin'|'partner'|'settlements';catalogOnly?:boolean}){
 const {locale,t}=useI18n();
 const searchCopy=bookingSearchCopy(locale);
 const [boot,setBoot]=useState<any>(null),session=useSessionScope(adminReadIdentity(boot?.user));
 const [bookingPage,setBookingPage]=useSessionState(session,1),[listMeta,setListMeta]=useSessionState(session,()=>({total:0,pageSize:50}));
 const [previewProduct,setPreviewProduct]=useSessionState<Product|null>(session,null),[previewLoading,setPreviewLoading]=useSessionState(session,false);
 const detailTicket=useRef(0);
 useEffect(()=>{detailTicket.current++;setPreviewLoading(false)},[locale]);
 const [error,setError]=useSessionState(session,''),[notice,setNotice]=useSessionState(session,''),[selected,setSelected]=useSessionState<Product|null>(session,null),[receipt,setReceipt]=useSessionState<any>(session,null),[detail,setDetail]=useSessionState<any>(session,null);
 const reloadCatalog=useCatalogBootstrap(locale,setBoot,e=>setError(e.message));
 const [exportJobFocus,setExportJobFocus]=useSessionState(session,'');
 const [cartOpen,setCartOpen]=useSessionState(session,false),[orderId,setOrderId]=useSessionState(session,''),[editingLine,setEditingLine]=useSessionState<(CartLine&{reviewRevision:number})|null>(session,null);
 const [selectedLocale,setSelectedLocale]=useState(locale),[previewLocale,setPreviewLocale]=useState(locale);
 const selectedSource=useProductLocale(selected,selectedLocale,locale,boot?.user?.id??''),previewSource=useProductLocale(previewProduct,previewLocale,locale,boot?.user?.id??'');
 const cartController=useOrderCart(boot?.user?.id,!!boot?.partner?.canBook,locale),cart=cartController.cart.lines;
 const [items,setItems]=useSessionState<any[]>(session,()=>[]),[inquiries,setInquiries]=useSessionState<any[]>(session,()=>[]),[adminTab,setAdminTab]=useState('bookings'),[loading,setLoading]=useSessionState(session,false),[bookingSearch,setBookingSearch]=useSessionState<Record<string,string>>(session,()=>({q:''})),[support,setSupport]=useSessionState(session,false),[settings,setSettings]=useSessionState<any>(session,null),[statusFilter,setStatusFilter]=useSessionState(session,''),[fulfillmentFilter,setFulfillmentFilter]=useSessionState(session,'');
 useEffect(()=>{detailTicket.current++;setCartOpen(false);setEditingLine(null);setSelected(null);setPreviewProduct(null)},[session.key]);
 const editCartLine=async(key:string)=>{const saved=await cartController.save(),line=saved.lines.find((l:CartLine)=>l.key===key);if(!line)throw new Error('주문함 항목이 변경되었습니다. 다시 확인해 주세요.');const d=await request('/api/products/detail?'+new URLSearchParams({productId:line.snapshot.product.id,locale}));if(!d.product)throw new Error('이 상품은 현재 선택할 수 없습니다. 기존 항목을 삭제하고 다른 상품을 골라 주세요.');setEditingLine({...line,reviewRevision:saved.revision});setSelectedLocale(locale);setSelected(d.product);setCartOpen(false);};
 const can=(permission:Permission)=>boot?.user?.permissions?.includes(permission)??false;
 const loadTicket=useRef(0),refreshRef=useRef<(quiet?:boolean)=>Promise<void>>(async()=>{}),latestBookings=useRef({owner:session.owner,rows:new Map<string,any>()});
 if(latestBookings.current.owner!==session.owner)latestBookings.current={owner:session.owner,rows:new Map<string,any>()};
 const remember=(b:any)=>{if(!session.isCurrent())return b;const old=latestBookings.current.rows.get(b.id),latest=old&&(old.statusVersion>b.statusVersion||old.statusVersion===b.statusVersion&&(old.fulfillment?.revision??0)>(b.fulfillment?.revision??0))?old:b;latestBookings.current.rows.set(b.id,latest);return latest};
 useEffect(()=>{const section=requestedAdminSection(window.location.search);if(section)setAdminTab(section);},[locale]);
 const bookingSearchActive=Object.entries(bookingSearch).some(([key,value])=>value&&!(key==='referenceMatch'&&value==='CONTAINS'));
 const bookingSearchKey=JSON.stringify(bookingSearch);
 const applyBookingSearch=(next:Record<string,string>)=>{if(!session.isCurrent())return;loadTicket.current++;setItems([]);setListMeta({total:0,pageSize:50});setError('');setBookingPage(1);setBookingSearch({...next});if(JSON.stringify(next)===bookingSearchKey&&bookingPage===1)void refreshRef.current()};
 const bookingSearchForm=<BookingSearchForm key={session.key} value={bookingSearch} onApply={applyBookingSearch} can={can} staff={view==='admin'} partnerFinance={view==='bookings'&&boot?.partner?.kind==='MEMBER'&&boot.partner.canBook} disabled={loading}/>;
 const matchesOutcome=(b:any)=>{if(!fulfillmentFilter)return true;if(fulfillmentFilter==='REVIEW')return !!b.fulfillment?.needsReview;return (b.fulfillment?.state??'UNRECORDED')===fulfillmentFilter&&(fulfillmentFilter!=='UNRECORDED'||b.status==='CONFIRMED')};
 const refresh=async(quiet=false)=>{if(!session.isCurrent())return;const ticket=++loadTicket.current;if(!quiet){setLoading(true);setError('')}try{
  const merge=(incoming:any[])=>setItems(incoming.map(remember).filter(b=>(!statusFilter||b.status===statusFilter)&&matchesOutcome(b)));
  if(view==='admin'){const session=await request('/api/session'),allowed=(p:Permission)=>session.user?.permissions?.includes(p);if(ticket!==loadTicket.current)return;setBoot((old:any)=>({...old,...session}));const [a,b,c]=await Promise.all([allowed('bookings.read')?request('/api/admin/bookings?'+new URLSearchParams({...bookingSearch,status:statusFilter,fulfillment:fulfillmentFilter,page:String(bookingPage),locale,view:'summary-v1',filtersVersion:'1'}),undefined,undefined,session.user?.id):Promise.resolve({bookings:[],total:0,pageSize:50}),allowed('inquiries.read')?request('/api/admin/inquiries'):Promise.resolve({inquiries:[]}),allowed('settings.read')?request('/api/admin/settings'):Promise.resolve(null)]);if(ticket!==loadTicket.current)return;merge(a.bookings);setListMeta({total:Number(a.total),pageSize:Number(a.pageSize)});setInquiries(b.inquiries);setSettings(c)}
  else if(view==='bookings'){const a=await request('/api/bookings?'+new URLSearchParams({...bookingSearch,status:statusFilter,page:String(bookingPage),fulfillment:fulfillmentFilter,locale,view:'summary-v1',filtersVersion:'1'}),undefined,undefined,boot?.user?.id);if(ticket!==loadTicket.current)return;merge(a.bookings);setListMeta({total:Number(a.total),pageSize:Number(a.pageSize)})}
  if(ticket===loadTicket.current)setError('');
 }catch(e:any){if(ticket===loadTicket.current){setError(e.message);if([401,403].includes(e.status)){setItems([]);setInquiries([]);setSettings(null);setListMeta({total:0,pageSize:50})}}}finally{if(ticket===loadTicket.current)setLoading(false)}};
 refreshRef.current=refresh;
 useEffect(()=>{if(!boot?.user||!['admin','bookings'].includes(view))return;refreshRef.current();const sync=()=>{if(document.visibilityState==='visible')refreshRef.current(true)};const timer=setInterval(sync,15000);window.addEventListener('focus',sync);document.addEventListener('visibilitychange',sync);return()=>{loadTicket.current++;clearInterval(timer);window.removeEventListener('focus',sync);document.removeEventListener('visibilitychange',sync)}},[session.key,view,statusFilter,fulfillmentFilter,bookingPage,locale,bookingSearchKey]);
 const changed=(b:any)=>{if(!session.isCurrent())return;const previous=latestBookings.current.rows.get(b.id),current=remember(b),outcomeChanged=(previous?.fulfillment?.revision??0)!==(current.fulfillment?.revision??0);setItems(old=>old.map(x=>x.id===current.id?current:x).filter(x=>(!statusFilter||x.status===statusFilter)&&matchesOutcome(x)));if(outcomeChanged&&fulfillmentFilter||bookingSearchActive)refreshRef.current(true)};
 useEffect(()=>{if(!notice)return;const t=setTimeout(()=>setNotice(''),6000);return()=>clearTimeout(t)},[notice]);
 useEffect(()=>{if(view==='admin'&&boot?.user){const next=permittedAdminNavigation(window.location.href,adminTab,boot.user.permissions??[]);if(next.section!==adminTab){setAdminTab(next.section);if(next.href)window.history.replaceState(null,'',next.href)}}},[view,boot?.user?.permissions,adminTab]);
 useEffect(()=>{if(!boot?.user||view==='admin')return;const sync=()=>{if(document.visibilityState==='visible')request('/api/session').then(session=>setBoot((old:any)=>({...old,...session}))).catch(()=>{})};const timer=setInterval(sync,15000);window.addEventListener('focus',sync);return()=>{clearInterval(timer);window.removeEventListener('focus',sync)}},[view,boot?.user?.id]);
 const products:ProductCard[]=boot?.catalog??[];
 const signIn='/signin-with-chatgpt?return_to='+encodeURIComponent(view==='admin'?'/admin':view==='bookings'?'/my-bookings':view==='partner'?'/partner':view==='settlements'?'/settlements':'/');
 const startBooking=(p:Product)=>{if(!boot?.user){window.location.href=signIn;return}if(!boot.partner?.canBook){window.location.href='/partner';return}if(p.price===null&&!p.sellingModel?.enabled&&!p.hasDailyPrice){setSupport(true);return}setSelectedLocale(locale);setSelected(p)};
 const pager=boot?.user&&listMeta.total>listMeta.pageSize&&<div className="pagination"><button className="button secondary" disabled={loading||bookingPage===1} onClick={()=>setBookingPage(bookingPage-1)}>{t('이전')}</button><span>{bookingPage} / {Math.ceil(listMeta.total/listMeta.pageSize)} · {listMeta.total}</span><button className="button secondary" disabled={loading||bookingPage*listMeta.pageSize>=listMeta.total} onClick={()=>setBookingPage(bookingPage+1)}>{t('다음')}</button></div>;
 const book=async(p:ProductCard)=>{const ticket=++detailTicket.current;setPreviewLoading(true);setError('');try{const d=await request('/api/products/detail?'+new URLSearchParams({productId:p.id,locale}));if(ticket===detailTicket.current){setPreviewLocale(locale);setPreviewProduct(d.product)}}catch(e:any){if(ticket===detailTicket.current)setError(e.message)}finally{if(ticket===detailTicket.current)setPreviewLoading(false)}};
 const linkedProduct=useRef('');useEffect(()=>{if(view!=='catalog'||!boot)return;const id=new URLSearchParams(window.location.search).get('product');if(!id)return;const key=id+':'+locale;if(linkedProduct.current===key)return;linkedProduct.current=key;const product=products.find(p=>p.id===id);if(product)void book(product);else setError(siteContentText(locale,'unavailable'));},[boot,locale,view]);
 return <AdminPermissionsProvider user={boot?.user}><SupportSessionGuard grant={view==='admin'?boot?.user?.supportGrant:undefined}>
  <ReferralBridge user={boot?.user}/>
  <header className="header"><div className="header-inner"><Brand/>
   <nav aria-label={t("주 메뉴")}><SiteNavigation/><a className={view==='catalog'?'active':''} href="/">{t("상품 둘러보기")}</a><a className={view==='bookings'?'active':''} href="/my-bookings">{t("예약 내역")}</a><a href="/partner">{t("파트너 계정")}</a>{boot?.user?.isSupplier&&<a href="/supplier">{externalNav(locale,'supplier')}</a>}<a href="/settlements">{t("정산·인보이스")}</a><button onClick={()=>setSupport(true)}>{t("파트너 상담")}</button>{boot?.user?.isAdmin&&<a className={view==='admin'?'active':''} href="/admin">{t("어드민")}</a>}{boot?.user&&<button onClick={()=>setCartOpen(true)}>{t('주문함')} ({cart.length})</button>}</nav>
   <div className="user-menu"><LanguageSwitcher/>{boot?.user?<><span className="avatar">{boot.user.name?.slice(0,1)}</span><span className="user-name">{boot.user.name}</span><a className="text-link" href="/signout-with-chatgpt?return_to=/" target="_top">{t("로그아웃")}</a></>:<a className="button small" href={signIn} target="_top">{t("파트너 로그인")}</a>}</div>
  </div></header>
  {view!=='admin'&&<SiteNotices/>}
  {view==='admin'&&!boot?<main className="access-denied">{error?<ScreenUnavailable/>:<ScreenLoading/>}</main>:view==='admin'?<div className="admin-shell">
   <aside className="sidebar"><div className="sidebar-title">OPERATIONS</div>{[['job-monitor',ClipboardList,''],['channel-skus',Settings,''],['reference-numbers',Settings,''],['poi-library',MapPin,''],['service-areas',MapPin,''],['agreements',ShieldCheck,''],['supplier-access',Users,''],['support-access',ShieldCheck,''],['quote-logs',Search,'운송 견적 조회 이력'],['vehicle-mappings',Settings,''],['transfer-rules',Settings,'운송 규칙'],['resources',Users,'차량·기사·가이드 자원'],['exceptions',ShieldCheck,'Booking exception review'],['welcome-boards',ClipboardList,'Welcome boards'],['site-content',Layers3,'Site and page management'],['addons',Layers3,'Add-on management'],['agency-pricing',Layers3,'Agency pricing'],['supplier-tickets',ShieldCheck,'Supplier tickets'],['tickets',ShieldCheck,'JHT 이용권·검표'],['exports',ClipboardList,'예약 내보내기'],['financial-statistics',LayoutDashboard,'재무 통계·이익'],['statistics',LayoutDashboard,'상품별 이용 통계'],['operations',ClipboardList,'예약 운영 업무함'],['bookings',ClipboardList,'예약 목록'],['orders',ClipboardList,'여러 항목 주문'],['cancellations',ClipboardList,'취소 요청'],['changes',ClipboardList,'변경 요청'],['suppliers',Users,'공급사·상품 연결'],['procurement',ClipboardList,'공급사 발주·원가'],['payables',LayoutDashboard,'공급사 정산·마진'],['dispatch',Users,'예약 배정·현황'],['organization',Layers3,'상품 분류·순서'],['products',Package,'상품 관리'],['migrations',Layers3,'CSV 상품 이전'],['variants',Layers3,'패키지·옵션'],['pricing',CalendarDays,'요금 관리'],['inventory',Package,'재고·Black-out'],['promotions',CheckCircle2,'프로모션'],['coupons',CheckCircle2,'Coupon management'],['affiliates',Users,'제휴자·수수료 관리'],['fx',Settings,'환율 관리'],['audit',ClipboardList,'변경 이력'],['partners',Users,'파트너 가입·승인'],['staff',Users,'직원·역할 권한'],['settlements',LayoutDashboard,'정산·인보이스'],['inquiries',Inbox,'파트너 문의'],['finance-archive',ClipboardList,'Internal booking archive'],['voucher-templates',ClipboardList,'Voucher templates'],['settings',Settings,'연결 상태']].filter(([id]:any)=>sectionPermissions[id]?.every(can)).map(([id,Icon,label]:any)=><button key={id} className={adminTab===id?'chosen':''} onClick={()=>{setAdminTab(id);window.history.replaceState(null,'',adminSectionUrl(window.location.href,id))}}><Icon size={18}/>{id==='job-monitor'?jobMonitorText(locale,'title'):id==='channel-skus'?channelSkuText(locale,'title'):id==='finance-archive'?voucherWorkflowText(locale,'finance'):id==='voucher-templates'?voucherTemplateText(locale,'title'):id==='reference-numbers'?referenceNumberText(locale,'title'):id==='poi-library'?poiLibraryText(locale,'title'):id==='service-areas'?serviceAreaTitle(locale):id==='agreements'?agreementNavTitle(locale):id==='supplier-access'||id==='support-access'?externalNav(locale,id):id==='quote-logs'?quoteLogTitle(locale):id==='vehicle-mappings'?vehicleText(locale,'title'):id==='transfer-rules'?transferText(locale,'title'):id==='exceptions'?exceptionText(locale,'title'):id==='welcome-boards'?welcomeTextLabel(locale,'title'):id==='site-content'?siteEditorText(locale,'siteTitle'):id==='supplier-tickets'?supplierTicketText(locale,'title'):t(label)}{id==='inquiries'&&inquiries.length>0&&<b>{inquiries.length}</b>}</button>)}
    <div className="sidebar-note"><ShieldCheck size={20}/><p>{t("운영 검토 환경")}<small>{t("예약 접수와 운영 조회를")}<br/>{t("같은 데이터로 연결합니다.")}</small></p></div>
   </aside>
   <main className="admin-main"><DeferredScreen key={session.key} resetKey={adminTab}>{adminTab==='job-monitor'?<JobMonitor onOpenBooking={setDetail} onOpenOrder={setOrderId} onOpenExport={id=>{setExportJobFocus(id);setAdminTab('exports');window.history.replaceState(null,'',adminSectionUrl(window.location.href,'exports'))}}/>:adminTab==='denied'?<AdminAccessMessage/>:adminTab==='channel-skus'?<ChannelSkuAdmin/>:adminTab==='reference-numbers'?<ReferenceNumberAdmin/>:adminTab==='poi-library'?<PoiLibrary/>:adminTab==='service-areas'?<ServiceAreaAdmin/>:adminTab==='agreements'?<AgreementAdmin/>:adminTab==='supplier-access'?<SupplierAccessAdmin/>:adminTab==='support-access'?<SupportAccessAdmin/>:adminTab==='quote-logs'?<QuoteLogAdmin/>:adminTab==='vehicle-mappings'?<TransferVehicleAdmin/>:adminTab==='transfer-rules'?<TransferRuleAdmin/>:adminTab==='resources'?<PhysicalResources/>:adminTab==='exceptions'?<BookingExceptions key={boot?.user?.id} onOpen={setDetail}/>:adminTab==='welcome-boards'?<Suspense fallback={<p role="status">{welcomeTextLabel(locale,'busy')}</p>}><WelcomeBoardAdmin key={boot?.user?.id}/></Suspense>:adminTab==='site-content'?<Suspense fallback={<p role="status">{siteEditorText(locale,'busy')}</p>}><SiteContentAdmin key={boot?.user?.id}/></Suspense>:adminTab==='fx'?<FxAdmin key={boot?.user?.id} onCatalogChange={reloadCatalog}/>:adminTab==='affiliates'?<AffiliateAdmin key={boot?.user?.id} onOpenBooking={setDetail}/>:adminTab==='coupons'?<CouponAdmin key={boot?.user?.id} onOpenBooking={setDetail} onOpenOrder={setOrderId}/>:adminTab==='addons'?<AddonAdmin/>:adminTab==='agency-pricing'?<AgencyPricingAdmin onCatalogChange={reloadCatalog}/>:adminTab==='supplier-tickets'?<SupplierTicketAdmin key={boot?.user?.id} onOpen={setDetail}/>:adminTab==='tickets'?<TicketAdmin onOpen={setDetail}/>:adminTab==='exports'?<BookingExports focusJobId={exportJobFocus}/>:adminTab==='financial-statistics'?<FinancialStatistics onOpen={setDetail}/>:adminTab==='statistics'?<TravelerStatistics/>:adminTab==='operations'?<WorkflowBoard onOpen={setDetail}/>:adminTab==='orders'?<OrderList admin/>:adminTab==='changes'?<ChangeRequestQueue onOpen={setDetail}/>:adminTab==='cancellations'?<CancellationQueue onOpen={setDetail}/>:adminTab==='dispatch'?<DispatchBoard onOpen={setDetail}/>:adminTab==='procurement'?<ProcurementBoard/>:adminTab==='payables'?<SupplierFinanceBoard/>:adminTab==='suppliers'?<SupplierAdmin/>:adminTab==='staff'?<StaffAdmin/>:adminTab==='migrations'?<MigrationAdmin onCatalogChange={reloadCatalog}/>:adminTab==='partners'?<AgencyAdmin/>:adminTab==='settlements'?<SettlementDashboard partner={boot?.partner}/>:adminTab==='organization'?<CatalogOrganization onCatalogChange={reloadCatalog}/>:adminTab==='variants'?<SellingAdmin onCatalogChange={reloadCatalog}/>:['products','pricing','inventory','promotions','audit'].includes(adminTab)?<CommerceAdmin section={adminTab} onCatalogChange={reloadCatalog}/>:<><div className="breadcrumb">{t("운영 관리")} <ChevronRight size={14}/> {adminTab==='bookings'?t("예약 목록"):adminTab==='products'?t("상품 카탈로그"):adminTab==='inquiries'?t("파트너 문의"):adminTab==='voucher-templates'?voucherTemplateText(locale,'title'):adminTab==='finance-archive'?voucherWorkflowText(locale,'finance'):t("연결 상태")}</div>
    <div className="page-heading"><div><span className="eyebrow">PARTNER OPERATIONS</span><h1>{adminTab==='bookings'?t("예약을 한눈에, 다음 업무를 명확하게."):adminTab==='products'?t("판매 상품 카탈로그"):adminTab==='inquiries'?t("파트너 문의"):adminTab==='voucher-templates'?voucherTemplateText(locale,'title'):adminTab==='finance-archive'?voucherWorkflowText(locale,'finance'):t("연결 상태")}</h1><p>{adminTab==='bookings'?t("프론트에서 접수된 예약을 같은 예약번호와 금액으로 확인하세요."):t("접수 정보와 운영 준비 상태를 확인합니다.")}</p></div><button className="button secondary small" onClick={()=>refresh()} disabled={loading}>{loading?<Loader2 className="spin" size={16}/>:<LayoutDashboard size={16}/>}{t("새로고침")}</button></div>
    {error&&<div className="alert error" role="alert">{bookingSearchProblem(locale,error)??t(error)}</div>}
    <div className="stats"><div><span>{t("접수 대기")}</span><strong>{items.filter(b=>b.status==='REQUESTED').length}<small>{t("건")}</small></strong><p>{t("조회된 예약 기준")}</p></div><div><span>{t("확정 예약 금액")}</span><strong>{money(items.filter(b=>b.status==='CONFIRMED').reduce((s,b)=>s+b.total,0),undefined,locale)}</strong><p>{t("결제·정산과 별도")}</p></div><div><span>{t("파트너 문의")}</span><strong>{inquiries.length}<small>{t("건")}</small></strong><p>{t("상담 인계 접수")}</p></div></div>
    {adminTab==='bookings'&&<section className="table-card"><div className="table-toolbar"><h2>{t("예약 목록")} <span>{listMeta.total}</span></h2>{can('bookings.export')&&<a className="button secondary small" href={'/admin?'+new URLSearchParams({...bookingSearch,section:'exports',lang:locale,status:statusFilter,fulfillment:fulfillmentFilter})}>{t('예약 내보내기')}</a>}<label className="reservation-status-filter">{t("예약 상태")}<select aria-label={t("예약 상태 필터")} value={statusFilter} onChange={e=>{setStatusFilter(e.target.value);setBookingPage(1)}}><option value="">{t("전체 상태")}</option>{reservationStatuses.map(status=><option key={status} value={status}>{t(statusLabel(status))}</option>)}</select></label><label className="fulfillment-filter">{t("서비스 이용 결과")}<select aria-label={t("이용 결과 필터")} value={fulfillmentFilter} onChange={e=>{setFulfillmentFilter(e.target.value);setBookingPage(1)}}><option value="">{t("전체 이용 결과")}</option>{Object.entries(fulfillmentLabels).map(([key,label])=><option key={key} value={key}>{t(label)}</option>)}<option value="REVIEW">{t("이용 기록 재검토")}</option></select></label></div>
     {bookingSearchForm}
     <div className="table-scroll"><table><thead><tr><th>{t("예약번호 / 접수일")}</th><th>{t("상품 / 서비스일")}</th><th>{t("여행자")}</th><th>{t("요청 금액")}</th><th>{t("상태")}</th><th>{t("담당자")}</th><th/></tr></thead><tbody>{items.map(b=><tr key={b.id}><td><strong className="reference">{b.reference}</strong><small>{new Date(b.created_at).toLocaleString(locale,{timeZone:'Asia/Seoul'})}</small></td><td><strong>{(reservationDisplaySnapshot(b.snapshot,locale).product.title??b.product_title)}</strong><small>{b.service_date}</small><SelectionLabel snapshot={b.snapshot} compact/></td><td>{b.travelers}{t("명")}{b.snapshot.selection&&<small>{b.snapshot.selection.fares?<FareSummary fares={reservationDisplaySnapshot(b.snapshot,locale).selection.fares} compact/>:<>{t("성인")} {b.snapshot.selection.adults}{t("/ 아동")} {b.snapshot.selection.children}{t("/ 유아")} {b.snapshot.selection.infants}</>}</small>}</td><td>{money(b.total,undefined,locale)}</td><td><StatusBadge status={b.status}/><FulfillmentBadge booking={b}/></td><td>{b.contact_name}</td><td><button className="text-link" onClick={()=>setDetail(b)}>{t("상세")}</button></td></tr>)}</tbody></table></div>
     {pager}
     {!loading&&!items.length&&<Empty title={bookingSearchActive||statusFilter||fulfillmentFilter?searchCopy.emptyTitle:t("아직 접수된 예약이 없습니다")} text={bookingSearchActive||statusFilter||fulfillmentFilter?searchCopy.emptyText:t("파트너 화면에서 상품을 선택해 예약을 접수하면 여기에 표시됩니다.")}/>}
    </section>}
    {adminTab==='products'&&<div className="admin-product-list">{products.map(p=><div key={p.id}><span className={'product-dot '+p.tone}/><div><strong>{p.title}</strong><small>{p.id} · {p.unit==='VEHICLE'?t("차량당"):p.unit==='GROUP'?t("그룹당"):t("인당")}</small></div><span>{p.price===null?t("견적 문의"):money(p.price,p.currency,locale)}</span><span className="muted">{t("검토용 상품")}</span></div>)}</div>}
    {adminTab==='inquiries'&&<section className="inquiries">{inquiries.map(i=><article key={i.id}><div><span className="status">{t("접수됨")}</span><small>{new Date(i.created_at).toLocaleString(locale)}</small></div><h3>{i.contact_email}</h3><p>{i.message}</p><small>{t("문의번호")} {i.id}</small></article>)}{!inquiries.length&&<Empty title={t("접수된 문의가 없습니다")} text={t("파트너 상담에서 담당자 문의를 남기면 이 목록으로 연결됩니다.")}/>}</section>}
    {adminTab==='finance-archive'&&<VoucherFinancePanel key={boot?.user?.id}/>}
   {adminTab==='voucher-templates'&&can('documents.settings')&&boot?.user&&<VoucherTemplateAdmin key={boot.user.id} user={boot.user}/>}
   {adminTab==='settings'&&<section className="connection-list"><Connection title={t("공통 예약 데이터베이스")} ready={!!settings?.database} text={t("예약 견적·접수 내역·파트너 문의를 서버에 보관합니다.")}/><Connection title={t("OpenAI 상담")} ready={!!settings?.aiConnected} text={settings?.aiConnected?'AI 응답 연결 설정이 있습니다. 운영 정책 검토 후 사용합니다.':'서버 API 키와 모델 설정이 필요합니다. 현재 기본 안내와 OP 문의 접수 기능을 제공합니다.'}/><Connection title={t("확정서·인보이스 PDF")} ready={true} text={t("예약 확정 시 발급하고 어드민과 파트너 예약 상세에서 같은 파일을 제공합니다.")}/><Connection title={t("공급사·결제")} ready={false} text={t("외부 공급사 동기화·결제·환불은 별도 운영 업무입니다.")}/>{can('documents.settings')&&<DocumentSettings/>}<p className="muted">{t("키 값은 화면에 표시하지 않습니다. 상품·가입 안내는 공개되며 예약·정산은 로그인과 업체 승인이 필요합니다.")}</p></section>}
   </>}</DeferredScreen></main>
  </div>:<main><DeferredScreen key={session.key} resetKey={view}>
   {view==='partner'?<PartnerAccounts user={boot?.user}/>:view==='settlements'?<SettlementDashboard partner={boot?.partner}/>:view==='catalog'?<SiteHome onProduct={book} catalogOnly={catalogOnly}>
    <section className="hero"><div className="hero-copy"><span className="eyebrow">YOUR KOREA TRAVEL PARTNER</span><h1>{t("여행의 시작부터,")}<br/><em>{t("믿을 수 있는 파트너.")}</em></h1><p>{t("상품 선택부터 예약 요청까지 한곳에서.")}<br/>{t("정호여행사와 함께 다음 여정을 준비하세요.")}</p><a className="hero-link" href="#catalog">{t("여행 상품 살펴보기")} </a><div className="hero-points"><span><Check size={14}/>{t("한 번의 예약 접수")}</span><span><Check size={14}/>{t("담당 OP 확인")}</span><span><Check size={14}/>{t("파트너 상담")}</span></div></div><div className="hero-art"><Landscape big tone="navy"/><div className="art-note"><span className="mini-dot"/>Seoul, Busan & Jeju<small>Thoughtfully planned. Personally supported.</small></div></div></section>
    <div className="review-strip"><ShieldCheck size={16}/><span>{t("예약 요청 후 OP 확인이 필요합니다. 운영일·요금·재고가 등록된 날짜에 접수할 수 있으며 실제 공급사 예약·결제는 별도입니다.")}</span></div>
    <section id="catalog" className="catalog-section"><CatalogBrowser products={products} ready={!!boot&&boot.catalogLocale===locale} error={error} onProduct={book}/>
     <div className="partner-banner"><div className="banner-icon"><MessageCircle size={30}/></div><div><h3>{t("단체 일정이나 특별한 조건이 있으신가요?")}</h3><p>{t("원하시는 일정과 인원을 남겨 주시면 담당 OP가 확인합니다.")}</p></div><button className="button secondary" onClick={()=>setSupport(true)}>{t("파트너 문의")} </button></div>
    </section>
   </SiteHome>:<section className="bookings-page">{boot?.user&&<OrderList/>}<div className="page-heading"><div><span className="eyebrow">YOUR RESERVATIONS</span><h1>{t("예약 내역")}</h1><p>{t("예약 상태와 서비스 날짜, 금액을 확인하세요. 상태는 15초마다 자동 갱신됩니다.")}</p></div><button className="button secondary small" onClick={()=>refresh()} disabled={loading}>{t("새로고침")}</button></div>
    {!boot?.user&&boot?<div className="login-prompt"><ShieldCheck size={28}/><h2>{t("파트너 로그인이 필요합니다")}</h2><p>{t("본인 계정으로 접수한 예약을 확인할 수 있습니다.")}</p><a className="button" href={signIn} target="_top">{t("로그인")}</a></div>:<>{error&&<div className="alert error" role="alert">{bookingSearchProblem(locale,error)??t(error)}</div>}<label className="fulfillment-filter">{t("서비스 이용 결과")}<select aria-label={t("이용 결과 필터")} value={fulfillmentFilter} onChange={e=>{setFulfillmentFilter(e.target.value);setBookingPage(1)}}><option value="">{t("전체 이용 결과")}</option>{Object.entries(fulfillmentLabels).map(([key,label])=><option key={key} value={key}>{t(label)}</option>)}</select></label>{bookingSearchForm}<div className="reservation-list">{items.map(b=><article key={b.id}><div className="reservation-top"><strong>{b.reference}</strong><span><StatusBadge status={b.status}/><FulfillmentBadge booking={b}/></span></div><h2>{(reservationDisplaySnapshot(b.snapshot,locale).product.title??b.product_title)}</h2><SelectionLabel snapshot={b.snapshot}/><div className="reservation-info"><span><CalendarDays size={16}/>{b.service_date}</span><span><Users size={16}/>{b.travelers}{t("명")}</span><strong>{money(b.total,undefined,locale)}</strong></div><div className="reservation-bottom"><div><p>{t(statusDescription(b.status))}</p>{b.statusReason&&<p className="reservation-reason">{t("처리 사유:")} {reservationReasonText(b.statusReason,b.statusReasonOperation,t)}</p>}</div><button className="text-link" onClick={()=>setDetail(b)}>{t("예약 상세")} <ChevronRight size={15}/></button></div></article>)}</div>{pager}{boot?.user&&!loading&&!items.length&&<Empty title={bookingSearchActive||statusFilter||fulfillmentFilter?searchCopy.emptyTitle:t("아직 예약 내역이 없습니다")} text={bookingSearchActive||statusFilter||fulfillmentFilter?searchCopy.emptyText:t("여행 상품을 선택하고 첫 예약 요청을 남겨 주세요.")}/>}</>}
   </section>}
   <SiteFooter/>
  </DeferredScreen></main>}
  {previewLoading&&<Modal onClose={()=>{detailTicket.current++;setPreviewLoading(false)}} label={t("상품 상세")}><div className="loading" role="status"><Loader2 className="spin"/>{t("상품을 불러오는 중입니다.")}</div></Modal>}
  {previewProduct&&<Modal onClose={()=>setPreviewProduct(null)} label={t("상품 상세")}><div className="checkout"><ProductRefreshNotice loading={previewSource.loading} error={previewSource.error} onRetry={previewSource.retry}/>{previewSource.product&&<><h2>{(previewSource.product.title)}</h2><p>{(previewSource.product.subtitle)}</p><ProductDetails product={previewSource.product} expanded/><div className="reservation-action-buttons"><button className="button" disabled={previewSource.loading||!!previewSource.error} onClick={()=>{setPreviewProduct(null);startBooking(previewSource.product!)}}>{boot?.partner?.canBook?t("조건 확인·금액 계산"):boot?.user?t("가입 신청"):t("파트너 로그인")}</button></div></>}</div></Modal>}
  {selected&&<Checkout key={editingLine?.key??selected.id} product={selectedSource.product??selected} productLoading={selectedSource.loading} productError={selectedSource.error} onProductRetry={selectedSource.retry} subject={boot?.user?.id} email={boot?.user?.email??''} initial={editingLine??undefined} cartOnly={!!editingLine} onClose={()=>{setSelected(null);setEditingLine(null);if(editingLine)setCartOpen(true)}} onSuccess={b=>{setSelected(null);setEditingLine(null);setReceipt(b)}} onAdd={async line=>{await cartController.add(line,editingLine?.key,editingLine?.reviewRevision);setSelected(null);setEditingLine(null);setCartOpen(true)}}/>}
  {cartOpen&&<OrderCart controller={cartController} email={boot?.user?.email??''} onClose={async()=>{await cartController.save();setCartOpen(false)}} onEdit={editCartLine} onSuccess={id=>{setCartOpen(false);setOrderId(id)}} onOpenOrder={id=>{setCartOpen(false);setOrderId(id)}}/>}
  {orderId&&<DeferredScreen key={session.key} resetKey={orderId} loadingFallback={<Modal label={t('주문 상세')} onClose={()=>{setOrderId('');refresh()}}><ScreenLoading/></Modal>} errorFallback={<Modal label={t('주문 상세')} onClose={()=>{setOrderId('');refresh()}}><ScreenUnavailable/></Modal>}><OrderDetail orderId={orderId} admin={!!boot?.user?.isAdmin} onClose={()=>{setOrderId('');refresh()}}/></DeferredScreen>}
  {receipt&&<Modal onClose={()=>setReceipt(null)} label={t("예약 접수 결과")}><div className="receipt"><div className="success-icon"><CheckCircle2 size={32}/></div><span className="eyebrow">REQUEST RECEIVED</span><h2>{receipt.status==='REQUESTED'?t("예약 요청이 접수되었습니다"):receipt.status==='CONFIRMED'?t("예약 확정"):t("예약 상태를 확인해 주세요")}</h2><StatusBadge status={receipt.status}/><p>{t(statusDescription(receipt.status))}</p><div className="receipt-ref">{receipt.reference}</div><SelectionLabel snapshot={receipt.snapshot}/><dl><dt>{t("상품")}</dt><dd>{(reservationDisplaySnapshot(receipt.snapshot,locale).product.title??receipt.product_title)}</dd><dt>{t("서비스 날짜")}</dt><dd>{receipt.service_date}</dd><dt>{t("인원 / 요청 금액")}</dt><dd>{receipt.travelers}{t("명 ·")} {money(receipt.total,undefined,locale)}</dd></dl><div className="alert">{t("이 화면은 플랫폼의 예약 상태를 표시합니다. 결제·환불 및 외부 공급사 동기화는 별도 운영 업무입니다.")}</div><a href="/my-bookings" className="button">{t("예약 내역 보기")} </a>{boot?.user?.isAdmin&&<a href="/admin" className="text-link">{t("어드민에서 같은 예약 확인")}</a>}</div></Modal>}
  {detail&&<Modal onClose={()=>setDetail(null)} label={t("예약 상세")}><DeferredScreen key={session.key} resetKey={detail.id}><BookingDetail key={detail.id+':'+(boot?.user?.id??'')} initial={detail} canManage={view==='admin'&&!!boot?.user?.isAdmin} onChanged={changed}/></DeferredScreen></Modal>}
  {notice&&<div className="toast" role="status"><CheckCircle2 size={18}/>{notice}</div>}
  {support&&<Support user={boot?.user} authorityKey={supportAuthorityKey(session.key,boot?.partner)} aiConnected={!!boot?.aiConnected} onClose={()=>setSupport(false)} onNotice={setNotice}/>}
  {!support&&<button className="support-launcher" onClick={()=>setSupport(true)} aria-label={t("파트너 상담 열기")}><MessageCircle size={21}/><span>{t("파트너 상담")}</span></button>}
 </SupportSessionGuard></AdminPermissionsProvider>;
}
