/** Consume a one-time secret before network requests, language changes or sign-in navigation. */
export function consumeAffiliateInvitation():{token:string|null;invalid:boolean}{
 if(typeof window==='undefined')return {token:null,invalid:false};
 const url=new URL(window.location.href),params=new URLSearchParams(url.hash.slice(1)),values=params.getAll('invite');
 if(!values.length)return {token:null,invalid:false};
 params.delete('invite');url.hash=params.toString();window.history.replaceState(null,'',url.pathname+url.search+url.hash);
 return values.length===1&&/^[0-9a-f]{64}$/.test(values[0])?{token:values[0],invalid:false}:{token:null,invalid:true};
}
