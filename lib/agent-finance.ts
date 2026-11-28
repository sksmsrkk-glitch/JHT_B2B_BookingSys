import {AppError} from './booking-logic';
import {purchaseDb as db,pId,pText,pAmount,pDay,safeFinancialTotals} from './procurement-source';
import {financialTarget,financialSnapshotSql,financialEventInput,financialCommit,financialFileBinding} from './financial-source';
import {paymentMoment} from './financial-file-types';
import {agentCategories,agentEffects,chargeEffect,operatingEffect,otherCashEffect} from './agent-finance-types';
import {agentChargeColumns,agentChargeSummary,agentOperatingSql,agentOtherCashSql} from './agent-finance-sql';
import type{PortalUser}from'./partners';
import type{AuthorizationGuard}from'./authorization-transaction';
export async function agentFinancialSummary(id:string){const b=await db().prepare(`SELECT b.*,${agentChargeColumns()},${agentOperatingSql('b.id')} AS operating_net,${agentOtherCashSql('b.id')} AS other_cash_net FROM bookings b WHERE b.id=?`).bind(id).first<any>();if(!b)throw new AppError('예약을 찾을 수 없습니다.',404);return {...agentChargeSummary(b),operatingNet:b.operating_net,otherCashNet:b.other_cash_net};}
export async function agentJournal(id:string){const target=await financialTarget('AGENT',pId(id)),entries=(await db().prepare('SELECT * FROM agent_financial_entries WHERE booking_id=? ORDER BY created_at DESC,id LIMIT 501').bind(id).all<any>()).results;if(entries.length>500)throw new AppError('재무 기록 조회 한도를 초과했습니다.',413);return {bookingId:id,reference:target.b.reference,bookingVersion:target.b.status_version,token:target.token,balance:target.balance,summary:await agentFinancialSummary(id),entries:entries.map(e=>({...e,attachmentIds:JSON.parse(e.attachment_ids),attachment_ids:undefined})),categories:agentCategories,effects:agentEffects,currency:'KRW'};}
export async function publicChargeEntries(id:string){return (await db().prepare("SELECT id,effect,amount,public_reason,created_at,voided_at FROM agent_financial_entries WHERE booking_id=? AND effect IN ('CHARGE_DEBIT','CHARGE_CREDIT') ORDER BY created_at,id LIMIT 501").bind(id).all<any>()).results.map(e=>({id:e.id,effect:e.effect,amount:e.amount,reason:e.public_reason,createdAt:e.created_at,voidedAt:e.voided_at}));}
export async function editAgentJournal(input:any,user:PortalUser,authorization:AuthorizationGuard){
 const event=await financialEventInput(input,user);if(event.old)return event.old;const id=pId(input.bookingId),target=await financialTarget('AGENT',id),b=target.b;
 if(input.reviewed!==true||input.token!==target.token)throw new AppError('현재 예약·원장·잔액을 새로 검토해 주세요.',409);
 const rows=(await db().prepare('SELECT * FROM agent_financial_entries WHERE booking_id=? ORDER BY id LIMIT 501').bind(id).all<any>()).results,summary=await agentFinancialSummary(id),eventId=crypto.randomUUID(),time=Date.now(),statements:D1PreparedStatement[]=[];
 let guard={sql:financialSnapshotSql('AGENT')+'=?',args:[id,target.snapshot] as any[]},result:any={bookingId:id};const op=input.op;
 if(op==='review'){
  if(summary.excessCredit||!['CONFIRMED','CANCELLED'].includes(b.status))throw new AppError('음수 청구 또는 청구 전 상태를 먼저 정정해 주세요.',409);
  statements.push(db().prepare('INSERT INTO agent_financial_reviews(booking_id,booking_version,event_id,actor,reason,reviewed_at) VALUES(?,?,?,?,?,?) ON CONFLICT(booking_id) DO UPDATE SET booking_version=excluded.booking_version,event_id=excluded.event_id,actor=excluded.actor,reason=excluded.reason,reviewed_at=excluded.reviewed_at').bind(id,b.status_version,eventId,user.userId,event.reason,time));
 }else if(op==='void'){
  const entryId=pId(input.entryId),e=rows.find(x=>x.id===entryId);if(!e)throw new AppError('재무 기록을 찾을 수 없습니다.',404);if(e.voided_at)throw new AppError('이미 정정된 기록입니다. 새로 조회해 주세요.',409);
  const newRaw=summary.baseCharge+summary.chargeAdjustment-chargeEffect(e.effect)*e.amount,newNet=target.balance.net-(e.effect==='RECEIPT'?e.amount:e.effect==='REFUND'?-e.amount:0);
  if((newRaw<0&&newRaw<=summary.baseCharge+summary.chargeAdjustment)||newNet<0)throw new AppError('정정 후 청구액 또는 실제 순수납이 음수가 됩니다.',409);
  statements.push(db().prepare('UPDATE agent_financial_entries SET voided_at=?,voided_by=?,void_reason=? WHERE id=? AND voided_at=0').bind(time,user.userId,event.reason,e.id));
  if(e.settlement_id)statements.push(db().prepare('UPDATE settlement_entries SET voided_at=?,voided_by=?,void_reason=? WHERE id=? AND journal_id=? AND voided_at=0').bind(time,user.email,event.reason,e.settlement_id,e.id));result.entryId=e.id;
 }else if(op==='record'){
  if(rows.length>=500)throw new AppError('예약당 재무 기록은 최대 500개입니다.',413);
  if(!['CONFIRMED','CANCELLED'].includes(b.status))throw new AppError('확정 또는 취소된 예약에 기록해 주세요.',409);
  const category=pText(input.category,60,'재무 분류',true),definition=agentCategories.find(x=>x.id===category),effect=pText(input.effect,30,'회계 영향',true),amount=pAmount(input.amount,true),currency=pText(input.currency,3,'통화',true),publicReason=pText(input.publicReason,500,'고객 공개 청구 사유'),internalMemo=pText(input.internalMemo,1000,'내부 메모'),counterparty=pText(input.counterparty,200,'금융 상대방'),reference=pText(input.reference,120,'외부 참조'),occurredOn=pDay(input.occurredOn),moment=paymentMoment(input,occurredOn),method=pText(input.method,20,'처리 방법');
  if(!definition||!(definition.effects as readonly string[]).includes(effect)||currency!=='KRW'||amount>10000000000)throw new AppError('분류·회계 영향·원화 금액을 확인해 주세요.');
  const sign=chargeEffect(effect),cash=effect==='RECEIPT'||effect==='REFUND';
  if(sign&&publicReason.length<2)throw new AppError('고객에게 공개할 청구 조정 사유가 필요합니다.');
  if((cash||otherCashEffect(effect))&&!['BANK','CARD','CASH','OTHER'].includes(method))throw new AppError('외부에서 확인한 실제 지급 방법을 선택해 주세요.');
  if(['AFFILIATE_COMMISSION','AFFILIATE_COMMISSION_RETURN'].includes(category)&&!counterparty)throw new AppError('제휴 수수료의 상대방을 입력해 주세요.');
  if((sign||effect==='RECEIPT')&&summary.financialReview)throw new AppError('예약 변경에 따른 기존 청구 조정을 먼저 정정·재검토해 주세요.',409);
  if(sign&&summary.baseCharge+summary.chargeAdjustment+sign*amount<0)throw new AppError('청구 감액은 현재 청구액을 초과할 수 없습니다.',409);
  if(effect==='RECEIPT'&&amount>target.balance.due||effect==='REFUND'&&amount>target.balance.net)throw new AppError('확인된 청구 미수액·실제 순수납 한도를 확인해 주세요.',409);
  safeFinancialTotals({charge:summary.baseCharge+summary.chargeAdjustment+sign*amount,operating:summary.operatingNet+operatingEffect(effect)*amount,cash:summary.otherCashNet+otherCashEffect(effect)*amount});
  if(rows.reduce((n,e)=>n+(e.voided_at?0:e.amount),amount)>1000000000000)throw new AppError('예약당 재무 기록 금액 한도를 초과했습니다.',413);
  const entryId=crypto.randomUUID(),settlementId=cash?crypto.randomUUID():'',binding=await financialFileBinding(input.attachmentIds,'AGENT',id,'AGENT_JOURNAL',entryId);guard={sql:'('+guard.sql+') AND '+binding.guard.sql,args:[...guard.args,...binding.guard.args]};
  statements.push(db().prepare('INSERT INTO agent_financial_entries(id,booking_id,booking_version,category,effect,amount,currency,public_reason,internal_memo,counterparty,reference,method,occurred_on,occurred_at,payment_timezone,attachment_ids,settlement_id,actor,event_id,created_at,voided_at,voided_by,void_reason) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,0,\'\',\'\')').bind(entryId,id,b.status_version,category,effect,amount,currency,sign?publicReason:'',internalMemo,counterparty,reference,method,occurredOn,moment.occurredAt,moment.paymentTimezone,binding.json,settlementId,user.userId,eventId,time),binding.statement);
  if(cash)statements.push(db().prepare("INSERT INTO settlement_entries(id,booking_id,type,amount,currency,method,reference,note,occurred_on,actor,request_key,fingerprint,created_at,voided_at,voided_by,void_reason,attachment_ids,occurred_at,payment_timezone,journal_id) VALUES(?,?,?,?,'KRW',?,?,?,?,?,?,?,?,0,'','',?,?,?,?)").bind(settlementId,id,effect,amount,method,reference,'재무 분류 기록',occurredOn,user.email,'agent-journal:'+entryId,event.fingerprint,time,binding.json,moment.occurredAt,moment.paymentTimezone,entryId));result.entryId=entryId;
 }else throw new AppError('재무 작업을 확인해 주세요.');
 return await financialCommit(statements,guard,{...event,id:eventId,kind:'AGENT',targetId:id,op:'agent-journal-'+op,before:{snapshot:target.snapshot},after:{entryId:result.entryId??null,bookingVersion:b.status_version},result},user,authorization);
}
