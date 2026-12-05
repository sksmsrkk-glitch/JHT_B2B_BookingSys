import {financialNoteDraft,financialNoteLine,financialReversalLine} from './financial-note-draft';
import {finishFinancialNotes} from './financial-notes';
import {prepareAgentRecord,prepareAgentVoid} from './agent-finance-record';
import {AppError} from './booking-logic';
import {affiliateManagedEvent,affiliateReviewRequiredSql} from './affiliate-finance-sql';
import {purchaseDb as db,pId} from './procurement-source';
import {financialTarget,financialSnapshotSql,financialEventInput,financialCommit} from './financial-source';
import {agentCategories,agentEffects} from './agent-finance-types';
import {agentChargeColumns,agentChargeSummary,agentOperatingSql,agentOtherCashSql} from './agent-finance-sql';
import type{PortalUser}from'./partners';
import type{AuthorizationGuard}from'./authorization-transaction';
export async function agentFinancialSummary(id:string){const b=await db().prepare(`SELECT b.*,${affiliateReviewRequiredSql()} AS affiliate_review_required,${agentChargeColumns()},${agentOperatingSql('b.id')} AS operating_net,${agentOtherCashSql('b.id')} AS other_cash_net FROM bookings b WHERE b.id=?`).bind(id).first<any>();if(!b)throw new AppError('예약을 찾을 수 없습니다.',404);return {...agentChargeSummary(b),affiliateReviewRequired:!!b.affiliate_review_required,operatingNet:b.operating_net,otherCashNet:b.other_cash_net};}
export async function agentJournal(id:string){const target=await financialTarget('AGENT',pId(id)),entries=(await db().prepare('SELECT * FROM agent_financial_entries WHERE booking_id=? ORDER BY created_at DESC,id LIMIT 501').bind(id).all<any>()).results;if(entries.length>500)throw new AppError('재무 기록 조회 한도를 초과했습니다.',413);return {bookingId:id,reference:target.b.reference,bookingVersion:target.b.status_version,token:target.token,balance:target.balance,summary:await agentFinancialSummary(id),entries:entries.map(e=>({...e,affiliateManaged:affiliateManagedEvent(e.event_id),attachmentIds:JSON.parse(e.attachment_ids),attachment_ids:undefined})),categories:agentCategories,effects:agentEffects,currency:'KRW',order:await db().prepare('SELECT o.id,o.reference FROM orders o JOIN order_items i ON i.order_id=o.id WHERE i.booking_id=?').bind(id).first()};}
export const publicChargeEntriesSql="SELECT id,effect,amount,public_reason,created_at,voided_at FROM agent_financial_entries WHERE booking_id=? AND effect IN ('CHARGE_DEBIT','CHARGE_CREDIT') ORDER BY created_at,id LIMIT 501";
export const publicChargeEntry=(e:any)=>({id:e.id,effect:e.effect,amount:e.amount,reason:e.public_reason,createdAt:e.created_at,voidedAt:e.voided_at});
export async function publicChargeEntries(id:string){return (await db().prepare(publicChargeEntriesSql).bind(id).all<any>()).results.map(publicChargeEntry);}
export async function editAgentJournal(input:any,user:PortalUser,authorization:AuthorizationGuard){
 const event=await financialEventInput(input,user);if(event.old)return await finishFinancialNotes(event.old);const id=pId(input.bookingId),target=await financialTarget('AGENT',id),b=target.b;
 if(input.reviewed!==true||input.token!==target.token)throw new AppError('현재 예약·원장·잔액을 새로 검토해 주세요.',409);
 const rows=(await db().prepare('SELECT * FROM agent_financial_entries WHERE booking_id=? ORDER BY id LIMIT 501').bind(id).all<any>()).results,summary=await agentFinancialSummary(id),eventId=crypto.randomUUID(),time=Date.now(),statements:D1PreparedStatement[]=[];
 let guard={sql:financialSnapshotSql('AGENT')+'=?',args:[id,target.snapshot] as any[]},result:any={bookingId:id};const op=input.op;
 if(op==='review'){
  if(summary.excessCredit||!['CONFIRMED','CANCELLED'].includes(b.status))throw new AppError('음수 청구 또는 청구 전 상태를 먼저 정정해 주세요.',409);
  statements.push(db().prepare('INSERT INTO agent_financial_reviews(booking_id,booking_version,event_id,actor,reason,reviewed_at) VALUES(?,?,?,?,?,?) ON CONFLICT(booking_id) DO UPDATE SET booking_version=excluded.booking_version,event_id=excluded.event_id,actor=excluded.actor,reason=excluded.reason,reviewed_at=excluded.reviewed_at').bind(id,b.status_version,eventId,user.userId,event.reason,time));
 }else if(op==='void'){
  const entryId=pId(input.entryId),e=rows.find(x=>x.id===entryId);if(!e)throw new AppError('재무 기록을 찾을 수 없습니다.',404);if(e.voided_at)throw new AppError('이미 정정된 기록입니다. 새로 조회해 주세요.',409);
  statements.push(...prepareAgentVoid(e,target,summary,event.reason,user,time));result.entryId=e.id;if(['CHARGE_DEBIT','CHARGE_CREDIT'].includes(e.effect)){const draft=await financialNoteDraft('BOOKING',id,b.reference,'FINANCIAL:'+eventId,'REVERSAL',[await financialReversalLine(b,e)],time);statements.push(...draft.statements);result.noteIds=draft.noteId?[draft.noteId]:[];}
 }else if(op==='record'){
  const next=await prepareAgentRecord(input,user,target,{count:rows.length,absoluteAmount:rows.reduce((n,e)=>n+(e.voided_at?0:e.amount),0),summary},event,eventId,time);statements.push(...next.statements);guard={sql:'('+guard.sql+') AND '+next.guard.sql,args:[...guard.args,...next.guard.args]};result.entryId=next.entryId;if(['CHARGE_DEBIT','CHARGE_CREDIT'].includes(input.effect)){const draft=await financialNoteDraft('BOOKING',id,b.reference,'FINANCIAL:'+eventId,'JOURNAL',[financialNoteLine(b,next.entryId,(input.effect==='CHARGE_DEBIT'?1:-1)*next.money.appliedKrw,input.publicReason.trim(),next.money)],time);statements.push(...draft.statements);result.noteIds=draft.noteId?[draft.noteId]:[];}
 }else throw new AppError('재무 작업을 확인해 주세요.');
 return await finishFinancialNotes(await financialCommit(statements,guard,{...event,id:eventId,kind:'AGENT',targetId:id,op:'agent-journal-'+op,before:{snapshot:target.snapshot},after:{entryId:result.entryId??null,bookingVersion:b.status_version},result},user,authorization));
}
