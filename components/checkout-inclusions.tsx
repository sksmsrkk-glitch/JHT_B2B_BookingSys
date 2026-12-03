'use client';
import {Check} from 'lucide-react';
import type {Product} from '@/lib/catalog';
import '@/app/checkout-inclusions.css';

export default function CheckoutInclusions({product}:{product:Pick<Product,'includes'|'content'>}){
 const rich=product.content?.richSections?.inclusions;
 // An explicitly empty rich section suppresses the legacy list, as it does
 // in public product details. Source and historical snapshots stay intact.
 if(rich!==undefined)return rich?<div className="checkout-inclusions product-rich-text" data-product-section="inclusions" dangerouslySetInnerHTML={{__html:rich}}/>:null;
 return product.includes.length?<ul className="checkout-inclusions">{product.includes.map((text,index)=><li key={index}><Check size={14}/>{text}</li>)}</ul>:null;
}
