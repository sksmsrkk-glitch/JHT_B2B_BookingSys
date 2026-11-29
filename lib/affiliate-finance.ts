import {AppError,digest} from './booking-logic';
import {authorizedBatch,type AuthorizationGuard} from './authorization-transaction';
import {affiliateDb as db,affiliateFields} from './affiliate-security';
import {affiliateCanonical,affiliatePosition} from './affiliate-core';
import {affiliateFinanceSource,affiliateFinanceSnapshotSql} from './affiliate-finance-source';
import {financialCommit,financialEventInput} from './financial-source';
import {prepareAgentRecord,prepareAgentVoid} from './agent-finance-record';
import {pAmount,pId,pText,pDay} from './procurement-source';
import {paymentMoment} from './financial-file-types';
import {convertCost} from './procurement-types';
import type {AgentMoney} from './agent-finance-money';
import type {PortalUser} from './partners';
const inputKrw=(amount:number,currency:string,rate:number)=>{try{return convertCost(amount,currency,rate);}catch{throw new AppError('Check the commission amount and exchange-rate limits.');}};

/** Records reviewed obligations and externally confirmed cash. Does not execute a bank transfer. */
export async function editAffiliateFinance(user:PortalUser,input:any,authorization:AuthorizationGuard){
 const common=['op','phase','bookingId','token','reason','reviewed','requestKey','previewHash'],specific:Record<string,string[]>={REVIEW:['approvedMinor','overrideReason'],PAYMENT:['amountMinor','fxMicros','actualKrw','occurredOn','occurredTime','paymentTimezone','method','reference','receivingAccountId','attachmentIds','actualConfirmed'],RETURN:['amountMinor','fxMicros','actualKrw','occurredOn','occurredTime','paymentTimezone','method','reference','receivingAccountId','attachmentIds','actualConfirmed'],VOID:['paymentId']};
 if(!specific[input?.op]||!['PREVIEW','APPLY'].includes(input.phase))throw new AppError('Check the affiliate financial operation.');affiliateFields(input,[...common,...specific[input.op]]);
 const apply=input.phase==='APPLY',event=apply?await financialEventInput(input,user):null;
 if(event?.old){await authorizedBatch(db(),[db().prepare('SELECT 1')],authorization);return event.old;}
 if(apply&&input.reviewed!==true)throw new AppError('Confirm the current affiliate financial review.');
 const id=pId(input.bookingId),source=await affiliateFinanceSource(id);if(input.token!==source.token)throw new AppError('The booking, commission or ledger changed. Reload and review again.',409);
 if(source.legacyConflict)throw new AppError('Review the existing manual affiliate journal before using linked commission posting.',409);
 const time=Date.now(),entityId=crypto.randomUUID(),eventId='affiliate:'+(input.op==='REVIEW'?'review:':input.op==='VOID'?'void:':'payment:')+entityId,statements:D1PreparedStatement[]=[],guards:{sql:string;args:any[]}[]=[],officeDay=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(time);
 const counterparty=(source.profile.name+' ('+source.offer.code+')').slice(0,200),base={publicReason:'',internalMemo:apply?event!.reason:'Affiliate financial preview',counterparty,reference:'',method:'',occurredOn:officeDay,attachmentIds:[]},eventInput=event??{fingerprint:''};
 let after:any,result:any={bookingId:id},before:any={position:source.position,approvedKrw:source.previousApprovedKrw};
 if(input.op==='REVIEW'){
  if(source.current.status==='REQUESTED')throw new AppError('Confirm or reject the booking before reviewing affiliate commission.',409);
  const approvedMinor=pAmount(input.approvedMinor),overrideReason=pText(input.overrideReason??'',1000,'Commission adjustment reason'),approvedKrw=inputKrw(approvedMinor,source.offer.currency,source.offer.rates[source.offer.currency]);
  if(approvedMinor>0&&source.current.status!=='CONFIRMED')throw new AppError('Only confirmed bookings can approve a positive affiliate commission.',409);
  if((approvedMinor!==source.position.expectedMinor||approvedKrw>source.current.totalKrw)&&overrideReason.length<2)throw new AppError('Explain the difference from the calculated commission.');
  affiliatePosition(source.offer,source.current,{id:entityId,currency:source.offer.currency,position:source.current,approvedMinor,reason:apply?event!.reason:'Preview'},source.payments.map(p=>({id:p.id,type:p.type,currency:p.currency,amountMinor:p.amount_minor,voided:!!p.voided_at})));
  const expenseDeltaKrw=approvedKrw-source.previousApprovedKrw;let journalEntryId:string|null=null;
  if(expenseDeltaKrw){const amount=Math.abs(expenseDeltaKrw),plan=await prepareAgentRecord({...base,category:expenseDeltaKrw>0?'AFFILIATE_COMMISSION':'AFFILIATE_COMMISSION_RETURN',effect:expenseDeltaKrw>0?'OPERATING_COST':'OPERATING_INCOME'},user,source.target,source.entryState,eventInput,eventId,time,{sourceCurrency:'KRW',sourceMinor:amount,fxMicros:1000000,convertedKrw:amount,appliedKrw:amount,actualKrw:null,fxVarianceKrw:0},'',true);statements.push(...plan.statements);guards.push(plan.guard);journalEntryId=plan.entryId;}
  const document={position:source.current,approvedMinor,approvedKrw,expectedMinor:source.position.expectedMinor,overrideReason,expenseDeltaKrw,journalEntryId};
  statements.push(db().prepare('INSERT INTO affiliate_reviews(id,booking_id,revision,currency,approved_minor,booking_source,document,actor,reason,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(entityId,id,source.reviews.length+1,source.offer.currency,approvedMinor,JSON.stringify(source.current),JSON.stringify(document),user.userId,apply?event!.reason:'',time));
  after={currency:source.offer.currency,approvedMinor,approvedKrw,expectedMinor:source.position.expectedMinor,expenseDeltaKrw,overrideReason};result={...result,reviewId:entityId,entryId:journalEntryId};
 }else if(input.op==='VOID'){
  const paymentId=pId(input.paymentId),payment=source.payments.find(p=>p.id===paymentId);if(!payment||payment.voided_at)throw new AppError('Select an active affiliate cash record.',409);
  const next=source.payments.map(p=>({id:p.id,type:p.type,currency:p.currency,amountMinor:p.amount_minor,voided:!!p.voided_at||p.id===paymentId}));try{affiliatePosition(source.offer,source.current,source.review,next);}catch{throw new AppError('This correction would make affiliate cash negative. Correct the dependent returns first.',409);}
  const doc=JSON.parse(payment.document),entry=source.entries.find(e=>e.id===doc.journalEntryId)!;statements.push(...prepareAgentVoid(entry,source.target,source.entryState.summary,apply?event!.reason:'Preview',user,time,true),db().prepare('UPDATE affiliate_payments SET voided_at=?,voided_by=?,void_key=? WHERE id=? AND voided_at=0').bind(time,user.userId,apply?event!.key:'preview',paymentId));
  before={...before,payment:{id:paymentId,type:payment.type,currency:payment.currency,amountMinor:payment.amount_minor,actualKrw:doc.actualKrw}};after={paymentId,voided:true,actualKrw:doc.actualKrw};result={...result,paymentId,entryId:entry.id};
 }else{
  if(!source.position.reviewed||!source.review)throw new AppError('Review commission against the current booking before recording cash.',409);
  const paying=input.op==='PAYMENT',amountMinor=pAmount(input.amountMinor,true),limit=paying?source.position.dueMinor:source.position.returnDueMinor;if(amountMinor>limit||paying&&!source.position.canPay)throw new AppError('Affiliate cash exceeds the reviewed amount due or return due.',409);
  if(apply&&input.actualConfirmed!==true)throw new AppError('Confirm the externally verified affiliate payment or return.');
  const fxMicros=pAmount(input.fxMicros??(source.offer.currency==='KRW'?1000000:undefined),true),actualKrw=pAmount(input.actualKrw),convertedKrw=inputKrw(amountMinor,source.offer.currency,fxMicros);
  if(source.offer.currency==='KRW'&&(fxMicros!==1000000||actualKrw!==amountMinor))throw new AppError('KRW source and actual cash must match.');
  const occurredOn=pDay(input.occurredOn),moment=paymentMoment(input,occurredOn),method=pText(input.method,20,'Actual payment method',true),reference=pText(input.reference,120,'External transaction reference',true);if(reference.length<2)throw new AppError('Enter the external payment or return reference.');
  const accountId=input.receivingAccountId===undefined||input.receivingAccountId===null?null:pId(input.receivingAccountId),destination=accountId?source.profile.receivingAccounts.find(a=>a.id===accountId):null;if(accountId&&!destination)throw new AppError('The selected receiving account changed. Review again.',409);
  const money:AgentMoney={sourceCurrency:source.offer.currency,sourceMinor:amountMinor,fxMicros,convertedKrw,appliedKrw:actualKrw,actualKrw,fxVarianceKrw:actualKrw-convertedKrw},plan=await prepareAgentRecord({...base,category:paying?'AFFILIATE_COMMISSION':'AFFILIATE_COMMISSION_RETURN',effect:paying?'CASH_OUT':'CASH_IN',reference,method,occurredOn,occurredTime:input.occurredTime,paymentTimezone:input.paymentTimezone,attachmentIds:input.attachmentIds??[]},user,source.target,source.entryState,eventInput,eventId,time,money,'',true);
  const document={actualKrw,fxMicros,convertedKrw,fxVarianceKrw:money.fxVarianceKrw,reference,method,occurredOn,paymentTimezone:moment.paymentTimezone,occurredTime:input.occurredTime??'',destination:destination?structuredClone(destination):null,attachmentIds:plan.preview.attachmentIds,journalEntryId:plan.entryId};statements.push(...plan.statements,db().prepare('INSERT INTO affiliate_payments(id,affiliate_id,booking_id,review_id,type,currency,amount_minor,document,actor,request_key,fingerprint,occurred_at,created_at,voided_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,0)').bind(entityId,source.profile.id,id,source.review.id,paying?'PAYMENT':'RETURN',source.offer.currency,amountMinor,JSON.stringify(document),user.userId,apply?event!.key:'preview',apply?event!.fingerprint:'preview',moment.occurredAt,time));guards.push(plan.guard);
  after={type:paying?'PAYMENT':'RETURN',currency:source.offer.currency,amountMinor,actualKrw,fxMicros,convertedKrw,fxVarianceKrw:money.fxVarianceKrw,reference,method,occurredOn,occurredTime:input.occurredTime??'',paymentTimezone:moment.paymentTimezone,destination:document.destination,attachmentIds:document.attachmentIds};result={...result,paymentId:entityId,entryId:plan.entryId};
 }
 const previewHash=await digest(affiliateCanonical({op:input.op,bookingId:id,token:source.token,before,after}));if(!apply)return {preview:{op:input.op,bookingId:id,reference:source.row.reference,affiliate:{name:source.profile.name,code:source.offer.code},before,after,previewHash,token:source.token}};
 if(input.previewHash!==previewHash)throw new AppError('The affiliate financial preview changed. Review again.',409);
 const guard={sql:affiliateFinanceSnapshotSql()+'=?',args:[id,source.snapshot] as any[]};for(const g of guards){guard.sql+=' AND ('+g.sql+')';guard.args.push(...g.args);}
 statements.push(db().prepare('INSERT INTO affiliate_events(id,entity_id,actor,request_key,fingerprint,operation,reason,revision,before_json,after_json,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),source.profile.id,user.userId,event!.key,event!.fingerprint,input.op,event!.reason,source.configRevision,JSON.stringify(before),JSON.stringify(after),time));
 const committed=await financialCommit(statements,guard,{...event!,id:eventId,kind:'AGENT',targetId:id,op:'affiliate-'+input.op.toLowerCase(),before:{affiliateSnapshot:source.snapshot},after,result},user,authorization);if(committed.replayed)await authorizedBatch(db(),[db().prepare('SELECT 1')],authorization);return committed;
}
