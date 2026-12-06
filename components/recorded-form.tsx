'use client';
import {useI18n} from './i18n';
import {operationErrorText} from '@/lib/operations-locale';
import{useEffect,useRef,useState}from'react';
import{request}from'@/lib/client';
import{useAdminPermissions}from'./admin-permissions';
export default function RecordedForm({children,build,onSuccess,onLock,externalBusy=false,submitDisabled=false,label='검토 내용 기록'}:{children:any;build:()=>{path:string;body:any};onSuccess:(response?:any,submitted?:{subject:string;body:any})=>Promise<void>;onLock:(b:boolean)=>void;label?:string;externalBusy?:boolean;submitDisabled?:boolean}){
 const{t,locale}=useI18n(),{user}=useAdminPermissions(),[busy,setBusy]=useState(false),[unknown,setUnknown]=useState(false),[accepted,setAccepted]=useState(false),[error,setError]=useState(''),pending=useRef<any>(null),inflight=useRef(false);
 useEffect(()=>{onLock(busy||unknown||accepted||externalBusy)},[busy,unknown,accepted,externalBusy]);
 useEffect(()=>()=>onLock(false),[]);
 useEffect(()=>{const warning=(e:BeforeUnloadEvent)=>{if(pending.current&&!pending.current.accepted){e.preventDefault();e.returnValue=''}};window.addEventListener('beforeunload',warning);return()=>window.removeEventListener('beforeunload',warning)},[]);
 const submit=async(e:any)=>{e.preventDefault();if(inflight.current||externalBusy||submitDisabled)return;inflight.current=true;onLock(true);setBusy(true);setError('');try{if(!pending.current){const d=build();pending.current={...d,subject:user?.id,body:{...d.body,requestKey:crypto.randomUUID()},accepted:false};}if(!pending.current.accepted){pending.current.result=await request(pending.current.path,pending.current.body,undefined,pending.current.subject);pending.current.accepted=true;setAccepted(true);setUnknown(false);}await onSuccess(pending.current.result,pending.current);pending.current=null;setAccepted(false);setUnknown(false)}catch(e:any){if(pending.current?.accepted){setAccepted(true);setUnknown(false);setError(e.message)}else{if(!e.status||e.status>=500){if(pending.current)setUnknown(true)}else{pending.current=null;setUnknown(false)}setError(e.message)}}finally{inflight.current=false;setBusy(false);onLock(!!pending.current||externalBusy)}};
 return <form className="proc-form" data-financial-pending={busy||unknown||externalBusy?'true':undefined} onSubmit={submit}>{error&&<p className="alert error" role="alert">{accepted?t('기록은 저장되었습니다. 최신 내역 조회를 다시 시도해 주세요.')+' ':''}{operationErrorText(locale,error)}</p>}{unknown&&<p className="alert">{t("기록 결과가 불확실합니다. 입력을 바꾸지 않고 같은 요청으로 결과를 다시 확인합니다. 새 기록을 만들지 마세요.")}</p>}<fieldset disabled={busy||unknown||accepted}>{children}</fieldset><button className="button" disabled={busy||externalBusy||submitDisabled}>{busy?t('처리 중…'):accepted?t('저장된 내역 다시 조회'):unknown?t('기록 결과 다시 확인'):t(label)}</button></form>;
}
