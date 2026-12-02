'use client';
import {PackagePickupEditor} from './package-pickup';
import {PackageServiceEditor} from './package-service-details';
import { SaleCalendarControls, SaleCalendarWeekdays, SaleHolidayIndex, SaleCalendarLegend, useSaleHolidayCountry, saleWeekdays, saleCalendarOffset, saleDayAttributes, saleCalendarUsage } from './admin-sale-calendar';
import { useI18n } from './i18n';
import PackageOperationsEditor from './package-operations';
import DateInput from './date-input';
import { useEffect, useRef, useState } from 'react';
import { CalendarDays, Copy, Layers3, Loader2, Plus, RefreshCw, Save, Trash2 } from 'lucide-react';
import type { Product } from '@/lib/catalog';
import type { SellingModel, SaleOption, StockPool } from '@/lib/selling-types';
import { newId, newModel, newOption, newPool } from '@/lib/selling-defaults';
import { money as formatMoney, request } from '@/lib/client';
import { Modal } from './shared';
import ProductRuleEditor from './product-rule-editor';
import BookingRequirementsEditor from './booking-requirements-editor';
import { normalizeBookingRequirements } from '@/lib/booking-requirements';
import { normalizeBookingRules } from '@/lib/product-rules';
import { useAdminPermissions } from './admin-permissions';
import {adminReadIdentity,useAdminRead,useAdminFeedback} from './admin-read';
const dayNow = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(Date.now());
function range(month: string) { const [y, m] = month.split('-').map(Number); return { from: month + '-01', to: new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10) }; }
function Field({ name, children }: {
    name: string;
    children: React.ReactNode;
}) { const { locale, t } = useI18n(); return <label className="cm-field"><span>{name}</span>{children}</label>; }
const optionsOf = (m: SellingModel) => m.packages.flatMap(pkg => pkg.options.map(option => ({ pkg, option })));
export default function SellingAdmin({onCatalogChange}:{onCatalogChange:()=>void}){
    const {user}=useAdminPermissions();
    return <SellingOperations key={adminReadIdentity(user)} onCatalogChange={onCatalogChange}/>;
}
function SellingOperations({ onCatalogChange }: {
    onCatalogChange: () => void;
}) {
    const { locale, t } = useI18n();
    const week = saleWeekdays(locale);
    const { country, choose } = useSaleHolidayCountry();
    const money = (value: number, currency?: string) => formatMoney(value, currency, locale);
    const { can, canAction, user } = useAdminPermissions();
    const [products, setProducts] = useState<Product[]>([]), [productId, setProductId] = useState(''), [month, setMonth] = useState(dayNow().slice(0, 7)), [view, setView] = useState('config'), [optionId, setOptionId] = useState(''), [slotId, setSlotId] = useState(''), [poolId, setPoolId] = useState(''), [draft, setDraft] = useState<SellingModel | null>(null), [saving, setBusy] = useState(false), [bulk, setBulk] = useState<any>(null);
    const index=useAdminRead<any>('/api/admin/commerce','selling-index',d=>{setProducts(d.products);const wanted=new URLSearchParams(window.location.search).get('product');setProductId(d.products.some((p:Product)=>p.id===wanted)?wanted!:d.products[0]?.id??'')});
    const bounds = range(month),q=new URLSearchParams({productId,...bounds,...(view==='options'&&optionId?{optionId,...(slotId?{slotId}:{})}:{}),...(view==='pools'&&poolId?{poolId}:{})});
    const read=useAdminRead<any>(productId?'/api/admin/selling?'+q:null,view,d=>{setDraft(d.model.packages.length || d.model.pools.length ? structuredClone(d.model) : newModel(d.product, t)); const entries = optionsOf(d.model); if (!entries.some(e => e.option.id === optionId)) {
        const opt = entries[0]?.option;
        setOptionId(opt?.id ?? '');
        setSlotId(opt?.slotIds[0] ?? '');
    } if (!d.model.pools.some((p: StockPool) => p.id === poolId))
        setPoolId(d.model.pools[0]?.id ?? ''); });
    const data=read.data,load=read.load,busy=saving||read.loading||!data,flight=useRef(false),feedback=useAdminFeedback(read.scope),error=feedback.error||read.error||index.error,{notice,setError,setNotice}=feedback;
    useEffect(()=>{flight.current=false;setBusy(false);setBulk(null)},[read.scope]);
    const act = async (payload: any) => { if(flight.current||!data||!read.isCurrent(read.scope))return; if (!canAction('selling', 'POST', payload)) {
        setError(t("이 역할에는 변경 권한이 없습니다."));
        throw Error(t("이 역할에는 변경 권한이 없습니다."));
    } const owner=read.scope;flight.current=true;read.invalidate();setBusy(true); setError(''); try {
        const r = await request('/api/admin/selling', { ...payload, productId, revision: data.revision }, undefined, user?.id);
        if(!read.isCurrent(owner))return r;
        const latest=await load();
        if(!read.isCurrent(owner))return r;
        onCatalogChange();
        if(latest)setNotice(t("패키지 판매 설정을 저장했습니다."));
        return r;
    }
    catch (e: any) {
        if(read.isCurrent(owner))setError(e.message);
        throw e;
    }
    finally {
        if(read.isCurrent(owner)){flight.current=false;setBusy(false);}
    } };
    const mutate = (fn: (m: SellingModel) => void) => { if (!canAction('selling', 'POST', { op: 'save-model' }))
        return; setDraft(old => { const m = structuredClone(old!); fn(m); return m; }); };
    const dirty = !!draft && !!data && JSON.stringify(draft) !== JSON.stringify(data.model);
    const entries: ReturnType<typeof optionsOf> = data ? optionsOf(data.model) : [], selected = entries.find(e => e.option.id === optionId), pool: StockPool | undefined = data?.model.pools.find((p: StockPool) => p.id === (view === 'options' ? selected?.option.poolId : poolId));
    const currency = data?.currency ?? 'KRW';
    return <div className="commerce selling-admin" aria-busy={read.loading||index.loading}><div className="cm-heading"><div><span className="eyebrow">PACKAGES & SHARED INVENTORY</span><h1>{t("패키지·옵션")}</h1><p>{t("옵션별 인원 요금과 시간대, 패키지 간 공유 재고를 관리합니다.")}</p></div><button className="button secondary small" disabled={saving||read.loading||index.loading} onClick={() => void (productId?load():index.load())}><RefreshCw size={16}/>{t("새로고침")}</button></div>
  <div className="cm-toolbar"><Field name={t("패키지 관리 상품")}><select disabled={saving} value={productId} onChange={e => { setProductId(e.target.value); setOptionId(''); setSlotId(''); setPoolId(''); setDraft(null); setView('config'); setError(''); setNotice(''); }}>{products.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}</select></Field>{view !== 'config' && <span />}</div>
  {view !== 'config' && <SaleCalendarControls month={month} onChange={setMonth} country={country} onCountryChange={choose} disabled={saving}/>}
  {error && <div className="alert error" role="alert">{t(error)}</div>}{notice && <div className="cm-notice" role="status">{t(notice)}</div>}
  <div className="cm-tabs">{[['config', t("패키지·옵션 구성")], ['options', t("옵션별 요금·판매일")], ['pools', t("공유 재고 캘린더")]].map(([k, label]) => <button key={k} className={view === k ? 'active' : ''} disabled={busy || k !== 'config' && (!data?.model.enabled || dirty) || k === 'options' && !can('pricing.read') && !can('inventory.read') || k === 'pools' && !can('inventory.read')} onClick={() => { setView(k); setError(''); setNotice(''); }}>{t(label)}</button>)}</div>
  {!data || !draft ? <div className="cm-loading"><Loader2 className="spin"/>{t("설정을 불러오는 중입니다.")}</div> : view === 'config' ? <fieldset className="sv-config" disabled={busy||!canAction('selling', 'POST', { op: 'save-model' })}>
   <div className="sv-model-bar"><label className="cm-check"><input type="checkbox" checked={draft.enabled} onChange={e => mutate(m => { m.enabled = e.target.checked; })}/>{t("이 상품을 패키지·옵션 방식으로 판매")}</label><button className="button" disabled={busy || !dirty} onClick={() => act({ op: 'save-model', model: draft }).catch(() => { })}><Save size={17}/>{t("구성 저장")}</button></div>
   <p className="cm-hint">{t("먼저 재고 그룹과 시간대를 만들고 옵션에 연결하세요. 서로 다른 패키지라도 같은 재고 그룹에 연결하면 재고를 공유합니다. 구성 저장 후 옵션 판매일과 공유 재고를 각각 등록해야 예약할 수 있습니다.")}</p>
   <section className="sv-section"><div className="sv-section-heading"><div><h2>{t("공유 재고 그룹")}</h2><p>{t("실제로 함께 사용하는 좌석·차량·가이드 등의 재고입니다.")}</p></div><button className="button secondary small" onClick={() => mutate(m => { m.pools.push(newPool(t)); })}><Plus size={16}/>{t("재고 그룹 추가")}</button></div>
   <div className="sv-pool-list">{draft.pools.map((g, gi) => <article className="sv-pool-card" key={g.id}><div className="sv-card-heading"><Layers3 size={19}/><strong>{g.name || t("재고 그룹")}</strong><button className="icon-button" aria-label={g.name + t(" 재고 그룹 제거")} onClick={() => mutate(m => { m.pools.splice(gi, 1); })}><Trash2 size={16}/></button></div><div className="cm-form-grid"><Field name={t("재고 그룹명")}><input value={g.name} maxLength={150} onChange={e => mutate(m => { m.pools[gi].name = e.target.value; })}/></Field><Field name={t("공유 범위")}><select value={g.scope} onChange={e => mutate(m => { m.pools[gi].scope = e.target.value as any; })}><option value="TIME">{t("겹치는 시간에 공유 · 시간 종료 후 재사용")}</option><option value="DAY">{t("하루 전체 공유 · 시간대가 달라도 합산")}</option></select></Field><Field name={t("재고 차감 기준")}><select value={g.unit} onChange={e => mutate(m => { m.pools[gi].unit = e.target.value as any; m.pools[gi].unitLabel = e.target.value === 'PERSON' ? t("명") : t("개"); })}><option value="PERSON">{t("인원 수")}</option><option value="UNIT">{t("예약 수량 (차량·팀 등)")}</option></select></Field><Field name={t("재고 표시 단위")}><input value={g.unitLabel} maxLength={20} onChange={e => mutate(m => { m.pools[gi].unitLabel = e.target.value; })} placeholder={t("명, 대, 척, 팀")}/></Field></div>{g.unit === 'PERSON' && <label className="cm-check"><input type="checkbox" checked={g.countInfants} onChange={e => mutate(m => { m.pools[gi].countInfants = e.target.checked; })}/>{t("유아도 재고 인원에 포함")}</label>}
   <div className="sv-slot-heading"><h3>{t("시간대")}<small>{data.product.timezone ?? 'Asia/Seoul'}{t("· 같은 날 시작·종료")}</small></h3><button className="text-link" onClick={() => mutate(m => { m.pools[gi].slots.push({ id: newId('slot'), name: t("새 시간대"), start: '09:00', end: '12:00', enabled: true }); })}>{t("시간대 추가")}</button></div><div className="sv-slots">{g.slots.map((s, si) => <div key={s.id}><Field name={t("시간대명")}><input value={s.name} onChange={e => mutate(m => { m.pools[gi].slots[si].name = e.target.value; })}/></Field><Field name={t("시작")}><input value={s.start} placeholder="09:00" maxLength={5} onChange={e => mutate(m => { m.pools[gi].slots[si].start = e.target.value; })}/></Field><Field name={t("종료")}><input value={s.end} placeholder={t("12:00 또는 24:00")} maxLength={5} onChange={e => mutate(m => { m.pools[gi].slots[si].end = e.target.value; })}/></Field><label className="cm-check"><input type="checkbox" checked={s.enabled} onChange={e => mutate(m => { m.pools[gi].slots[si].enabled = e.target.checked; })}/>{t("사용")}</label><button className="icon-button" aria-label={s.name + t(" 시간대 제거")} onClick={() => mutate(m => { m.pools[gi].slots.splice(si, 1); })}><Trash2 size={15}/></button></div>)}</div></article>)}</div></section>
   <section className="sv-section"><div className="sv-section-heading"><div><h2>{t("패키지와 판매 옵션")}</h2><p>{t("각 옵션에 요금·인원 조건·재고 그룹·시간대를 지정합니다.")}</p></div><button className="button secondary small" disabled={!draft.pools.length} onClick={() => mutate(m => { m.packages.push({ id: newId('pkg'), name: t("새 패키지"), description: '', enabled: true, options: [newOption(m.pools[0], 0, t)] }); })}><Plus size={16}/>{t("패키지 추가")}</button></div>
   {draft.packages.map((pkg, pi) => <article className="sv-package" key={pkg.id}><div className="sv-package-top"><Field name={t("패키지명")}><input value={pkg.name} maxLength={150} onChange={e => mutate(m => { m.packages[pi].name = e.target.value; })}/></Field><label className="cm-check"><input type="checkbox" checked={pkg.enabled} onChange={e => mutate(m => { m.packages[pi].enabled = e.target.checked; })}/>{t("패키지 사용")}</label><button className="icon-button" aria-label={pkg.name + t(" 패키지 제거")} onClick={() => mutate(m => { m.packages.splice(pi, 1); })}><Trash2 size={16}/></button></div><Field name={t("패키지 안내")}><textarea rows={2} value={pkg.description} maxLength={1000} onChange={e => mutate(m => { m.packages[pi].description = e.target.value; })}/></Field>
    <PackagePickupEditor key={read.scope+':pickup:'+pkg.id} scopeKey={read.scope+':'+pkg.id} value={pkg.pickupSettings} disabled={busy||!canAction('selling','POST',{op:'save-model'})} onChange={value=>mutate(m=>{const target=m.packages.find(p=>p.id===pkg.id);if(!target)return;if(value)target.pickupSettings=value;else delete target.pickupSettings})}/>
    <PackageServiceEditor key={read.scope+':'+pkg.id} scopeKey={read.scope+':'+pkg.id} value={pkg.serviceDetails} disabled={busy||!canAction('selling','POST',{op:'save-model'})} onChange={value=>mutate(m=>{const target=m.packages.find(p=>p.id===pkg.id);if(!target)return;if(value)target.serviceDetails=value;else delete target.serviceDetails})}/>
    <PackageOperationsEditor resources={data?.supplierResources ?? []} templates={data?.supplierTemplates ?? []} canChooseSupplier={can('packages.operations') && can('suppliers.read')} optionIds={pkg.options.filter(o => o.enabled).map(o => o.id)} value={pkg.operations} disabled={busy || !can('packages.operations')} onChange={value => mutate(m => { if (value)
                m.packages[pi].operations = value;
            else
                delete m.packages[pi].operations; })}/>
    {pkg.options.map((o, oi) => <OptionEditor key={o.id} option={o} pools={draft.pools} currency={currency} onChange={(key, value) => mutate(m => { const option = m.packages[pi].options[oi]; (option as any)[key] = value; if (key === 'poolId')
                option.slotIds = m.pools.find(p => p.id === value)?.slots.map(s => s.id) ?? []; })} onDuplicate={() => mutate(m => { m.packages[pi].options.push({ ...structuredClone(o), id: newId('opt'), name: o.name + t(" (복제)") }); })} onRemove={() => mutate(m => { m.packages[pi].options.splice(oi, 1); })}/>)}
    <button className="button secondary small" disabled={!draft.pools.length} onClick={() => mutate(m => { m.packages[pi].options.push(newOption(m.pools[0], 0, t)); })}><Plus size={16}/>{t("판매 옵션 추가")}</button></article>)}
   </section><div className="sv-save-bottom"><span>{dirty ? t("저장하지 않은 구성 변경이 있습니다.") : t("구성을 저장한 상태입니다.")}</span><button className="button" disabled={busy || !dirty} onClick={() => act({ op: 'save-model', model: draft }).catch(() => { })}>{t("패키지·옵션 구성 저장")}</button></div>
  </fieldset> : <>
   {view === 'options' ? <div className="cm-toolbar"><Field name={t("판매 옵션")}><select value={optionId} onChange={e => { const entry = entries.find(x => x.option.id === e.target.value); setOptionId(e.target.value); setSlotId(entry?.option.slotIds[0] ?? ''); }}>{entries.map(({ pkg, option }) => <option key={option.id} value={option.id}>{pkg.name} / {option.name}</option>)}</select></Field><Field name={t("판매 시간대")}><select value={slotId} onChange={e => setSlotId(e.target.value)}>{pool?.slots.filter(s => selected?.option.slotIds.includes(s.id)).map(s => <option key={s.id} value={s.id}>{s.name} · {s.start}–{s.end}</option>)}</select></Field><button className="button" disabled={!selected || !can('pricing.write') && !can('inventory.write')} onClick={() => setBulk({ mode: 'option', ...bounds, slotIds: selected?.option.slotIds ?? [] })}><CalendarDays size={17}/>{t("옵션 판매일 일괄 등록·변경")}</button></div> : <div className="cm-toolbar"><Field name={t("공유 재고 그룹")}><select value={poolId} onChange={e => setPoolId(e.target.value)}>{data.model.pools.map((p: StockPool) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field><button className="button" disabled={!pool || !can('inventory.write')} onClick={() => setBulk({ mode: 'pool', ...bounds })}><CalendarDays size={17}/>{t("공유 재고 일괄 등록·변경")}</button></div>}
   {pool && <div className="cm-summary"><span>{t("공유 그룹")} <strong>{pool.name}</strong></span><span>{t("방식")} <strong>{pool.scope === 'TIME' ? t("겹치는 시간만 합산") : t("하루 전체 합산")}</strong></span><span>{t("재고 단위")} <strong>{pool.unitLabel}</strong></span><small>{view === 'options' ? t("옵션 판매 한도와 공유 잔여량 중 작은 수량까지 판매합니다.") : t("여러 패키지의 모든 연결 옵션이 이 재고를 함께 차감합니다.")}</small></div>}
   <div className="cm-calendar admin-sale-calendar"><SaleCalendarWeekdays /><div className="cm-days">{Array.from({ length: saleCalendarOffset(month, locale) }, (_, i) => <div className="cm-day-empty" key={'blank' + i}/>)}{(view === 'options' ? data.days : data.poolDays).map((d: any) => <button key={d.date + '-' + (d.slotId ?? '')} {...saleDayAttributes(d.date, country, locale)} disabled={view === 'pools' ? !can('inventory.write') : !can('pricing.write') && !can('inventory.write')} className={'cm-day ' + (!d.configured || can('inventory.read') && view === 'options' && !d.poolConfigured ? 'unset' : d.blackout || d.poolBlackout ? 'blackout' : d.remaining === 0 ? 'soldout' : 'open')} onClick={() => setBulk(view === 'options' ? { mode: 'option', from: d.date, to: d.date, slotIds: [d.slotId] } : { mode: 'pool', from: d.date, to: d.date })}><span className="cm-day-date">{Number(d.date.slice(-2))}<small>{!can('inventory.read') ? (d.configured ? t("요금 설정") : t("미설정")) : d.blackout || d.poolBlackout ? 'Black-out' : !d.configured || view === 'options' && !d.poolConfigured ? t("미설정") : d.remaining > 0 ? t("판매 가능") : t("품절")}</small></span><SaleHolidayIndex date={d.date} country={country}/>{view === 'options' && can('pricing.read') && <strong>{selected?.option.pricingMode === 'PAX' ? <>{t("성인")} {money(d.adultPrice, currency)}{selected.option.childAllowed && <small className="sv-child-rate">{t("아동")} {money(d.childPrice, currency)}</small>}</> : money(d.unitPrice, currency)}</strong>}{can('inventory.read') && <><span>{t("잔여")} <b>{d.remaining}</b> {pool?.unitLabel}</span><small>{saleCalendarUsage(t, view, d)}</small></>}</button>)}</div></div>
   <SaleCalendarLegend month={month} country={country}/><p className="cm-hint sv-calendar-hint">{view === 'options' ? t("옵션 판매일과 공유 재고가 모두 설정되어야 예약할 수 있습니다. 같은 재고 그룹을 연결한 다른 패키지 예약도 잔여량에 반영됩니다.") : t("시간 공유는 예약 시간이 실제로 겹치는 최대 점유량을 사용합니다. 종료 시간과 다음 예약의 시작 시간이 같으면 재사용할 수 있습니다.")}</p>
  </>}
  {bulk && data && pool && <SellingBulk key={JSON.stringify(bulk)} initial={bulk} productId={productId} option={selected?.option} pool={pool} currency={currency} revision={data.revision} act={act} onClose={() => setBulk(null)}/>}
 </div>;
}
function OptionEditor({ option: o, pools, currency, onChange, onDuplicate, onRemove }: {
    option: SaleOption;
    pools: StockPool[];
    currency: string;
    onChange: (key: string, value: any) => void;
    onDuplicate: () => void;
    onRemove: () => void;
}) {
    const { locale, t } = useI18n();
    const pool = pools.find(p => p.id === o.poolId);
    return <details className="sv-option" open><summary>{o.name || t("판매 옵션")} <span>{o.pricingMode === 'PAX' ? t("인원별 요금") : t("수량당 요금")} · {pool?.name ?? t("재고 미연결")}</span></summary><div className="sv-option-body"><div className="sv-option-tools"><label className="cm-check"><input type="checkbox" checked={o.enabled} onChange={e => onChange('enabled', e.target.checked)}/>{t("옵션 사용")}</label><button className="text-link" onClick={onDuplicate}><Copy size={15}/>{t("복제")}</button><button className="text-link" onClick={onRemove}>{t("옵션 제거")}</button></div><div className="cm-form-grid"><Field name={t("옵션명")}><input value={o.name} maxLength={150} onChange={e => onChange('name', e.target.value)}/></Field><Field name={t("요금 기준")}><select value={o.pricingMode} onChange={e => onChange('pricingMode', e.target.value)}><option value="PAX">{t("성인·아동·유아별 요금")}</option><option value="UNIT">{t("그룹·차량 등 예약 수량당 요금")}</option></select></Field><Field name={t("연결 재고 그룹")}><select value={o.poolId} onChange={e => onChange('poolId', e.target.value)}>{pools.map(p => <option key={p.id} value={p.id}>{p.name} ({p.unitLabel})</option>)}</select></Field>{pool?.unit === 'UNIT' && <Field name={o.pricingMode === 'PAX' ? t("예약 1건당 재고 차감량") : t("예약 수량 1개당 재고 차감량")}><input type="number" min={1} max={100} value={o.unitsPerBooking} onChange={e => onChange('unitsPerBooking', Number(e.target.value))}/></Field>}{o.pricingMode === 'PAX' ? <><RateField label={t("성인 기본가 (") + currency + ')'} value={o.adultPrice} currency={currency} onChange={v => onChange('adultPrice', v)}/><div><label className="cm-check"><input type="checkbox" checked={o.childAllowed} onChange={e => { onChange('childAllowed', e.target.checked); if (e.target.checked && o.childPrice === null)
        onChange('childPrice', o.adultPrice); }}/>{t("아동 예약 허용")}</label>{o.childAllowed && <RateField label={t("아동 기본가 (") + currency + ')'} value={o.childPrice ?? 0} currency={currency} onChange={v => onChange('childPrice', v)}/>}</div><div><label className="cm-check"><input type="checkbox" checked={o.infantAllowed} onChange={e => { onChange('infantAllowed', e.target.checked); if (e.target.checked && o.infantPrice === null)
        onChange('infantPrice', 0); }}/>{t("유아 예약 허용")}</label>{o.infantAllowed && <RateField label={t("유아 기본가 (") + currency + ')'} value={o.infantPrice ?? 0} currency={currency} onChange={v => onChange('infantPrice', v)}/>}</div></> : <><RateField label={t("수량당 기본가 (") + currency + ')'} value={o.unitPrice} currency={currency} onChange={v => onChange('unitPrice', v)}/><label className="cm-check"><input type="checkbox" checked={o.childAllowed} onChange={e => onChange('childAllowed', e.target.checked)}/>{t("아동 예약 허용")}</label><label className="cm-check"><input type="checkbox" checked={o.infantAllowed} onChange={e => onChange('infantAllowed', e.target.checked)}/>{t("유아 예약 허용")}</label></>}
 <Field name={t("최소 성인 수")}><input type="number" min={0} max={100} value={o.minAdults} onChange={e => onChange('minAdults', Number(e.target.value))}/></Field><Field name={t("최소 총 인원")}><input type="number" min={1} max={100} value={o.minPax} onChange={e => onChange('minPax', Number(e.target.value))}/></Field><Field name={t("최대 총 인원")}><input type="number" min={1} max={100} value={o.maxPax} onChange={e => onChange('maxPax', Number(e.target.value))}/></Field><Field name={t("아동 최소 나이")}><input type="number" min={1} max={17} value={o.childMinAge} onChange={e => onChange('childMinAge', Number(e.target.value))}/></Field><Field name={t("아동 최대 나이")}><input type="number" min={1} max={17} value={o.childMaxAge} onChange={e => onChange('childMaxAge', Number(e.target.value))}/></Field><Field name={t("서비스 언어")}><input value={o.language} maxLength={100} onChange={e => onChange('language', e.target.value)}/></Field><Field name={t("픽업·미팅 안내")}><input value={o.pickup} maxLength={500} onChange={e => onChange('pickup', e.target.value)}/></Field></div><Field name={t("옵션 설명")}><textarea rows={2} value={o.description} maxLength={1000} onChange={e => onChange('description', e.target.value)}/></Field><details><summary>{t("옵션별 예약 마감·취소료")}</summary><label className="cm-check"><input type="checkbox" checked={!!o.bookingRules} onChange={e => onChange('bookingRules', e.target.checked ? normalizeBookingRules(undefined) : undefined)}/>{t("상품 기본 규칙 대신 이 옵션의 규칙 사용")}</label>{o.bookingRules && <ProductRuleEditor value={o.bookingRules} onChange={rules => onChange('bookingRules', rules)}/>}</details><details><summary>{t("옵션별 예약 입력 항목")}</summary><label className="cm-check"><input type="checkbox" checked={!!o.bookingRequirements} onChange={e => onChange('bookingRequirements', e.target.checked ? normalizeBookingRequirements() : undefined)}/>{t("상품 기본 입력 항목 대신 이 옵션의 설정 사용")}</label>{o.bookingRequirements && <BookingRequirementsEditor value={o.bookingRequirements} onChange={requirements => onChange('bookingRequirements', requirements)}/>}</details><div className="sv-allowed-slots"><strong>{t("판매할 시간대")}</strong>{pool?.slots.map(s => <label className="cm-check" key={s.id}><input type="checkbox" checked={o.slotIds.includes(s.id)} onChange={e => onChange('slotIds', e.target.checked ? [...o.slotIds, s.id] : o.slotIds.filter(id => id !== s.id))}/>{s.name} {s.start}–{s.end}{s.enabled ? '' : t(" (중지)")}</label>)}</div></div></details>;
}
function RateField({ label, value, currency, onChange }: {
    label: string;
    value: number;
    currency: string;
    onChange: (n: number) => void;
}) { const { locale, t } = useI18n(); return <Field name={label}><input type="number" min={0} max={100000000} step={['KRW', 'JPY'].includes(currency) ? 1 : .01} value={value} onChange={e => onChange(Number(e.target.value))}/></Field>; }
function SellingBulk({ initial, productId, option, pool, currency, revision, act, onClose }: any) {
    const { locale, t } = useI18n();
    const week = saleWeekdays(locale);
    const money = (value: number, currency?: string) => formatMoney(value, currency, locale);
    const { can } = useAdminPermissions();
    const isPool = initial.mode === 'pool';
    const [from, setFrom] = useState(initial.from), [to, setTo] = useState(initial.to), [weekdays, setWeekdays] = useState([0, 1, 2, 3, 4, 5, 6]), [slots, setSlots] = useState<string[]>(initial.slotIds ?? []), [fields, setFields] = useState<Record<string, boolean>>(isPool ? { capacity: true, blackout: true } : can('inventory.write') ? { blackout: true } : option.pricingMode === 'PAX' ? { adultPrice: true } : { unitPrice: true }), [values, setValues] = useState<Record<string, any>>({ capacity: 0, quota: '', adultPrice: '', childPrice: '', infantPrice: '', unitPrice: '', blackout: false, note: '' }), [preview, setPreview] = useState<any>(null), [error, setError] = useState(''), [busy, setBusy] = useState(false);
    const payload = () => ({ productId, optionId: option?.id, poolId: pool.id, from, to, weekdays, slotIds: slots, patch: Object.fromEntries(Object.entries(fields).filter(([, v]) => v).map(([key]) => [key, ['quota', 'adultPrice', 'childPrice', 'infantPrice', 'unitPrice'].includes(key) ? values[key] === '' ? null : Number(values[key]) : values[key]])) });
    useEffect(() => setPreview(null), [from, to, weekdays, slots, fields, values, revision]);
    const inspect = async () => { setBusy(true); setError(''); try {
        setPreview(await request('/api/admin/selling', { ...payload(), revision, op: isPool ? 'pool-preview' : 'option-preview' }));
    }
    catch (e: any) {
        setError(e.message);
    }
    finally {
        setBusy(false);
    } };
    const patchField = (key: string, label: string, type = 'number') => <div key={key}><label className="cm-check"><input type="checkbox" disabled={!can(key.toLowerCase().includes('price') ? 'pricing.write' : 'inventory.write')} checked={!!fields[key]} onChange={e => setFields(f => ({ ...f, [key]: e.target.checked }))}/>{label}</label>{key === 'blackout' ? <select disabled={!fields[key] || !can(key.toLowerCase().includes('price') ? 'pricing.write' : 'inventory.write')} value={values[key] ? '1' : '0'} onChange={e => setValues(v => ({ ...v, [key]: e.target.value === '1' }))}><option value="0">{t("판매 허용")}</option><option value="1">{t("Black-out · 신규 접수 중지")}</option></select> : <input aria-label={label} disabled={!fields[key] || !can(key.toLowerCase().includes('price') ? 'pricing.write' : 'inventory.write')} type={type} min={0} step={key.toLowerCase().includes('price') && !['KRW', 'JPY'].includes(currency) ? .01 : 1} placeholder={key === 'quota' ? t("빈칸: 공유 재고 한도") : key.toLowerCase().includes('price') ? t("빈칸: 옵션 기본가") : ''} value={values[key]} onChange={e => setValues(v => ({ ...v, [key]: key === 'capacity' ? Number(e.target.value) : e.target.value }))}/>}</div>;
    return <Modal label={isPool ? t("공유 재고 설정") : t("옵션 요금·판매일 설정")} onClose={onClose}><div className="cm-editor"><span className="eyebrow">SCHEDULE & INVENTORY</span><h2>{isPool ? t("공유 재고 설정") : t("옵션 요금·판매일 설정")}</h2><p>{isPool ? pool.name : option?.name} · {isPool ? pool.unitLabel : currency}</p><div className="cm-form-grid"><Field name={t("시작일")}><DateInput value={from} onValueChange={dateValue => setFrom(dateValue)}/></Field><Field name={t("종료일")}><DateInput value={to} onValueChange={dateValue => setTo(dateValue)}/></Field></div><div className="cm-week-select"><span>{t("적용 요일")}</span><div>{week.map((w, n) => <button key={w} className={weekdays.includes(n) ? 'active' : ''} aria-pressed={weekdays.includes(n)} onClick={() => setWeekdays(d => d.includes(n) ? d.filter(x => x !== n) : [...d, n])}>{w}</button>)}</div><div className="cm-week-presets"><button onClick={() => setWeekdays([0, 1, 2, 3, 4, 5, 6])}>{t("전체")}</button><button onClick={() => setWeekdays([1, 2, 3, 4, 5])}>{t("평일")}</button><button onClick={() => setWeekdays([0, 6])}>{t("주말")}</button></div></div>{!isPool && <div className="sv-allowed-slots"><strong>{t("적용 시간대")}</strong>{pool.slots.filter((s: any) => option.slotIds.includes(s.id)).map((s: any) => <label className="cm-check" key={s.id}><input type="checkbox" checked={slots.includes(s.id)} onChange={e => setSlots(old => e.target.checked ? [...old, s.id] : old.filter(x => x !== s.id))}/>{s.name} {s.start}–{s.end}</label>)}</div>}
 <div className="cm-patches">{isPool ? patchField('capacity', t("공유 재고 총 수량")) : option.pricingMode === 'PAX' ? <>{patchField('adultPrice', t("성인 일자 요금"))}{option.childAllowed && patchField('childPrice', t("아동 일자 요금"))}{option.infantAllowed && patchField('infantPrice', t("유아 일자 요금"))}</> : patchField('unitPrice', t("수량당 일자 요금"))}{!isPool && patchField('quota', t("옵션·시간대별 판매 한도"))}{patchField('blackout', t("판매 상태 설정"))}{patchField('note', t("운영 메모"), 'text')}</div><p className="cm-hint">{isPool ? t("공유 총량은 연결된 모든 패키지·옵션이 함께 사용합니다. 시간 공유는 동시에 점유된 최대 수량보다 적게 줄일 수 없습니다.") : t("옵션 한도를 비워 적용하면 공유 재고만 따릅니다. 판매 상태를 허용으로 적용하면 해당 날짜·시간대의 판매일을 생성합니다. 공유 재고도 등록해야 예약할 수 있습니다.")}</p>{error && <div className="alert error" role="alert">{t(error)}</div>}<button className="button secondary" disabled={busy} onClick={inspect}>{t("변경 내용 미리보기")}</button>{preview && <div className="cm-preview"><h3>{t('{count}개 적용 예정').replace('{count}', String(preview.preview.length))}</h3><div className="cm-table-wrap"><table><thead><tr><th>{t("날짜 / 시간대")}</th><th>{isPool ? t("총 수량") : t("요금 (성인/아동 또는 수량당)")}</th><th>{isPool ? t("최대 점유") : t("판매 한도 / 접수")}</th><th>{t("상태")}</th></tr></thead><tbody>{preview.preview.map((r: any) => <tr key={r.date + (r.slotId ?? '')}><td>{r.date}<small>{pool.slots.find((s: any) => s.id === r.slotId)?.name}</small></td><td>{isPool ? `${r.oldCapacity} → ${r.capacity}` : !can('pricing.read') ? '—' : option.pricingMode === 'PAX' ? `${r.adultPrice === null ? t("기본") : money(r.adultPrice, currency)} / ${r.childPrice === null ? t("기본") : money(r.childPrice, currency)}` : r.unitPrice === null ? t("기본") : money(r.unitPrice, currency)}</td><td>{!can('inventory.read') ? '—' : isPool ? r.used : `${r.quota ?? t("공유")} / ${r.used}`}</td><td>{can('inventory.read') ? (r.blackout ? 'Black-out' : t("판매 허용")) : '—'}</td></tr>)}</tbody></table></div><button className="button" disabled={busy} onClick={async () => { setBusy(true); setError(''); try {
        await act({ ...payload(), op: isPool ? 'pool-apply' : 'option-apply' });
        onClose();
    }
    catch (e: any) {
        setError(e.message);
    }
    finally {
        setBusy(false);
    } }}>{t('검토한 {count}개 적용').replace('{count}', String(preview.preview.length))}</button></div>}</div></Modal>;
}
