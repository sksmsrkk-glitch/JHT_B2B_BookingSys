'use client';
import {useEffect,useRef,useState} from 'react';
import {request} from '@/lib/client';
import {useAdminPermissions} from './admin-permissions';

export function adminReadIdentity(user:any){
 return JSON.stringify([String(user?.id??''),[...(user?.permissions??[])].sort(),...(user?.adminLease?[user.adminLease]:[]),...(user?.supportGrant?[user.supportGrant]:[])]);
}

/** Keep editable reads attached to the account and exact selection that requested them. */
export function useAdminRead<T>(path:string|null,context='',onAccepted?:(data:T)=>void){
 const {user}=useAdminPermissions(),actor=String(user?.id??''),base=JSON.stringify([adminReadIdentity(user),context,path]);
 const lease=useRef({base,epoch:0});if(lease.current.base!==base)lease.current={base,epoch:lease.current.epoch+1};
 const scope=JSON.stringify([base,lease.current.epoch]);
 const [accepted,setAccepted]=useState<{scope:string;value:T}|null>(null);
 const [failure,setFailure]=useState<{scope:string;message:string}|null>(null);
 const [pending,setPending]=useState<{scope:string;ticket:number}|null>(null);
 const current=useRef(scope),ticket=useRef(0),mounted=useRef(true);current.current=scope;
 const isCurrent=(owner:string,n?:number)=>mounted.current&&current.current===owner&&(n===undefined||n===ticket.current);
 const invalidate=()=>{ticket.current++};
 const load=async():Promise<T|null>=>{
  const owner=scope;
  if(!actor||!path||!isCurrent(owner))return null;
  const n=++ticket.current;setPending({scope:owner,ticket:n});setFailure(null);
  try{
   const value=await request<T>(path,undefined,undefined,actor);
   if(!isCurrent(owner,n))return null;
   onAccepted?.(value);setAccepted({scope:owner,value});return value;
  }catch(e:any){if(isCurrent(owner,n)){setAccepted(null);setFailure({scope:owner,message:e.message});}return null;}
  finally{if(isCurrent(owner,n))setPending(null);}
 };
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;invalidate()}},[]);
 useEffect(()=>{void load();return invalidate},[scope]);
 return {scope,data:accepted?.scope===scope?accepted.value:null,error:failure?.scope===scope?failure.message:'',loading:!!actor&&!!path&&(pending?.scope===scope&&pending.ticket===ticket.current||accepted?.scope!==scope&&failure?.scope!==scope),load,isCurrent,invalidate};
}

export function useAdminFeedback(scope:string){
 const [value,setValue]=useState({scope,error:'',notice:''}),current=useRef(scope);current.current=scope;
 const set=(field:'error'|'notice',text:string)=>{if(current.current!==scope)return;setValue(previous=>({...((previous.scope===scope)?previous:{scope,error:'',notice:''}),[field]:text}))};
 return {error:value.scope===scope?value.error:'',notice:value.scope===scope?value.notice:'',setError:(text:string)=>set('error',text),setNotice:(text:string)=>set('notice',text)};
}
