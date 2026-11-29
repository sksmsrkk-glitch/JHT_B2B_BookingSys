type Result={hadReferral:boolean;captured:boolean};
let pending:Promise<Result>|null=null;
let latest:Result={hadReferral:false,captured:false};
/** Serializes initial link capture with quote/checkout; the opaque cookie is never read by JS. */
export async function captureReferralFromUrl():Promise<Result>{
 if(typeof window==='undefined')return {hadReferral:false,captured:false};
 for(;;){
  if(pending){await pending;continue;}
  const url=new URL(window.location.href),codes=url.searchParams.getAll('ref');if(!codes.length)return latest;
  const code=codes.length===1?codes[0]:'',original=url.href;
  pending=(async()=>{
   let captured=false;
   if(/^[A-Za-z0-9]{8}$/.test(code)){
    const response=await fetch('/api/affiliates/referral',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'visit',code}),signal:AbortSignal.timeout(15000)}),data:any=await response.json();
    if(!response.ok)throw new Error('Referral capture could not be verified. Try again.');captured=data.captured===true;
   }
   const current=new URL(window.location.href);if(current.href===original){current.searchParams.delete('ref');window.history.replaceState(null,'',current.pathname+current.search+current.hash);}
   latest={hadReferral:true,captured};return latest;
  })();
  try{await pending;}finally{pending=null;}
 }
}
