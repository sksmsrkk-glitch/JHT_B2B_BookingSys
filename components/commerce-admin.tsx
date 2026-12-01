'use client';
import {productSectionText} from '@/lib/product-section-messages';
import { SaleCalendarControls, SaleCalendarWeekdays, SaleHolidayIndex, SaleCalendarLegend, useSaleHolidayCountry, saleWeekdays, saleCalendarOffset, saleDayAttributes } from './admin-sale-calendar';
import DateInput from './date-input';
import TranslationEditor from './translation-editor';
import ProductLanguageField from './product-language-field';
import { productLanguageText } from '@/lib/product-language-messages';
import ProductRuleEditor from './product-rule-editor';
import ProductTypeEditor from './product-type-editor';
import ProductOperatorEditor from './product-operator-editor';
import { poiLibraryText } from '@/lib/poi-library-messages';
import { useI18n } from './i18n';
import AdminCatalogSearch from './admin-catalog-search';
import BookingRequirementsEditor from './booking-requirements-editor';
import { lazy, Suspense } from 'react';
const ProductContentEditor = lazy(() => import('./product-content-editor'));
import { useAdminPermissions } from './admin-permissions';
import { adminReadIdentity, useAdminRead, useAdminFeedback } from './admin-read';
import { useEffect, useRef, useState } from 'react';
import { CalendarDays, ImagePlus, Loader2, Package, Plus, RefreshCw, Search, X } from 'lucide-react';
import type { Product, Media } from '@/lib/catalog';
import { money as formatMoney, request } from '@/lib/client';
import { Landscape, Modal } from './shared';
const dayNow = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(Date.now());
const blank: Product = { sortOrder: 0, id: '', title: '', subtitle: '', region: '서울', category: '데이 투어', unit: 'PERSON', price: 0, currency: 'KRW', status: 'DRAFT', maxPeople: 20, maxLuggage: 0, duration: '', description: '', includes: [], excludes: [], policy: '접수 후 담당 OP가 운영 조건을 확인하여 확정합니다.', revision: 0, tone: 'navy', tag: '', demo: false, media: [] };
export const newProductTemplate = blank;
const labels: Record<string, string> = { products: '상품 관리', pricing: '일자별 요금', inventory: '일자별 재고', promotions: '프로모션', fx: '환율 관리', audit: '변경 이력' };
const states: Record<string, string> = { DRAFT: '초안', PUBLISHED: '판매 공개', ARCHIVED: '보관' };
function monthDates(month: string) { const [y, m] = month.split('-').map(Number); return { from: month + '-01', to: new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10) }; }
function Field({ label, children }: {
    label: string;
    children: React.ReactNode;
}) { const { locale, t } = useI18n(); return <label className="cm-field"><span>{label}</span>{children}</label>; }
export default function CommerceAdmin({ section, onCatalogChange }: {
    section: string;
    onCatalogChange: () => void;
}) {
    const { locale, t } = useI18n();
    const {user}=useAdminPermissions();
    return section === 'products' ? <AdminCatalogSearch onCatalogChange={onCatalogChange}/> : <CommerceOperations key={adminReadIdentity(user)} section={section} onCatalogChange={onCatalogChange}/>;
}
function CommerceOperations({ section, onCatalogChange }: {
    section: string;
    onCatalogChange: () => void;
}) {
    const { locale, t } = useI18n();
    const weekdays = saleWeekdays(locale);
    const { country, choose } = useSaleHolidayCountry();
    const money = (value: number, currency?: string) => formatMoney(value, currency, locale);
    const { can, canAction, user } = useAdminPermissions();
    const [catalog,setCatalog]=useState<any>(null),[productId, setProductId] = useState(''), [month, setMonth] = useState(dayNow().slice(0, 7)), [saving, setBusy] = useState(false), [query, setQuery] = useState(''), [status, setStatus] = useState('ALL'), [editing, setEditing] = useState<Product | null>(null), [bulk, setBulk] = useState<any>(null), [promotion, setPromotion] = useState<any>(null);
    const range = monthDates(month);
    const read=useAdminRead<any>('/api/admin/commerce'+(productId?'?'+new URLSearchParams({productId,...range}):''),section,d=>{setCatalog({products:d.products,currencies:d.currencies,calendar:[],promotions:[],audit:[],revision:-1});if(!productId&&d.products.length)setProductId(d.products[0].id)});
    const data=read.data??catalog,load=read.load,busy=saving||read.loading||!read.data,flight=useRef(false);
    const feedback=useAdminFeedback(read.scope),error=feedback.error||read.error,{notice,setError,setNotice}=feedback;
    useEffect(() => { flight.current=false;setBusy(false);setBulk(null);setEditing(null);setPromotion(null); }, [read.scope]);
    const act = async (payload: any) => { if (flight.current||!read.data||!read.isCurrent(read.scope))return; if (!canAction('commerce', 'POST', payload)) {
        setError(t("이 역할에는 변경 권한이 없습니다."));
        throw Error(t("이 역할에는 변경 권한이 없습니다."));
    } const owner=read.scope;flight.current=true;read.invalidate();setBusy(true); setError(''); try {
        const r = await request('/api/admin/commerce', { ...payload, revision: read.data.revision },undefined,user?.id);
        if(!read.isCurrent(owner))return r;
        const latest=await load();
        if(!read.isCurrent(owner))return r;
        onCatalogChange();
        if(latest)setNotice(t("변경 사항을 저장했습니다."));
        return r;
    }
    catch (e: any) {
        if(read.isCurrent(owner))setError(e.message);
        throw e;
    }
    finally {
        if(read.isCurrent(owner)){flight.current=false;setBusy(false);}
    } };
    const saveProduct = async (p: Product) => { const owner=read.scope,r = await act({ op: 'save-product', product: p }); if(r&&read.isCurrent(owner)){setEditing(r.product); setProductId(r.product.id);} return r; };
    const selected: Product | undefined = data?.products.find((p: Product) => p.id === productId);
    if (!data)
        return <div className="cm-loading">{error || <><Loader2 className="spin"/>{t("운영 데이터를 불러오는 중입니다.")}</>}{error&&<button className="button secondary" disabled={read.loading} onClick={()=>void load()}>{t("새로고침")}</button>}</div>;
    const products = data.products.filter((p: Product) => (status === 'ALL' || p.status === status) && `${p.title} ${p.id} ${p.category} ${p.region}`.toLowerCase().includes(query.toLowerCase()));
    return <div className="commerce" aria-busy={read.loading}>
  <div className="cm-heading"><div><span className="eyebrow">PRODUCT OPERATIONS</span><h1>{t(labels[section])}</h1><p>{section === 'products' ? t("상품의 콘텐츠와 판매 조건을 관리하세요.") : section === 'pricing' || section === 'inventory' ? t("일자별 조건은 견적과 예약 가능 수량에 바로 반영됩니다.") : section === 'promotions' ? t("여행일·접수일·요일에 따라 정률 또는 정액 할인을 설정하세요.") : section === 'fx' ? t("외화 상품의 KRW 환산 기준과 유효기간을 관리하세요.") : t("상품과 판매 조건의 변경 내역입니다.")}</p></div><button className="button secondary small" disabled={saving||read.loading} onClick={() => void load()}><RefreshCw size={16}/>{t("새로고침")}</button></div>
  {error && <div className="alert error" role="alert">{t(error)}</div>}{notice && <div className="cm-notice" role="status">{t(notice)}</div>}{!read.data&&<p className="cm-loading" role="status">{t("운영 데이터를 불러오는 중입니다.")}</p>}
  {section === 'products' && <>
   <div className="cm-toolbar"><label className="cm-search"><Search size={17}/><input aria-label={t("관리 상품 검색")} placeholder={t("상품명, 지역, 분류, ID 검색")} value={query} onChange={e => setQuery(e.target.value)}/></label><select aria-label={t("상품 상태 필터")} value={status} onChange={e => setStatus(e.target.value)}><option value="ALL">{t("모든 상태")}</option>{Object.entries(states).map(([k, v]) => <option value={k} key={k}>{t(v)}</option>)}</select><button className="button" disabled={!can('catalog.write')} onClick={() => setEditing({ ...blank, price: can('pricing.write') ? 0 : null })}><Plus size={18}/>{t("새 상품 등록")}</button></div>
   <div className="cm-product-grid">{products.map((p: Product) => <article key={p.id}><div className="cm-product-image">{p.media?.find(m => m.kind === 'image') ? <img src={p.media.find(m => m.kind === 'image')!.url} alt={p.media.find(m => m.kind === 'image')!.alt}/> : <Landscape tone={p.tone}/>}<span className={'status ' + (p.status === 'PUBLISHED' ? 'ready' : 'waiting')}>{t(states[p.status ?? 'PUBLISHED'])}</span></div><div className="cm-product-body"><small>{p.region} · {p.category} {p.demo ? t("· 검토용") : ''}</small><h2>{p.title}</h2><p>{p.price === null ? (p.hasDailyPrice ? t("일자별 요금") : t("담당자 견적")) : money(p.price, p.currency)} <small>/ {p.unit === 'PERSON' ? t("인") : p.unit === 'VEHICLE' ? t("차량") : t("그룹")}</small></p><code>{p.id}</code><small>{t("표시 순서")}{p.sortOrder ?? 0}</small><a className="text-link" href="/admin?section=organization">{t("분류·순서 관리")}</a><div><button className="button secondary small" onClick={() => setEditing(p)}>{t("상품 상세")}</button>{can('catalog.publish') && <button className="button secondary small" disabled={busy} onClick={() => act({ op: 'product-status', productId: p.id, status: p.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED' }).catch(() => { })}>{p.status === 'PUBLISHED' ? t("판매 중지") : t("상품 공개")}</button>}<a className="text-link" href={'/admin?section=variants&product=' + encodeURIComponent(p.id)}>{t("패키지·옵션")}</a></div></div></article>)}</div>{!products.length && <div className="empty"><Package size={30}/><h3>{t("조건에 맞는 상품이 없습니다")}</h3></div>}
  </>}
  {(section === 'pricing' || section === 'inventory') && <>
   <div className="cm-toolbar"><Field label={t("관리 상품")}><select disabled={saving} value={productId} onChange={e => setProductId(e.target.value)}>{data.products.map((p: Product) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></Field><button className="button" disabled={busy||!!selected?.sellingModel?.enabled || !can(section === 'pricing' ? 'pricing.write' : 'inventory.write')} onClick={() => setBulk({ from: range.from, to: range.to })}><CalendarDays size={17}/>{t("기간·요일 일괄 변경")}</button></div>
   {!selected?.sellingModel?.enabled && <SaleCalendarControls month={month} onChange={setMonth} country={country} onCountryChange={choose} disabled={saving}/>}
   {selected?.sellingModel?.enabled && <div className="cm-hint">{t("이 상품은 패키지 판매 방식입니다.")}<a className="text-link" href={'/admin?section=variants&product=' + encodeURIComponent(selected.id)}>{t("패키지·옵션의 요금·공유 재고 관리 열기")}</a></div>}
   {selected && !selected.sellingModel?.enabled && <div className="cm-summary"><span>{t("기본 요금")} <strong>{selected.price === null ? t("문의") : money(selected.price, selected.currency)}</strong></span><span>{t("재고 단위")} <strong>{selected.unit === 'PERSON' ? t("인원") : selected.unit === 'VEHICLE' ? t("차량") : t("그룹")}</strong></span><span>{t("일자 미설정")} <strong>{t("판매 불가")}</strong></span><small>{t("재고 수량은 총 할당량입니다. 접수 중·확정 예약이 차감됩니다.")}</small></div>}
   {!selected?.sellingModel?.enabled && <div className="cm-calendar admin-sale-calendar"><SaleCalendarWeekdays /><div className="cm-days">{Array.from({ length: saleCalendarOffset(month, locale) }, (_, i) => <div key={'blank' + i} className="cm-day-empty"/>)}{data.calendar.map((d: any) => <button key={d.date} {...saleDayAttributes(d.date, country, locale)} disabled={!can(section === 'pricing' ? 'pricing.write' : 'inventory.write')} className={'cm-day ' + (!d.configured ? 'unset' : d.blackout ? 'blackout' : d.remaining === 0 ? 'soldout' : 'open')} onClick={() => setBulk({ from: d.date, to: d.date })} aria-label={d.date + t(" 요금·재고 편집")}><span className="cm-day-date">{Number(d.date.slice(-2))}<small>{!d.configured ? t("미설정") : !can('inventory.read') ? t("요금 설정") : d.blackout ? 'Black-out' : d.remaining === 0 ? t("품절") : t("판매 중")}</small></span><SaleHolidayIndex date={d.date} country={country}/>{can('pricing.read') && <strong>{money(d.price ?? selected?.price ?? 0, selected?.currency)}</strong>}{can('inventory.read') && <><span>{t("잔여")} <b>{d.remaining}</b> / {d.capacity}</span><small>{t("접수·확정")}{d.used}{d.note ? ' · ' + d.note : ''}</small></>}</button>)}</div></div>}
   <SaleCalendarLegend month={month} country={country}/><div className="cm-legend"><span>{t("미설정: 예약 불가")}</span><span>{t("Black-out: 신규 판매 중지")}</span><span>{t("기존 예약의 금액·조건은 유지됩니다.")}</span></div>
  </>}
  {section === 'promotions' && <>
   <div className="cm-toolbar"><p>{t("중복 할인 없이 적용 가능한 할인 중 최대 금액 1개를 사용합니다.")}</p><button className="button" disabled={busy||!can('promotions.write')} onClick={() => setPromotion({ id: '', name: '', type: 'PERCENT', value: 10, currency: 'KRW', start: dayNow(), end: range.to, bookingStart: dayNow(), bookingEnd: range.to, weekdays: [0, 1, 2, 3, 4, 5, 6], productIds: [], enabled: true })}><Plus size={18}/>{t("프로모션 등록")}</button></div>
   <div className="cm-table-wrap"><table><thead><tr><th>{t("프로모션")}</th><th>{t("할인")}</th><th>{t("여행일 / 접수일")}</th><th>{t("대상·요일")}</th><th>{t("상태")}</th><th /></tr></thead><tbody>{data.promotions.map((p: any) => <tr key={p.id}><td><strong>{p.name}</strong></td><td>{p.type === 'PERCENT' ? p.value + '%' : money(p.value, p.currency)}<small>{p.type === 'FIXED' ? t("예약 1건당 정액") : t("상품 합계 기준")}</small></td><td>{p.start} ~ {p.end}<small>{t("접수")}{p.bookingStart} ~ {p.bookingEnd}</small></td><td>{p.productIds.length ? p.productIds.map((id: string) => data.products.find((x: Product) => x.id === id)?.title ?? id).join(', ') : t("전체 상품")}<small>{p.weekdays.map((n: number) => weekdays[n]).join('·')}</small></td><td><span className={'status ' + (p.enabled ? 'ready' : 'waiting')}>{p.enabled ? t("사용") : t("중지")}</span></td><td><button className="text-link" disabled={busy||!can('promotions.write')} onClick={() => setPromotion(p)}>{t("편집")}</button></td></tr>)}</tbody></table>{!data.promotions.length && <div className="empty"><h3>{t("등록된 프로모션이 없습니다")}</h3></div>}</div>
  </>}
  {section === 'fx' && <FxManager data={data} act={act} busy={busy || !can('fx.write')}/>}
  {section === 'audit' && <div className="cm-table-wrap"><table><thead><tr><th>{t("변경 일시 (한국)")}</th><th>{t("담당자")}</th><th>{t("작업")}</th><th>{t("변경 내용")}</th></tr></thead><tbody>{data.audit.map((a: any, i: number) => <tr key={i}><td>{new Date(a.created_at).toLocaleString(locale, { timeZone: 'Asia/Seoul' })}</td><td>{a.actor}</td><td>{({ 'save-product': t("상품 저장"), 'calendar-apply': t("요금·재고 일괄 변경"), 'save-promotion': t("프로모션 저장"), 'save-fx': t("환율 저장"), 'upload-media': t("파일 등록"), 'media-update': t("미디어 수정") } as any)[a.operation] ?? a.operation}</td><td>{a.summary}</td></tr>)}</tbody></table>{!data.audit.length && <div className="empty"><h3>{t("변경 이력이 없습니다")}</h3></div>}</div>}
  {read.data && editing && <ProductEditor key={editing.id} product={editing} busy={busy} revision={data.revision} currencies={Object.keys(data.currencies)} onClose={() => setEditing(null)} onSave={saveProduct} act={act} reload={async () => { const d = await load(); if(!d)return null; setEditing(d.products.find((p: Product) => p.id === editing.id) ?? editing); onCatalogChange(); return d; }}/>}
  {read.data && bulk && selected && <BulkEditor key={JSON.stringify(bulk) + section} product={selected} initial={bulk} mode={section} revision={data.revision} act={act} onClose={() => setBulk(null)}/>}
  {read.data && promotion && <PromotionEditor initial={promotion} products={data.products} currencies={Object.keys(data.currencies)} busy={busy || !can('promotions.write')} onSave={async (p: any) => { await act({ op: 'save-promotion', promotion: p }); setPromotion(null); }} onClose={() => setPromotion(null)}/>}
 </div>;
}
export function ProductEditor({ product, busy, revision, currencies, onClose, onSave, act, reload }: any) {
    const { can,user } = useAdminPermissions(), { locale, t } = useI18n();
    const [p, setP] = useState<Product>({ ...product }), [tab, setTab] = useState('basic'), [error, setError] = useState(''), [uploading, setUploading] = useState(false), [translationPending, setTranslationPending] = useState(false), [placement,setPlacement]=useState<'GALLERY'|'RICH_TEXT'>('GALLERY');
    const mediaRead=useAdminRead<{productId:string;media:(Media&{placement?:string})[]}>(p.id&&can('catalog.read')?'/api/admin/media?'+new URLSearchParams({productId:p.id}):null,JSON.stringify([p.id,revision]));
    const registeredMedia:(Media&{placement?:string})[]=mediaRead.data?.productId===p.id?mediaRead.data.media:p.media??[];
    const set = (k: string, v: any) => setP(old => ({ ...old, [k]: v }));
    const save = async (e: React.FormEvent) => { e.preventDefault(); if (translationPending || !can('catalog.write'))
        return; setError(''); try {
        const r = await onSave(p);
        setP({ ...r.product, media: r.product.media ?? p.media });
    }
    catch (e: any) {
        setError(e.message === 'PRODUCT_SOURCE_REVIEW' ? productLanguageText(locale, 'sourceChanged') : e.message === 'PRODUCT_SOURCE_LOCALE' ? productLanguageText(locale, 'sourceInvalid') : String(e.message).startsWith('POI_') ? poiLibraryText(locale, e.message === 'POI_MEDIA_LIMIT' ? 'limit' : 'changed') : e.message);
    } };
    const upload = async (files: FileList | null) => { if (!can('media.write') || !files?.length)
        return; setUploading(true); setError(''); let rev = revision; try {
        for (const f of Array.from(files)) {
            if(placement==='RICH_TEXT'&&!['image/jpeg','image/png'].includes(f.type))throw Error(productSectionText(locale,'bodyUploadInvalid'));
            const max = (f.type.startsWith('image/') ? 10 : 24) * 1024 * 1024;
            if (f.size > max)
                throw Error(f.name + t(": 파일 크기 한도를 초과했습니다."));
            const r = await fetch('/api/admin/media?productId=' + encodeURIComponent(p.id) + '&revision=' + rev + '&name=' + encodeURIComponent(f.name)+'&placement='+placement, { method: 'POST', headers: { 'Content-Type': f.type,'X-JHT-Subject':String(user?.id??'') }, body: f });
            const d: any = await r.json();
            if (!r.ok)
                throw Error(d.error);
            rev = d.revision;
        }
        const d = await reload();
        setP(old => ({ ...old, media: d.products.find((x: Product) => x.id === p.id)?.media ?? old.media }));
    }
    catch (e: any) {
        setError(e.message);
        await reload();
    }
    finally {
        setUploading(false);
    } };
    return <Modal label={t("상품 등록·편집")} onClose={onClose}><div className="cm-editor" data-workflow-pending={translationPending ? "true" : undefined}><div className="cm-editor-title"><span className="eyebrow">PRODUCT EDITOR</span><h2>{p.id ? t("상품 편집") : t("새 상품 등록")}</h2><p>{p.id || t("기본 정보를 먼저 저장하면 파일을 등록할 수 있습니다.")}</p></div><div className="cm-tabs">{[['basic', t("기본·판매 조건")], ['content', t("설명·안내")], ['details', t("방문지·일정")], ['rules', t("예약 마감·정책")], ['intake', t("예약 입력 항목")], ['media', t("이미지·동영상")], ['languages', t("언어·AI 번역")]].map(([k, label]) => <button className={tab === k ? 'active' : ''} key={k} disabled={translationPending} onClick={() => { if (!translationPending)
        setTab(k); }}>{t(label)}</button>)}</div>
 {(tab==='details'||tab==='media')&&mediaRead.error&&<p className="alert error" role="alert">{productSectionText(locale,'mediaLoadFailed')} <button type="button" className="text-link" onClick={()=>void mediaRead.load()}>{productSectionText(locale,'mediaRefresh')}</button></p>} {tab === 'basic' && p.id && <ProductOperatorEditor productId={p.id}/>}
 {tab==='media'&&<Field label={productSectionText(locale,'mediaPlacement')}><select value={placement} disabled={busy||uploading} onChange={e=>setPlacement(e.target.value as 'GALLERY'|'RICH_TEXT')}><option value="GALLERY">{productSectionText(locale,'galleryFiles')}</option><option value="RICH_TEXT">{productSectionText(locale,'bodyFiles')}</option></select></Field>}
 <form onSubmit={save}><fieldset disabled={busy || (tab === 'languages' ? false : tab === 'media' ? !can('media.write') : !can('catalog.write'))}>
 {tab === 'basic' && <div className="cm-form-grid">
 <ProductLanguageField value={p.sourceLocale} original={product.sourceLocale} isNew={!p.id} reviewed={(p as any).sourceLocaleReviewed === true} onChange={value => set('sourceLocale', value)} onReview={value => set('sourceLocaleReviewed', value)}/>
 <ProductTypeEditor value={p.productType} onChange={value => set('productType', value)}/>
 <Field label={t("상품명 *")}><input value={p.title} maxLength={200} onChange={e => set('title', e.target.value)}/></Field><Field label={t("상태")}><select disabled={!can('catalog.publish')} value={p.status} onChange={e => set('status', e.target.value)}>{Object.entries(states).map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}</select></Field>
 <Field label={t("지역 *")}><input value={p.region} maxLength={80} onChange={e => set('region', e.target.value)}/></Field><Field label={t("상품 분류")}><input list="product-categories" value={p.category} maxLength={80} onChange={e => set('category', e.target.value)}/><datalist id="product-categories">{[t("데이 투어"), t("입장권"), t("공항 이동"), t("공연·행사"), t("액티비티"), t("숙박"), t("레스토랑"), t("맞춤 여행")].map(c => <option key={c} value={c}/>)}</datalist></Field>
 <Field label={t("요금·재고 기준")}><select disabled={!can('pricing.write')} value={p.unit} onChange={e => set('unit', e.target.value)}><option value="PERSON">{t("인원당")}</option><option value="GROUP">{t("그룹당")}</option><option value="VEHICLE">{t("차량당")}</option></select></Field><Field label={t("상품 통화")}><select disabled={!can('pricing.write')} value={p.currency} onChange={e => set('currency', e.target.value)}>{currencies.map((c: string) => <option key={c}>{c}</option>)}</select></Field>
 <Field label={t("기본 판매가 (빈칸은 견적 문의)")}><input type="number" min={0} step={['KRW', 'JPY'].includes(p.currency ?? 'KRW') ? '1' : '0.01'} disabled={!can('pricing.write')} value={p.price ?? ''} onChange={e => set('price', e.target.value === '' ? null : Number(e.target.value))}/></Field><Field label={t("예상 소요시간")}><input value={p.duration} onChange={e => set('duration', e.target.value)} placeholder={t("예: 약 8시간")}/></Field>
 <Field label={t("예약 1단위당 최대 승객")}><input type="number" min={1} max={100} value={p.maxPeople} onChange={e => set('maxPeople', Number(e.target.value))}/></Field><Field label={t("차량 1대당 수하물 한도")}><input type="number" min={0} max={100} value={p.maxLuggage} onChange={e => set('maxLuggage', Number(e.target.value))}/></Field>
 <Field label={t("카드 부제목")}><input value={p.subtitle} maxLength={200} onChange={e => set('subtitle', e.target.value)}/></Field><Field label={t("표시 태그")}><input value={p.tag} maxLength={40} onChange={e => set('tag', e.target.value)}/></Field><label className="cm-check"><input type="checkbox" checked={!!p.demo} onChange={e => set('demo', e.target.checked)}/>{t("검토용 상품으로 표시")}</label>
 <div className="cm-hint">{t("운영일이 등록된 뒤에는 통화·요금 기준을 변경할 수 없습니다. 일자별 재고가 없는 날은 판매되지 않습니다.")}</div>
 </div>}
 {tab === 'content' && <div className="cm-content-fields"><Field label={t("상품 설명·일정 *")}><textarea rows={8} maxLength={10000} value={p.description} onChange={e => set('description', e.target.value)}/></Field><div className="cm-form-grid"><Field label={t("포함 사항 (줄바꿈으로 구분)")}>{p.content?.richSections?.inclusions===undefined?<textarea rows={5} value={p.includes.join('\n')} onChange={e => set('includes', e.target.value.split('\n'))}/>:<button type="button" className="button secondary" onClick={()=>setTab('details')}>{productSectionText(locale,'inclusions')} · {t('본문 편집')}</button>}</Field><Field label={t("불포함 사항 (줄바꿈으로 구분)")}>{p.content?.richSections?.exclusions===undefined?<textarea rows={5} value={(p.excludes ?? []).join('\n')} onChange={e => set('excludes', e.target.value.split('\n'))}/>:<button type="button" className="button secondary" onClick={()=>setTab('details')}>{productSectionText(locale,'exclusions')} · {t('본문 편집')}</button>}</Field></div><Field label={t("미팅·픽업 안내")}><textarea rows={3} maxLength={500} value={p.meetingPoint ?? ''} onChange={e => set('meetingPoint', e.target.value)}/></Field><Field label={t("예약·변경·취소 정책 *")}><textarea rows={5} maxLength={3000} value={p.policy} onChange={e => set('policy', e.target.value)}/></Field></div>}
 {tab === 'details' && <Suspense fallback={<p>{t("상세 편집기를 불러오고 있습니다.")}</p>}><ProductContentEditor disabled={busy||!can('catalog.write')} value={p.content} includes={p.includes} excludes={p.excludes} onChange={content => set('content', content)} media={registeredMedia} libraryMedia={(p as any).libraryMedia ?? []} onLibraryMediaChange={items => set('libraryMedia', items)}/></Suspense>}
 {tab === 'rules' && <ProductRuleEditor value={p.bookingRules} onChange={rules => set('bookingRules', rules)} timezone={p.timezone} onTimezoneChange={timezone => set('timezone', timezone)}/>}
 {tab === 'intake' && <BookingRequirementsEditor value={p.bookingRequirements} onChange={requirements => set('bookingRequirements', requirements)}/>}
 {tab === 'languages' && <TranslationEditor productId={p.id} sourceLocale={p.sourceLocale} onPendingChange={setTranslationPending}/>}
 {tab === 'media' && <div className="cm-media-editor"><Field label={t("YouTube / Vimeo 동영상 주소")}><input type="url" disabled={!can('catalog.write')} value={p.videoUrl ?? ''} onChange={e => set('videoUrl', e.target.value)} placeholder="https://www.youtube.com/watch?v=..."/></Field><p className="cm-hint">{t("외부 동영상 주소는 상품 저장으로 반영됩니다. 파일 등록은 저장된 상품에 즉시 반영됩니다.")}</p><label className={'cm-upload ' + (!p.id ? 'disabled' : '')}><ImagePlus size={26}/><strong>{uploading ? t("파일을 등록하는 중입니다.") : t("이미지·동영상 파일 등록")}</strong><span>{placement==='RICH_TEXT'?productSectionText(locale,'bodyUploadHint'):t("JPG·PNG·WebP·AVIF 10MB / MP4·WebM 24MB · 상품당 최대 20개")}</span><input aria-label={t("상품 미디어 파일")} type="file" multiple accept={placement==='RICH_TEXT'?'image/jpeg,image/png':'image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm'} disabled={!p.id || uploading || busy || !can('media.write')} onChange={e => upload(e.target.files)}/></label><div className="cm-media-grid">{registeredMedia.filter(m=>(m.placement??'GALLERY')===placement).map(m => <MediaItem key={m.id} media={m} busy={busy || uploading} onUpdate={async (v: any) => { try {
        await act({ op: 'media-update', ...v });
        const d = await reload();
        setP(old => ({ ...old, media: d.products.find((x: Product) => x.id === p.id)?.media ?? old.media }));
    }
    catch (e: any) {
        setError(e.message);
    } }}/>)}</div></div>}
 {error && <div className="alert error" role="alert">{t(error)}</div>}<div className="cm-editor-footer"><span>{p.status === 'PUBLISHED' ? t("저장 시 공개 상품에 반영됩니다.") : t("초안·보관 상품은 프론트에 노출되지 않습니다.")}</span><button className="button" disabled={busy || uploading || translationPending || !can('catalog.write')} type="submit">{busy && <Loader2 size={16} className="spin"/>}{t("상품 저장")}</button></div>
 </fieldset></form></div></Modal>;
}
function MediaItem({ media: m, busy, onUpdate }: any) { const { locale, t } = useI18n(); const [alt, setAlt] = useState(m.alt), [sort, setSort] = useState(m.sort ?? 0); return <article>{m.kind === 'image' ? <img src={m.url} alt={m.alt}/> : <video src={m.url} controls preload="metadata"/>}<Field label={t("설명")}><input value={alt} maxLength={200} onChange={e => setAlt(e.target.value)}/></Field><Field label={t("표시 순서 (작을수록 먼저)")}><input type="number" value={sort} onChange={e => setSort(Number(e.target.value))}/></Field><div><button type="button" className="text-link" disabled={busy} onClick={() => onUpdate({ id: m.id, alt, sort })}>{t("설명·순서 저장")}</button><button type="button" className="text-link" disabled={busy} onClick={() => onUpdate({ id: m.id, alt, sort, remove: true })}>{t("숨기기")}</button></div></article>; }
function BulkEditor({ product: p, initial, mode, revision, act, onClose }: any) {
    const { locale, t } = useI18n();
    const money = (value: number, currency?: string) => formatMoney(value, currency, locale);
    const { can } = useAdminPermissions();
    const [from, setFrom] = useState(initial.from), [to, setTo] = useState(initial.to), [days, setDays] = useState([0, 1, 2, 3, 4, 5, 6]), [applyPrice, setApplyPrice] = useState(mode === 'pricing'), [price, setPrice] = useState(''), [applyCapacity, setApplyCapacity] = useState(mode === 'inventory'), [capacity, setCapacity] = useState(0), [applyBlackout, setApplyBlackout] = useState(false), [blackout, setBlackout] = useState(false), [applyNote, setApplyNote] = useState(false), [note, setNote] = useState(''), [preview, setPreview] = useState<any>(null), [error, setError] = useState(''), [busy, setBusy] = useState(false);
    const payload = () => ({ productId: p.id, from, to, weekdays: days, patch: { ...(applyPrice ? { price: price === '' ? null : Number(price) } : {}), ...(applyCapacity ? { capacity } : {}), ...(applyBlackout ? { blackout } : {}), ...(applyNote ? { note } : {}) } });
    useEffect(() => setPreview(null), [from, to, days, applyPrice, price, applyCapacity, capacity, applyBlackout, blackout, applyNote, note, revision]);
    const inspect = async () => { setBusy(true); setError(''); try {
        setPreview(await request('/api/admin/commerce', { ...payload(), revision, op: 'calendar-preview' }));
    }
    catch (e: any) {
        setError(e.message);
    }
    finally {
        setBusy(false);
    } };
    return <Modal label={t("요금·재고 변경")} onClose={onClose}><div className="cm-editor"><span className="eyebrow">RATE & AVAILABILITY</span><h2>{from === to ? t("일자별 요금·재고 변경") : t("기간·요일 일괄 변경")}</h2><p>{p.title} · {p.currency} · {p.unit === 'PERSON' ? t("인원") : p.unit === 'GROUP' ? t("그룹") : t("차량")}{' '}{t("기준")}</p><div className="cm-form-grid"><Field label={t("시작일")}><DateInput value={from} onValueChange={dateValue => setFrom(dateValue)}/></Field><Field label={t("종료일")}><DateInput value={to} onValueChange={dateValue => setTo(dateValue)}/></Field></div><Weekdays value={days} onChange={setDays}/><div className="cm-patches"><div><label className="cm-check"><input type="checkbox" disabled={!can('pricing.write')} checked={applyPrice} onChange={e => setApplyPrice(e.target.checked)}/>{t("판매가 변경")}</label><input aria-label={t("변경 판매가")} type="number" min={0} step={['KRW', 'JPY'].includes(p.currency) ? 1 : 0.01} disabled={!applyPrice} value={price} placeholder={t("빈칸: 기본 판매가 ") + (p.price ?? t("문의"))} onChange={e => setPrice(e.target.value)}/><small>{t("빈칸으로 적용하면 일자 요금을 해제하고 기본 판매가를 사용합니다.")}</small></div><div><label className="cm-check"><input type="checkbox" disabled={!can('inventory.write')} checked={applyCapacity} onChange={e => setApplyCapacity(e.target.checked)}/>{t("총 재고 수량 변경")}</label><input aria-label={t("변경 재고 수량")} type="number" min={0} max={100000} disabled={!applyCapacity} value={capacity} onChange={e => setCapacity(Number(e.target.value))}/><small>{t("잔여 수량이 아닌 총 할당량입니다. 이미 접수된 수량보다 작게 저장할 수 없습니다.")}</small></div><div><label className="cm-check"><input type="checkbox" disabled={!can('inventory.write')} checked={applyBlackout} onChange={e => setApplyBlackout(e.target.checked)}/>{t("Black-out 상태 변경")}</label><select aria-label={t("Black-out 상태")} disabled={!applyBlackout} value={blackout ? '1' : '0'} onChange={e => setBlackout(e.target.value === '1')}><option value="0">{t("판매 허용")}</option><option value="1">{t("Black-out · 신규 판매 중지")}</option></select></div><div><label className="cm-check"><input type="checkbox" disabled={!can('inventory.write')} checked={applyNote} onChange={e => setApplyNote(e.target.checked)}/>{t("운영 메모 변경")}</label><input aria-label={t("운영 메모")} disabled={!applyNote} value={note} maxLength={300} onChange={e => setNote(e.target.value)}/></div></div>
 {error && <div className="alert error" role="alert">{t(error)}</div>}<button className="button secondary" disabled={busy} onClick={inspect}>{busy ? <Loader2 size={16} className="spin"/> : <Search size={16}/>}{t("변경 내용 미리보기")}</button>
 {preview && <div className="cm-preview"><h3>{t('{count}일 변경 예정').replace('{count}', String(preview.preview.length))}</h3><p>{t("선택한 항목만 덮어쓰며 기존 예약은 유지됩니다.")}</p><div className="cm-table-wrap"><table><thead><tr><th>{t("날짜")}</th><th>{t("일자 요금")}</th><th>{t("총 재고")}</th><th>{t("접수·확정")}</th><th>{t("판매 상태")}</th></tr></thead><tbody>{preview.preview.map((d: any) => <tr key={d.date}><td>{d.date}</td><td>{can('pricing.read') ? <>{d.oldPrice === null ? t("기본") : money(d.oldPrice, p.currency)} → {d.price === null ? t("기본") : money(d.price, p.currency)}</> : '—'}</td><td>{can('inventory.read') ? <>{d.oldCapacity} → <strong>{d.capacity}</strong></> : '—'}</td><td>{can('inventory.read') ? d.used : '—'}</td><td>{can('inventory.read') ? (d.blackout ? 'Black-out' : t("판매 허용")) : '—'}</td></tr>)}</tbody></table></div><button className="button" disabled={busy} onClick={async () => { setBusy(true); setError(''); try {
        await act({ op: 'calendar-apply', ...payload() });
        onClose();
    }
    catch (e: any) {
        setError(e.message);
    }
    finally {
        setBusy(false);
    } }}>{t('검토한 {count}일에 적용').replace('{count}', String(preview.preview.length))}</button></div>}
 </div></Modal>;
}
function Weekdays({ value, onChange }: any) { const { locale, t } = useI18n(); const weekdays = saleWeekdays(locale); return <div className="cm-week-select"><span>{t("적용 요일")}</span><div>{weekdays.map((w, n) => <button key={w} type="button" aria-pressed={value.includes(n)} className={value.includes(n) ? 'active' : ''} onClick={() => onChange(value.includes(n) ? value.filter((d: number) => d !== n) : [...value, n])}>{w}</button>)}</div><div className="cm-week-presets"><button type="button" onClick={() => onChange([0, 1, 2, 3, 4, 5, 6])}>{t("전체")}</button><button type="button" onClick={() => onChange([1, 2, 3, 4, 5])}>{t("평일")}</button><button type="button" onClick={() => onChange([0, 6])}>{t("주말")}</button></div></div>; }
function PromotionEditor({ initial, products, currencies, busy, onSave, onClose }: any) { const { locale, t } = useI18n(); const [p, setP] = useState({ ...initial }), [error, setError] = useState(''); const set = (k: string, v: any) => setP((p: any) => ({ ...p, [k]: v })); return <Modal label={t("프로모션 편집")} onClose={onClose}><form className="cm-editor" onSubmit={async (e) => { e.preventDefault(); setError(''); try {
    await onSave(p);
}
catch (e: any) {
    setError(e.message);
} }}><span className="eyebrow">PROMOTIONS</span><h2>{t("프로모션 등록·편집")}</h2><div className="cm-form-grid"><Field label={t("프로모션명")}><input value={p.name} maxLength={100} onChange={e => set('name', e.target.value)} required/></Field><Field label={t("할인 방식")}><select value={p.type} onChange={e => set('type', e.target.value)}><option value="PERCENT">{t("정률 · 상품 합계의 %")}</option><option value="FIXED">{t("정액 · 예약 1건당 할인")}</option></select></Field><Field label={p.type === 'PERCENT' ? t("할인율 (%)") : t("할인 금액")}><input type="number" min={0.01} max={p.type === 'PERCENT' ? 100 : 100000000} step={0.01} value={p.value} onChange={e => set('value', Number(e.target.value))}/></Field>{p.type === 'FIXED' && <Field label={t("정액 할인 통화")}><select value={p.currency} onChange={e => set('currency', e.target.value)}>{currencies.map((c: string) => <option key={c}>{c}</option>)}</select></Field>}<Field label={t("여행일 시작")}><DateInput value={p.start} onValueChange={dateValue => set('start', dateValue)} required/></Field><Field label={t("여행일 종료")}><DateInput value={p.end} onValueChange={dateValue => set('end', dateValue)} required/></Field><Field label={t("접수일 시작 (한국 기준)")}><DateInput value={p.bookingStart} onValueChange={dateValue => set('bookingStart', dateValue)} required/></Field><Field label={t("접수일 종료 (한국 기준)")}><DateInput value={p.bookingEnd} onValueChange={dateValue => set('bookingEnd', dateValue)} required/></Field></div><Weekdays value={p.weekdays} onChange={(v: number[]) => set('weekdays', v)}/><div className="cm-product-select"><h3>{t("적용 상품")}</h3><p>{t("정률 할인은 미선택 시 전체 상품, 정액 할인은 동일 통화의 상품을 지정합니다.")}</p>{products.map((x: Product) => <label className="cm-check" key={x.id}><input type="checkbox" checked={p.productIds.includes(x.id)} onChange={e => set('productIds', e.target.checked ? [...p.productIds, x.id] : p.productIds.filter((id: string) => id !== x.id))}/>{x.title} <small>{x.currency}</small></label>)}</div><label className="cm-check"><input type="checkbox" checked={p.enabled} onChange={e => set('enabled', e.target.checked)}/>{t("프로모션 사용")}</label><p className="cm-hint">{t("동시 적용 조건에 해당하면 할인 금액이 가장 큰 프로모션 1개만 적용합니다. 정액 할인은 상품 합계를 초과하지 않습니다.")}</p>{error && <div className="alert error">{t(error)}</div>}<div className="cm-editor-footer"><span>{t("변경 후 기존 견적은 다시 계산해야 합니다.")}</span><button className="button" disabled={busy}>{t("프로모션 저장")}</button></div></form></Modal>; }
function FxManager({ data, act, busy }: any) { const { locale, t } = useI18n(); const empty = { currency: 'USD', rate: '', from: dayNow(), to: dayNow(), source: '' }; const [fx, setFx] = useState<any>(empty), [error, setError] = useState(''); return <><div className="cm-fx-layout"><form className="cm-box" onSubmit={async (e) => { e.preventDefault(); setError(''); try {
    await act({ op: 'save-fx', rate: { ...fx, rate: Number(fx.rate) } });
}
catch (e: any) {
    setError(e.message);
} }}><h2>{t("환율 설정")}</h2><p>{t("외화 1단위에 대한 KRW 금액입니다. KRW는 1로 고정됩니다.")}</p><Field label={t("기준 외화")}><select value={fx.currency} onChange={e => setFx({ ...fx, currency: e.target.value })}>{Object.keys(data.currencies).filter(c => c !== 'KRW').map(c => <option key={c}>{c}</option>)}</select></Field><Field label={'1 ' + fx.currency + ' = KRW'}><input type="number" step="0.000001" min="0.000001" value={fx.rate} onChange={e => setFx({ ...fx, rate: e.target.value })} required/></Field><div className="cm-form-grid"><Field label={t("유효 시작일")}><DateInput value={fx.from} onValueChange={dateValue => setFx({ ...fx, from: dateValue })} required/></Field><Field label={t("유효 종료일")}><DateInput value={fx.to} onValueChange={dateValue => setFx({ ...fx, to: dateValue })} required/></Field></div><Field label={t("출처·설정 근거")}><input value={fx.source} maxLength={200} onChange={e => setFx({ ...fx, source: e.target.value })} placeholder={t("예: 계약 적용환율 · 은행 고시 기준")} required/></Field>{error && <div className="alert error">{t(error)}</div>}<button className="button" disabled={busy}>{t("환율 저장")}</button></form><div className="cm-box"><h2>{t("등록 환율")}</h2><p>{t("적용 순서: 일자 판매가 → 할인 → KRW 환산 → 원 단위 반올림.")}</p>{data.rates.map((r: any) => <article className="cm-fx-rate" key={r.currency}><div><strong>1 {r.currency} = {r.rate.toLocaleString('ko-KR', { maximumFractionDigits: 6 })} KRW</strong><span className={'status ' + (dayNow() >= r.from && dayNow() <= r.to ? 'ready' : 'waiting')}>{dayNow() >= r.from && dayNow() <= r.to ? t("유효") : t("기간 외")}</span></div><p>{r.from} ~ {r.to}</p><small>{r.source} · {new Date(r.updatedAt).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}</small><button className="text-link" onClick={() => setFx(r)}>{t("수정")}</button></article>)}{!data.rates.length && <p className="cm-hint">{t("등록된 외화 환율이 없습니다.")}</p>}<div className="cm-hint">{t("실시간 환율 연동은 사용하지 않습니다. 유효한 환율이 없는 외화 상품은 견적·예약이 차단됩니다. 예약 당시 환율과 계산 내역은 보존됩니다.")}</div></div></div></>; }
