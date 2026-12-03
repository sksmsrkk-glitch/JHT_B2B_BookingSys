'use client';
import {useEffect,useId,useRef,useState,type ReactNode} from 'react';
import {useI18n} from './i18n';
import {contentOrderText,moveContentItem} from '@/lib/content-order';
import '@/app/content-order.css';

type Item={id:string};
type Drag={id:string;scope:string;sequence:string};
export default function ContentOrderList<T extends Item>({items,scopeKey,disabled=false,label,name,children,onChange}:{
 items:readonly T[];scopeKey:string;disabled?:boolean;label:string;name:(item:T)=>string;
 children:(item:T,index:number)=>ReactNode;onChange:(items:T[])=>void;
}){
 const {locale}=useI18n(),helpId=useId(),drag=useRef<Drag|null>(null),handles=useRef(new Map<string,HTMLButtonElement>()),pending=useRef<{scope:string;sequence:string;id:string;message:string}|null>(null);
 const [announcement,setAnnouncement]=useState<{scope:string;message:string}|null>(null),[dragging,setDragging]=useState<string|null>(null),[target,setTarget]=useState<string|null>(null);
 const sequence=JSON.stringify(items.map(item=>item.id)),current=useRef({items,scopeKey,disabled,sequence,onChange,name,locale});
 current.current={items,scopeKey,disabled,sequence,onChange,name,locale};
 if(drag.current&&(disabled||drag.current.scope!==scopeKey||drag.current.sequence!==sequence))drag.current=null;
 if(pending.current&&pending.current.scope!==scopeKey)pending.current=null;
 const T=(key:Parameters<typeof contentOrderText>[1],values:Record<string,string|number>={})=>contentOrderText(locale,key,values);
 const finish=()=>{drag.current=null;setDragging(null);setTarget(null)};
 const validDrag=()=>{const d=drag.current,c=current.current;return d&&!c.disabled&&d.scope===scopeKey&&d.scope===c.scopeKey&&d.sequence===c.sequence?d:null};
 const move=(sourceId:string,targetId:string,eventScope:string)=>{
  const c=current.current;if(c.disabled||c.scopeKey!==eventScope)return false;
  const next=moveContentItem(c.items,sourceId,targetId);if(!next)return false;
  const at=next.findIndex(item=>item.id===sourceId),number=new Intl.NumberFormat(c.locale),message=contentOrderText(c.locale,'moved',{name:c.name(next[at]),position:number.format(at+1),total:number.format(next.length)});
  pending.current={scope:c.scopeKey,sequence:JSON.stringify(next.map(item=>item.id)),id:sourceId,message};
  c.onChange(next);return true;
 };
 const step=(id:string,direction:number,eventScope:string)=>{const c=current.current;if(c.disabled||c.scopeKey!==eventScope)return;const index=c.items.findIndex(item=>item.id===id),to=index+direction;if(index<0||to<0||to>=c.items.length)return;finish();move(id,c.items[to].id,eventScope)};
 useEffect(()=>{
  const p=pending.current;if(p&&p.scope===scopeKey&&p.sequence===sequence){pending.current=null;setAnnouncement({scope:p.scope,message:p.message});handles.current.get(p.id)?.focus();}
 },[scopeKey,sequence]);
 const visibleDrag=!!validDrag();
 return <div className="content-order" data-order-scope={scopeKey}>
  <p id={helpId} className="content-order-help">{T('help')}</p>
  <p role="status" aria-live="polite" className="content-order-status">{announcement?.scope===scopeKey?announcement.message:''}</p>
  <ol className="content-order-list" aria-label={label}>
   {items.map((item,index)=>{const title=name(item),number=new Intl.NumberFormat(locale),values={name:title,position:number.format(index+1),total:number.format(items.length)};return <li key={item.id} className="product-content-row" data-order-id={item.id} data-dragging={visibleDrag&&dragging===item.id||undefined} data-drop-target={visibleDrag&&target===item.id||undefined}
    onDragOver={e=>{if(validDrag()){e.preventDefault();e.dataTransfer.dropEffect='move';setTarget(item.id);}}}
    onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))setTarget(null)}}
    onDrop={e=>{const d=validDrag();if(!d)return;e.preventDefault();e.stopPropagation();finish();move(d.id,item.id,d.scope)}}>
    <div className="content-order-controls">
     <button type="button" className="button secondary content-order-handle" ref={node=>{if(node)handles.current.set(item.id,node);else handles.current.delete(item.id)}} disabled={disabled} draggable={!disabled} aria-label={T('drag',values)} aria-describedby={helpId} aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
      onDragStart={e=>{const c=current.current;if(c.disabled||c.scopeKey!==scopeKey||!c.items.some(p=>p.id===item.id)){e.preventDefault();return;}drag.current={id:item.id,scope:c.scopeKey,sequence:c.sequence};e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('application/x-jht-content-order',JSON.stringify({id:item.id}));setDragging(item.id);setTarget(null)}}
      onDragEnd={finish}
      onKeyDown={e=>{if(e.altKey&&(e.key==='ArrowUp'||e.key==='ArrowDown')){e.preventDefault();step(item.id,e.key==='ArrowUp'?-1:1,scopeKey)}}}>
      <span aria-hidden="true">↕</span><span>{T('position',values)}</span>
     </button>
     <button type="button" className="button secondary content-order-move" disabled={disabled||index===0} aria-label={T('up',values)} onClick={()=>step(item.id,-1,scopeKey)}><span aria-hidden="true">↑</span></button>
     <button type="button" className="button secondary content-order-move" disabled={disabled||index===items.length-1} aria-label={T('down',values)} onClick={()=>step(item.id,1,scopeKey)}><span aria-hidden="true">↓</span></button>
    </div>
    {children(item,index)}
   </li>})}
  </ol>
 </div>
}
