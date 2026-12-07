import type {Product} from './catalog';

// Keep only SHA-256 pairs between requests, never products, translations or HTML.
// The key covers the complete current product, including fields omitted by cards.
// Non-JSON values keep the original uncached path (undefined is not omission).
function snapshot(product:Product):string|null{
 let nodes=0,characters=0;const ancestors=new Set<object>();
 const plain=(value:unknown,depth:number):boolean=>{
  if(++nodes>20000||depth>40)return false;
  if(value===null||typeof value==='boolean')return true;
  if(typeof value==='string'){characters+=value.length;return characters<=131072;}
  if(typeof value==='number')return Number.isFinite(value)&&!Object.is(value,-0);
  if(typeof value!=='object'||ancestors.has(value))return false;
  const array=Array.isArray(value),prototype=Object.getPrototypeOf(value);
  if(prototype!==(array?Array.prototype:Object.prototype)||Object.getOwnPropertySymbols(value).length)return false;
  const descriptors=Object.getOwnPropertyDescriptors(value),keys=Object.keys(descriptors);
  if(array&&keys.length!==(value as unknown[]).length+1)return false;
  ancestors.add(value);
  for(const key of keys){if(array&&key==='length')continue;const d=descriptors[key];characters+=key.length;
   if(!d.enumerable||!('value'in d)||characters>131072||array&&!/^(0|[1-9][0-9]*)$/.test(key)||!plain(d.value,depth+1)){ancestors.delete(value);return false;}
  }
  ancestors.delete(value);return true;
 };
 if(!plain(product,0))return null;
 const json=JSON.stringify(product);if(json.length>262144)return null;
 return json;
}

export function productSourceHashMemo(limits={entries:2048,pending:32}){
 if(!Number.isInteger(limits.entries)||limits.entries<1||limits.entries>2048||!Number.isInteger(limits.pending)||limits.pending<1||limits.pending>32)throw Error('Invalid source memo limits');
 const hashes=new Map<string,string>(),pending=new Map<string,Promise<string>>();
 return async(product:Product,compute:(source:Product)=>Promise<string>):Promise<string>=>{
  let source:ReturnType<typeof snapshot>;try{source=snapshot(product);}catch{source=null;}
  if(!source)return compute(product);
  const key=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(source))),b=>b.toString(16).padStart(2,'0')).join('');
  const hit=hashes.get(key);if(hit!==undefined){hashes.delete(key);hashes.set(key,hit);return hit;}
  const active=pending.get(key);if(active)return active;
  // Parse the captured immutable JSON only on a miss, after asynchronous keying.
  // Caller edits while awaiting the key cannot change this computation's source.
  const job=compute(JSON.parse(source)).then(hash=>{
   if(/^[a-f0-9]{64}$/.test(hash)){hashes.delete(key);hashes.set(key,hash);while(hashes.size>limits.entries)hashes.delete(hashes.keys().next().value!);}
   return hash;
  });
  if(pending.size>=limits.pending)return job;
  pending.set(key,job);
  try{return await job;}finally{if(pending.get(key)===job)pending.delete(key);}
 };
}
