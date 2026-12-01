'use client';
import { useI18n } from './i18n';
import { useEffect, useRef, useState } from 'react';
import { sanitizeProductHtml } from '@/lib/rich-text';
import { useAdminPermissions } from './admin-permissions';
import type { Media } from '@/lib/catalog';
export default function RichContentEditor({ value, onChange, media = [] }: {
    value: string;
    onChange: (html: string) => void;
    media?: Media[];
}) {
    const { locale, t } = useI18n();
    const { can } = useAdminPermissions(), editable = can('catalog.write');
    const editor = useRef<HTMLDivElement>(null), [image, setImage] = useState(''), [alt, setAlt] = useState(''), [error, setError] = useState('');
    useEffect(() => { if (editor.current && document.activeElement !== editor.current && editor.current.innerHTML !== value)
        editor.current.innerHTML = sanitizeProductHtml(value); }, [value]);
    const save = () => { if (editor.current)
        onChange(sanitizeProductHtml(editor.current.innerHTML)); };
    const insert = (node: Node) => { const selection = window.getSelection(); let range = selection?.rangeCount ? selection.getRangeAt(0) : null; if (!range || !editor.current?.contains(range.commonAncestorContainer)) {
        range = document.createRange();
        range.selectNodeContents(editor.current!);
        range.collapse(false);
    } const last = node.nodeType === 11 ? node.lastChild : node; if (!last)
        return; range.deleteContents(); range.insertNode(node); range.setStartAfter(last); range.collapse(true); selection?.removeAllRanges(); selection?.addRange(range); save(); };
    const format = (tag: string) => { const selection = window.getSelection(), range = selection?.rangeCount ? selection.getRangeAt(0) : null; if (!range || !editor.current?.contains(range.commonAncestorContainer))
        return; const node = document.createElement(tag); node.appendChild(range.extractContents()); range.insertNode(node); range.selectNodeContents(node); selection?.removeAllRanges(); selection?.addRange(range); save(); };
    const addImage = () => { setError(''); if (!image)
        return; const element = document.createElement('img'); element.src = image; element.alt = alt; const clean = sanitizeProductHtml(element.outerHTML), template = document.createElement('template'); template.innerHTML = clean; if (template.content.firstChild) {
        insert(template.content);
        setAlt('');
    }
    else
        setError(t("이미지 주소를 확인해 주세요. HTTPS 또는 등록된 상품 이미지를 사용하세요.")); };
    return <div className="rich-content-editor"><h3>{t("일정·상품 본문")}</h3><div className="rich-toolbar" role="toolbar" aria-label={t("본문 편집")}><button type="button" className="button secondary small" onMouseDown={e => e.preventDefault()} onClick={() => format('strong')}>{t("굵게")}</button><button type="button" className="button secondary small" onMouseDown={e => e.preventDefault()} onClick={() => format('em')}>{t("기울임")}</button><button type="button" className="button secondary small" onMouseDown={e => e.preventDefault()} onClick={() => format('h3')}>{t("소제목")}</button><button type="button" className="button secondary small" onMouseDown={e => e.preventDefault()} onClick={() => { const p = document.createElement('p'); p.appendChild(document.createElement('br')); insert(p); }}>{t("문단 추가")}</button></div><div ref={editor} className="rich-editor-surface product-rich-text" contentEditable={editable} suppressContentEditableWarning role="textbox" aria-label={t("상품 본문 편집")} aria-multiline="true" onInput={save} onBlur={() => { save(); if (editor.current)
        editor.current.innerHTML = sanitizeProductHtml(editor.current.innerHTML); }} onPaste={e => { e.preventDefault(); const template = document.createElement('template'), html = e.clipboardData.getData('text/html'); if (html)
        template.innerHTML = sanitizeProductHtml(html);
    else {
        const p = document.createElement('p');
        p.textContent = e.clipboardData.getData('text/plain');
        template.content.appendChild(p);
    } insert(template.content); }}/>
 <div className="cm-form-grid"><label className="cm-field"><span>{t("등록된 이미지")}</span><select value={media.some(m => m.url === image) ? image : ''} onChange={e => setImage(e.target.value)}><option value="">{t("이미지 선택")}</option>{media.filter(m => m.kind === 'image').map(m => <option key={m.id} value={m.url}>{m.name}</option>)}</select></label><label className="cm-field"><span>{t("본문 이미지 주소")}</span><input value={image} maxLength={2000} onChange={e => setImage(e.target.value)} placeholder="https://..."/></label><label className="cm-field"><span>{t("이미지 설명")}</span><input value={alt} maxLength={500} onChange={e => setAlt(e.target.value)}/></label><button type="button" className="button secondary small" disabled={!image} onClick={addImage}>{t("본문에 이미지 추가")}</button></div>{error && <p className="alert error" role="alert">{error}</p>}<p className="cm-hint">{t("서식과 이미지를 붙여 넣을 수 있습니다. 새 파일은 이미지·동영상 탭에 등록한 뒤 선택하세요. 공개 전 미리보기에서 전체 일정을 확인하세요.")}</p><details><summary>{t("HTML 원문 편집")}</summary><textarea aria-label={t("상품 본문 HTML")} rows={10} maxLength={100000} value={value} onChange={e => onChange(e.target.value)}/></details></div>;
}
