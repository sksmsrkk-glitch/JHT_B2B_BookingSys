'use client';
import {useCallback,useEffect,useRef} from 'react';
import type {Locale} from '@/lib/i18n-data';
import {request} from '@/lib/client';
export function useCatalogBootstrap(locale:Locale,onData:(data:any)=>void,onError:(error:Error)=>void){
 const generation=useRef(0),wanted=useRef(locale),callbacks=useRef({onData,onError});wanted.current=locale;callbacks.current={onData,onError};
 const reload=useCallback(async()=>{const ticket=++generation.current,language=wanted.current;try{const data=await request('/api/bootstrap?'+new URLSearchParams({catalogView:'cards',catalogSchema:'2',locale:language}));if(ticket!==generation.current||language!==wanted.current)return null;const next={...data,catalogLocale:language};callbacks.current.onData(next);return next;}catch(error){if(ticket===generation.current&&language===wanted.current)callbacks.current.onError(error instanceof Error?error:Error('Could not load products.'));return null;}},[]);
 useEffect(()=>{void reload();return()=>{generation.current++}},[locale,reload]);
 return reload;
}
