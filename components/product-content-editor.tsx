'use client';
import { useState } from 'react';
import PoiLibrary from './poi-library';
import ProductSectionsEditor from './product-sections-editor';
import { useI18n } from './i18n';
import { poiLibraryText } from '@/lib/poi-library-messages';
import type { PoiGalleryReference, PoiView } from '@/lib/poi-library-types';
import RichContentEditor from './rich-content-editor';
import ContentOrderList from './content-order-list';
import type { Media } from '@/lib/catalog';
import type { ProductContent } from '@/lib/product-content';
import { normalizeProductContent } from '@/lib/product-content';
export default function ProductContentEditor({ productId, value, onChange, media = [], includes = [], excludes = [], libraryMedia = [], onLibraryMediaChange, disabled = false }: {
    productId:string;
    value?: ProductContent;
    disabled?: boolean;
    onChange: (content: ProductContent) => void;
    media?: Media[];
    includes?: string[];
    excludes?: string[];
    libraryMedia?: PoiGalleryReference[];
    onLibraryMediaChange?: (items: PoiGalleryReference[]) => void;
}) {
    const { locale, t } = useI18n(), T = (k: Parameters<typeof poiLibraryText>[1]) => poiLibraryText(locale, k), [libraryOpen, setLibraryOpen] = useState(false), [libraryError, setLibraryError] = useState('');
    const content = value ?? normalizeProductContent(undefined), set = (key: keyof ProductContent, value: any) => {if(!disabled)onChange({ ...content, [key]: value });};
    const selectPoi = (poi: PoiView, assets: string[]) => {
        if(disabled)return;
        const index = content.pois.findIndex(p => p.library?.id === poi.id);
        if (index < 0 && content.pois.length >= 14) {
            setLibraryError(T('limit'));
            return;
        }
        const pending = libraryMedia.filter(a => a.id !== poi.id).concat(assets.map(assetId => ({ id: poi.id, revision: poi.revision, assetId })));
        if (pending.length > 20) {
            setLibraryError(T('limit'));
            return;
        }
        const p = { id: index < 0 ? 'poi-' + crypto.randomUUID() : content.pois[index].id, name: poi.name, address: poi.address, latitude: poi.latitude, longitude: poi.longitude, library: { id: poi.id, revision: poi.revision }, localized: poi.translations };
        set('pois', index < 0 ? [...content.pois, p] : content.pois.map((old, i) => i === index ? p : old));
        onLibraryMediaChange?.(pending);
        setLibraryError('');
    };
    const detach = (i: number, remove = false) => {
        const p = content.pois[i];
        set('pois', remove ? content.pois.filter((_, j) => j !== i) : content.pois.map((old, j) => j === i ? (({ library, localized, ...copy }) => copy)(old) : old));
        if (p.library && !content.pois.some((q, j) => j !== i && q.library?.id === p.library?.id))
            onLibraryMediaChange?.(libraryMedia.filter(a => a.id !== p.library!.id));
    };
    return <div className="product-content-editor">
        <button type="button" className="button secondary" onClick={() => setLibraryOpen(!libraryOpen)}>{T('title')}</button>
        {libraryError && <p role="alert">{libraryError}</p>}
        {libraryOpen && <PoiLibrary onSelect={selectPoi}/>}
        <p>{T('chooseImages')}: {libraryMedia.length}</p>
        <div className="cm-form-grid">
            <label className="cm-field"><span>{t("국가")}</span><input maxLength={100} value={content.country} onChange={e => set('country', e.target.value)}/></label>
            <label className="cm-field"><span>{t("도시")}</span><input maxLength={100} value={content.city} onChange={e => set('city', e.target.value)}/></label>
        </div>
        <h3>{t("방문지")}<small>{content.pois.length} / 14</small></h3>
        <ContentOrderList items={content.pois} scopeKey={productId+':pois'} disabled={disabled} label={t("방문지")} name={poi=>poi.name||t("새 방문지")} onChange={items=>set('pois',items)}>
            {(poi,i)=><div className="cm-form-grid">
                {poi.library && <div className="poi-pin"><span>{T('pinned')} {poi.library.id} · {poi.library.revision}</span><button type="button" className="text-link" disabled={disabled} onClick={() => detach(i)}>{T('detach')}</button></div>}
                <label className="cm-field"><span>{t("방문지 이름")}</span><input required maxLength={200} value={poi.name} readOnly={!!poi.library} onChange={e => set('pois', content.pois.map((p,j)=>i===j?{...p,name:e.target.value}:p))}/></label>
                <label className="cm-field"><span>{t("주소")}</span><input maxLength={500} value={poi.address} readOnly={!!poi.library} onChange={e => set('pois', content.pois.map((p,j)=>i===j?{...p,address:e.target.value}:p))}/></label>
                <label className="cm-field"><span>{t("위도")}</span><input type="number" min={-90} max={90} step="any" value={poi.latitude??''} readOnly={!!poi.library} onChange={e => set('pois', content.pois.map((p,j)=>i===j?{...p,latitude:e.target.value===''?null:Number(e.target.value)}:p))}/></label>
                <label className="cm-field"><span>{t("경도")}</span><input type="number" min={-180} max={180} step="any" value={poi.longitude??''} readOnly={!!poi.library} onChange={e => set('pois', content.pois.map((p,j)=>i===j?{...p,longitude:e.target.value===''?null:Number(e.target.value)}:p))}/></label>
                <button type="button" className="text-link" disabled={disabled} onClick={() => detach(i,true)}>{t("방문지 삭제")}</button>
            </div>}
        </ContentOrderList>
        <button type="button" className="button secondary small" disabled={disabled||content.pois.length>=14} onClick={()=>set('pois',[...content.pois,{id:'poi-'+crypto.randomUUID(),name:t("새 방문지"),address:'',latitude:null,longitude:null}])}>{t("방문지 추가")}</button>
        <RichContentEditor disabled={disabled} value={content.richHtml??''} onChange={html=>set('richHtml',html)} media={media}/>
        <h3>{t("여행 일정")}</h3>
        <ContentOrderList items={content.itinerary} scopeKey={productId+':itinerary'} disabled={disabled} label={t("여행 일정")} name={stop=>stop.title||t("새 일정")} onChange={items=>set('itinerary',items)}>
            {(stop,i)=><div>
                <div className="cm-form-grid">
                    <label className="cm-field"><span>{t("일정 제목")}</span><input required maxLength={200} value={stop.title} onChange={e=>set('itinerary',content.itinerary.map((p,j)=>i===j?{...p,title:e.target.value}:p))}/></label>
                    <label className="cm-field"><span>{t("현지 시각 (선택)")}</span><input type="time" value={stop.time} onChange={e=>set('itinerary',content.itinerary.map((p,j)=>i===j?{...p,time:e.target.value}:p))}/></label>
                </div>
                <label className="cm-field"><span>{t("일정 안내")}</span><textarea maxLength={2000} rows={3} value={stop.description} onChange={e=>set('itinerary',content.itinerary.map((p,j)=>i===j?{...p,description:e.target.value}:p))}/></label>
                <button type="button" className="text-link" disabled={disabled} onClick={()=>set('itinerary',content.itinerary.filter((_,j)=>i!==j))}>{t("일정 삭제")}</button>
            </div>}
        </ContentOrderList>
        <button type="button" className="button secondary small" disabled={disabled||content.itinerary.length>=50} onClick={()=>set('itinerary',[...content.itinerary,{id:'stop-'+crypto.randomUUID(),title:t("새 일정"),description:'',time:''}])}>{t("일정 추가")}</button>
        <ProductSectionsEditor disabled={disabled} content={content} includes={includes} excludes={excludes} media={media} onChange={onChange}/>
    </div>;
}
