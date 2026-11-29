import {AppError} from './booking-logic';
import {affiliateState} from './affiliate-admin';
import {activeAffiliate,affiliateOffer} from './affiliate-core';
import {affiliateAttributionStatements} from './affiliate-attribution';
import {affiliateCookieToken,claimAffiliate} from './affiliate-referral';
import {affiliateDb as db,affiliateBuyerGuard} from './affiliate-security';
import type {PortalUser} from './partners';

/** Derives attribution from authenticated identity/server binding, never checkout JSON. */
export async function prepareAffiliateAttribution(user:PortalUser,agencyId:string|null,lines:{bookingId:string;snapshot:any}[],commerceRevision:number,orderId:string|null,cookieHeader:string|null,now=Date.now()):Promise<D1PreparedStatement[]>{
 const buyer=affiliateBuyerGuard(user.userId);if(!await db().prepare('SELECT 1 WHERE '+buyer.sql).bind(...buyer.args).first())return [];
 const raw=affiliateCookieToken(cookieHeader);if(raw)await claimAffiliate(user,raw,undefined,now);
 const state=await affiliateState(),binding=await db().prepare('SELECT * FROM affiliate_bindings WHERE owner_id=?').bind(user.userId).first<any>(),linked=binding?await db().prepare('SELECT user_id FROM affiliate_accounts WHERE affiliate_id=?').bind(binding.affiliate_id).first<any>():null;
 const ownerEmail=String(user.email??'').trim().toLowerCase(),candidate=binding?{affiliateId:binding.affiliate_id,revision:binding.revision,expiresAt:binding.expires_at}:null,resolved=activeAffiliate(state.document,candidate,{userId:user.userId,email:ownerEmail},linked?.user_id??null,now);
 if(!resolved){const marker=crypto.randomUUID();return [db().prepare("INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN COALESCE((SELECT revision FROM affiliate_state WHERE id='global'),0)=? AND COALESCE((SELECT revision FROM affiliate_bindings WHERE owner_id=?),0)=? AND "+buyer.sql+' THEN 1 ELSE 0 END').bind(marker,state.revision,user.userId,binding?.revision??0,...buyer.args),db().prepare('DELETE FROM mutation_guards WHERE id=?').bind(marker)];}
 const currencies=[...new Set([resolved.profile.currency,...(resolved.group.rule.kind==='AMOUNT'?[resolved.group.rule.currency]:[])])],rates:Record<string,number>={KRW:1000000};let validUntil=binding.expires_at;
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
 const date=(v:any)=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
 for(const currency of currencies){if(currency==='KRW')continue;const row=await db().prepare('SELECT document FROM exchange_rates WHERE currency=?').bind(currency).first<any>();let rate:any;try{rate=row?JSON.parse(row.document):null;}catch{}
  if(!rate||rate.currency!==currency||typeof rate.rate!=='number'||!Number.isFinite(rate.rate)||rate.rate<=0||!date(rate.from)||!date(rate.to)||rate.from>today||rate.to<today)throw new AppError('A valid configured exchange rate is required for referral commission.',409);
  const micros=Math.round(rate.rate*1000000);if(!Number.isSafeInteger(micros)||micros<=0||micros>1000000000000)throw new AppError('Referral exchange rate is outside the supported range.',409);
  rates[currency]=micros;validUntil=Math.min(validUntil,Date.parse(rate.to+'T00:00:00+09:00')+86400000);
 }
 return affiliateAttributionStatements(db(),{revision:state.revision,commerceRevision,ownerId:user.userId,ownerEmail,agencyId,orderId,binding:candidate!,validUntil,lines:lines.map(l=>({bookingId:l.bookingId,offer:affiliateOffer(resolved.profile,resolved.group,rates,l.snapshot.total,l.snapshot.quantity)}))},now);
}
