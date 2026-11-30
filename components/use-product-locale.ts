'use client';
import {useEffect,useRef,useState} from 'react';
import {request} from '@/lib/client';
import type {Product} from '@/lib/catalog';
/** Refresh translated product prose without replacing the booking form instance. */
export function useProductLocale(product:Product|null,openedLocale:string,locale:string,subject=''){
 const key=(product?.id??'')+'|'+locale+'|'+subject,seed=(product?.id??'')+'|'+openedLocale+'|'+subject,[result,setResult]=useState<{key:string;product:Product|null;error:string}>({key:'',product:null,error:''}),[attempt,setAttempt]=useState(0),ticket=useRef(0);
 useEffect(()=>{const n=++ticket.current;let active=true;if(!product||key===seed)return()=>{active=false};setResult({key,product:null,error:''});request('/api/products/detail?'+new URLSearchParams({productId:product.id,locale})).then(d=>{if(!active||n!==ticket.current)return;if(!d.product||d.product.id!==product.id)throw Error('이 상품은 현재 선택할 수 없습니다. 기존 항목을 삭제하고 다른 상품을 골라 주세요.');setResult({key,product:d.product,error:''})}).catch(e=>{if(active&&n===ticket.current)setResult({key,product:null,error:e.message})});return()=>{active=false}},[key,seed,attempt]);
 const current=result.key===key?result:null,value=product&&key===seed?product:current?.product??null,error=current?.error??'';return {product:value,loading:!!product&&!value&&!error,error,retry:()=>setAttempt(v=>v+1)};
}
