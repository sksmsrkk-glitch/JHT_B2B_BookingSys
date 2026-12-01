'use client';
import { useI18n } from './i18n';
import { useEffect, useRef, useState } from 'react';
import { sanitizeProductHtml,richImages } from '@/lib/rich-text';
import { useAdminPermissions } from './admin-permissions';
import type { Media } from '@/lib/catalog';
export default function RichContentEditor({ value, onChange, media = [], label, maxLength = 100000, disabled = false }: {
    value: string;
    onChange: (html: string) => void;
    media?: Media[];
    label?: string;
    maxLength?: number;
    disabled?: boolean;
}) {
    const { locale, t } = useI18n();
    const { can } = useAdminPermissions(), editable = !disabled && can('catalog.write');
    const editor = useRef<HTMLDivElement>(null), [image, setImage] = useState(''), [alt, setAlt] = useState(''), [error, setError] = useState('');
    useEffect(() => { if (editor.current && document.activeElement !== editor.current && editor.current.innerHTML !== value)
        editor.current.innerHTML = sanitizeProductHtml(value); }, [value]);
    const save = () => { if (editable && editor.current)
        {const next=sanitizeProductHtml(editor.current.innerHTML);if(next!==sanitizeProductHtml(value))onChange(next);} };
    const insert = (node: Node) => { if (!editable) return; const selection = window.getSelection(); let range = selection?.rangeCount ? selection.getRangeAt(0) : null; if (!range || !editor.current?.contains(range.commonAncestorContainer)) {
        range = document.createRange();
        range.selectNodeContents(editor.current!);
        range.collapse(false);
    } const last = node.nodeType === 11 ? node.lastChild : node; if (!last)
        return; range.deleteContents(); range.insertNode(node); range.setStartAfter(last); range.collapse(true); selection?.removeAllRanges(); selection?.addRange(range); save(); };
    const format = (tag: string) => { if (!editable) return; const selection = window.getSelection(), range = selection?.rangeCount ? selection.getRangeAt(0) : null; if (!range || !editor.current?.contains(range.commonAncestorContainer))
        return; const node = document.createElement(tag); node.appendChild(range.extractContents()); range.insertNode(node); range.selectNodeContents(node); selection?.removeAllRanges(); selection?.addRange(range); save(); };
    const addImage = () => { if (!editable) return; setError(''); if (!image)
        return; const element = document.createElement('img'); element.src = image; element.alt = alt; const clean = sanitizeProductHtml(element.outerHTML), template = document.createElement('template'); template.innerHTML = clean; if (template.content.firstChild) {
        insert(template.content);
        setAlt('');
    }
    else
        setError(t("이미지 주소를 확인해 주세요. HTTPS 또는 등록된 상품 이미지를 사용하세요.")); };
    return <div className="rich-content-editor"><h3>{label??t("일정·상품 본문")}</h3><div className="rich-toolbar" role="toolbar" aria-label={t("본문 편집")}><button type="button" className="button secondary small" disabled={!editable} onMouseDown={e => e.preventDefault()} onClick={() => format('strong')}>{t("굵게")}</button><button type="button" className="button secondary small" disabled={!editable} onMouseDown={e => e.preventDefault()} onClick={() => format('em')}>{t("기울임")}</button><button type="button" className="button secondary small" disabled={!editable} onMouseDown={e => e.preventDefault()} onClick={() => format('h3')}>{t("소제목")}</button><button type="button" className="button secondary small" disabled={!editable} onMouseDown={e => e.preventDefault()} onClick={() => { if (!editable) return; const p = document.createElement('p'); p.appendChild(document.createElement('br')); insert(p); }}>{t("문단 추가")}</button></div><div ref={editor} className="rich-editor-surface product-rich-text" contentEditable={editable} suppressContentEditableWarning role="textbox" aria-label={label?label+' · '+t("본문 편집"):t("상품 본문 편집")} aria-multiline="true" onInput={save} onBlur={() => { save(); if (editable && editor.current)
        editor.current.innerHTML = sanitizeProductHtml(editor.current.innerHTML); }} onPaste={e => { if (!editable) return; e.preventDefault(); const template = document.createElement('template'), html = e.clipboardData.getData('text/html'); if (html){const safe=sanitizeProductHtml(html),kept=richImages(safe);if(richImages(html).some(url=>!kept.includes(url))){setError(t("이미지 주소를 확인해 주세요. HTTPS 또는 등록된 상품 이미지를 사용하세요."));return;}setError('');template.innerHTML=safe;}
    else {
        const p = document.createElement('p');
        p.textContent = e.clipboardData.getData('text/plain');
        template.content.appendChild(p);
    } insert(template.content); }}/>
 <div className="cm-form-grid"><label className="cm-field"><span>{t("등록된 이미지")}</span><select disabled={!editable} value={media.some(m => m.url === image) ? image : ''} onChange={e => setImage(e.target.value)}><option value="">{t("이미지 선택")}</option>{media.filter(m => m.kind === 'image').map(m => <option key={m.id} value={m.url}>{m.name}</option>)}</select></label><label className="cm-field"><span>{t("본문 이미지 주소")}</span><input disabled={!editable} value={image} maxLength={2000} onChange={e => setImage(e.target.value)} placeholder="https://..."/></label><label className="cm-field"><span>{t("이미지 설명")}</span><input disabled={!editable} value={alt} maxLength={500} onChange={e => setAlt(e.target.value)}/></label><button type="button" className="button secondary small" disabled={!editable || !image} onClick={addImage}>{t("본문에 이미지 추가")}</button></div>{error && <p className="alert error" role="alert">{error}</p>}<p className="cm-hint">{t("서식과 이미지를 붙여 넣을 수 있습니다. 새 파일은 이미지·동영상 탭에 등록한 뒤 선택하세요. 공개 전 미리보기에서 전체 일정을 확인하세요.")}</p><details><summary>{t("HTML 원문 편집")}</summary><textarea disabled={!editable} aria-label={label?label+' · HTML':t("상품 본문 HTML")} rows={10} maxLength={maxLength} value={value} onChange={e => { if (editable) onChange(e.target.value); }}/></details></div>;
}
