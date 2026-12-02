'use client';
import {useEffect,useRef,useState} from 'react';
import {request} from '@/lib/client';
import {productSourceLocales,sourceLocaleOf,type ProductSourceLocale} from '@/lib/product-language';
import {productLanguageName} from '@/lib/product-language-messages';
import {translationEditorText,translationFieldLabel,translationErrorMessage,type TranslationMessage} from '@/lib/translation-editor-messages';
import {validateTranslationValues,sameTranslationValues,translationValueLimit} from '@/lib/translation-values';
import {emptyFareTranslationSource} from '@/lib/fare-translation';
import {fareText} from '@/lib/fare-presentation';
import {translationViewMatches,translationResultMatches,translationIntentFenced,type TranslationView,type TranslationIntent} from '@/lib/translation-review';
import {useAdminPermissions} from './admin-permissions';
import {useI18n} from './i18n';
import '@/app/product-language.css';
type Draft={sourceHash:string;revision:number;fields:Record<string,string>;reviewed:boolean};
type Accepted={scope:string;data:TranslationView};
export default function TranslationEditor({productId,sourceLocale,onPendingChange}:{productId:string;sourceLocale?:ProductSourceLocale;onPendingChange?:(pending:boolean)=>void}){
 const {user,can}=useAdminPermissions(),{locale}=useI18n(),actor=String(user?.id??''),original=sourceLocaleOf({sourceLocale}),scope=actor+'|'+[...(user?.permissions??[])].sort().join(',')+'|'+productId+'|'+original,T=(key:TranslationMessage)=>translationEditorText(locale,key);
 const [target,setTarget]=useState(''),[accepted,setAccepted]=useState<Accepted|null>(null),[fields,setFields]=useState<Record<string,string>>({}),[reviewed,setReviewed]=useState(false),[loading,setLoading]=useState(false),[pending,setPending]=useState<TranslationIntent|null>(null),[candidate,setCandidate]=useState<Accepted|null>(null),[error,setError]=useState<TranslationMessage|null>(null),[notice,setNotice]=useState<TranslationMessage|null>(null);
 const current=useRef({scope,actor,productId,target}),ticket=useRef(0),drafts=useRef(new Map<string,Draft>()),flight=useRef(false),pendingRef=useRef<TranslationIntent|null>(null);current.current={scope,actor,productId,target};
 const active=(owner:string,n?:number)=>current.current.scope===owner&&(n===undefined||ticket.current===n),data=accepted?.scope===scope&&(!target||accepted.data.locale===target)?accepted.data:null,latest=candidate?.scope===scope?candidate.data:null,intent=pending?.scope===scope?pending:null;
 const hold=(value:TranslationIntent|null)=>{pendingRef.current=value;setPending(value);onPendingChange?.(!!value)};
 const adopt=(d:TranslationView,owner=scope)=>{drafts.current.delete(d.locale);setAccepted({scope:owner,data:d});setFields({...d.fields});setReviewed(false);setCandidate(null);setError(null)};
 const get=async(who:string,id:string,language:string)=>{const d=await request('/api/admin/translations?'+new URLSearchParams({productId:id,...(language?{locale:language}:{})}),undefined,undefined,who);if(!translationViewMatches(d,who,id,language))throw Error('TRANSLATION_RESPONSE');return d as TranslationView};
 const load=async()=>{
  if(!actor||!productId||!can('catalog.read')||flight.current||pendingRef.current)return;
  const owner=scope,who=actor,id=productId,language=target,n=++ticket.current;setLoading(true);setError(null);setNotice(null);
  try{const d=await get(who,id,language);if(!active(owner,n))return;const cached=drafts.current.get(d.locale);
   setAccepted({scope:owner,data:d});
   if(cached){setFields({...cached.fields});setReviewed(cached.reviewed);if(cached.sourceHash!==d.sourceHash||cached.revision!==d.revision){setCandidate({scope:owner,data:d});setError('changed')}else setCandidate(null)}else{setFields({...d.fields});setReviewed(false);setCandidate(null)}
  }catch(e:any){if(active(owner,n))setError(translationErrorMessage(e))}finally{if(active(owner,n))setLoading(false)}
 };
 useEffect(()=>{ticket.current++;drafts.current.clear();pendingRef.current=null;flight.current=false;setAccepted(null);setCandidate(null);setFields({});setReviewed(false);setPending(null);setError(null);setNotice(null);onPendingChange?.(false);return()=>{ticket.current++}},[scope]);
 useEffect(()=>{void load();return()=>{ticket.current++}},[scope,target]);
 const keep=(next:Record<string,string>,checked=false)=>{if(!data)return;drafts.current.set(data.locale,{sourceHash:data.sourceHash,revision:data.revision,fields:{...next},reviewed:checked});setFields(next);setReviewed(checked)};
 const inspect=async(frozen:TranslationIntent,rejection?:any,postData?:TranslationView)=>{
  const owner=frozen.scope;try{const d=postData??await get(frozen.actor,frozen.productId,frozen.locale);if(!active(owner)||!translationViewMatches(d,frozen.actor,frozen.productId,frozen.locale))return;
   if(translationResultMatches(d,frozen,!!postData)){hold(null);adopt(d,owner);setNotice(postData?(frozen.op==='generate'?'generated':frozen.op==='publish'?'published':'saved'):'matched');return}
   // A version or global source change fences any earlier write through the final SQL CAS.
   if(translationIntentFenced(d,frozen)){hold(null);setCandidate({scope:owner,data:d});setError('changed');return}
   if(rejection&&[400,403,409,429,503].includes(rejection.status)&&d.revision===frozen.revision&&d.sourceHash===frozen.sourceHash){hold(null);setError(translationErrorMessage(rejection));return}
   setError('pending');
  }catch{if(active(owner))setError('pending')}
 };
 const save=async(op:TranslationIntent['op'])=>{
  if(flight.current||pendingRef.current||!data||latest||data.blocked||data.sourceLocale!==original||!can('catalog.write')||op==='publish'&&(!reviewed||!can('catalog.publish'))||op==='generate'&&!data.aiConfigured)return;
  let expected:Record<string,string>|null=null;try{if(op!=='generate')expected=validateTranslationValues(fields,data.source)}catch{setError('invalid');return}
  const frozen:TranslationIntent={actor,scope,productId,locale:data.locale,op,revision:data.revision,sourceHash:data.sourceHash,commerceRevision:data.commerceRevision,fields:{...fields},expected,reviewed};
  flight.current=true;ticket.current++;hold(frozen);setLoading(true);setError(null);setNotice(null);
  try{const d=await request('/api/admin/translations',{productId,locale:frozen.locale,op,revision:frozen.revision,sourceHash:frozen.sourceHash,fields:frozen.fields,reviewed:frozen.reviewed},undefined,actor);if(!active(frozen.scope))return;if(translationViewMatches(d,actor,productId,frozen.locale))await inspect(frozen,undefined,d as TranslationView);else await inspect(frozen)}catch(e:any){if(active(frozen.scope))await inspect(frozen,e)}finally{if(active(frozen.scope)){flight.current=false;setLoading(false)}}
 };
 const check=async()=>{const frozen=pendingRef.current;if(!frozen||flight.current||!active(frozen.scope))return;flight.current=true;setLoading(true);try{await inspect(frozen)}finally{if(active(frozen.scope)){flight.current=false;setLoading(false)}}};
 if(!productId)return <p>{T('firstSave')}</p>;
 if(!actor||!can('catalog.read'))return null;
 const locked=loading||!!intent,unavailable=!data||data.blocked||data.sourceLocale!==original||!!latest,dirty=!!data&&!sameTranslationValues(fields,data.fields),label=(key:string)=>translationFieldLabel(locale,key,data?.source??{});
 return <section className="translation-editor" data-workflow-pending={intent?'true':undefined}><h3>{T('title')}</h3><p>{T('intro')}</p><div className="translation-toolbar"><label>{T('target')}<select value={data?.blocked?'':data?.locale??target} disabled={!!intent} onChange={e=>{if(flight.current||pendingRef.current)return;setTarget(e.target.value);setError(null);setNotice(null);setCandidate(null)}}><option value="" disabled>{T('choose')}</option>{productSourceLocales.filter(id=>id!==(data?.sourceLocale??original)).map(id=><option key={id} value={id}>{productLanguageName(id,locale)}</option>)}</select></label><button className="button secondary" type="button" disabled={locked} onClick={()=>void load()}>{T('refresh')}</button><button className="button" type="button" disabled={locked||unavailable||!data?.aiConfigured||!can('catalog.write')} onClick={()=>void save('generate')}>{T('generate')}</button></div>
 {loading&&<p role="status">{T('loading')}</p>}{data&&!data.aiConfigured&&<p className="alert">{T('unconfigured')}</p>}{data?.stale&&<p className="alert error">{T('stale')}</p>}{data&&data.sourceLocale!==original&&<p className="alert error">{T('mismatch')}</p>}{data?.blocked&&<p className="alert">{T('choose')}</p>}{error&&<p className="alert error" role="alert">{T(error)}</p>}{notice&&<p role="status">{T(notice)}</p>}{intent&&<button type="button" className="button secondary" disabled={loading} onClick={()=>void check()}>{T('check')}</button>}
 {latest&&<div className="translation-recovery"><p>{T('latestHint')}</p><button type="button" className="button secondary" disabled={locked} onClick={()=>{if(latest&&!pendingRef.current)adopt(latest)}}>{T('latest')}</button></div>}
 {data&&!data.blocked&&<><p>{T('original')}: {productLanguageName(data.sourceLocale,locale)} · {T('state')}: {T((['MISSING','SOURCE','DRAFT','AI_DRAFT','REVIEWED'].includes(data.status)?data.status:'MISSING') as TranslationMessage)} · {T('revision')} {data.revision}</p>{dirty&&<p role="status">{T('unsaved')}</p>}<div className="translation-fields">{Object.entries(data.source).map(([key,value])=><article key={key}><label><strong>{label(key)}</strong><span className="translation-source">{value||'—'}</span><textarea aria-label={T('translation')+' · '+label(key)} rows={Math.min(7,Math.max(2,Math.ceil(value.length/100)))} value={fields[key]??''} maxLength={translationValueLimit(key,value)} readOnly={emptyFareTranslationSource(key,value)} disabled={locked||unavailable||!can('catalog.write')} onChange={e=>{if(!emptyFareTranslationSource(key,value))keep({...fields,[key]:e.target.value})}}/>{emptyFareTranslationSource(key,value)&&<small>{fareText(locale,key.endsWith('.name')?'nameHint':'emptySource')}</small>}</label></article>)}</div><label className="cm-check"><input type="checkbox" disabled={locked||unavailable||!can('catalog.write')} checked={reviewed} onChange={e=>keep(fields,e.target.checked)}/>{T('review')}</label><div className="reservation-action-buttons"><button className="button secondary" type="button" disabled={locked||unavailable||!can('catalog.write')} onClick={()=>void save('save')}>{T('save')}</button><button className="button" type="button" disabled={locked||unavailable||!reviewed||!can('catalog.write')||!can('catalog.publish')} onClick={()=>void save('publish')}>{T('publish')}</button></div></>}
 </section>;
}
