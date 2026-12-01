'use client';
import {useEffect,useRef,useState,type Dispatch,type SetStateAction} from 'react';

export type SessionScope={key:string;owner:object;isCurrent:()=>boolean};

/** A new lease for every observed identity transition, including A → B → A. */
export function useSessionScope(key:string):SessionScope{
 const current=useRef({key,owner:{}}),mounted=useRef(true);
 if(current.current.key!==key)current.current={key,owner:{}};
 const owner=current.current.owner;
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[]);
 return {key,owner,isCurrent:()=>mounted.current&&current.current.owner===owner};
}

/** Mask prior private values during render and reject obsolete async setters. */
export function useSessionState<S>(scope:SessionScope,initial:S|(()=>S)):[S,Dispatch<SetStateAction<S>>]{
 const seed=useRef(initial),fresh=()=>typeof seed.current==='function'?(seed.current as ()=>S)():seed.current;
 const [stored,setStored]=useState(()=>({owner:scope.owner,value:fresh()}));
 const value=stored.owner===scope.owner?stored.value:fresh();
 const set:Dispatch<SetStateAction<S>>=next=>{
  if(!scope.isCurrent())return;
  setStored(previous=>{
   if(!scope.isCurrent())return previous;
   const before=previous.owner===scope.owner?previous.value:fresh();
   return {owner:scope.owner,value:typeof next==='function'?(next as (value:S)=>S)(before):next};
  });
 };
 return [value,set];
}
