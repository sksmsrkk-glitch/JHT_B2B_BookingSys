import {env} from 'cloudflare:workers';
import {AppError} from './booking-logic';
import type {AuthorizationGuard} from './authorization-transaction';
import {parseCashFilters,cashRow,cashSummary,type CashRow} from './cash-movements-core';
import {cashCopy,cashError} from './cash-movements-copy';
import {minorText} from './procurement-types';

const db=()=>{if(!env.DB)throw new AppError('Database unavailable.',503);return env.DB};
const like=(s:string)=>'%'+s.replaceAll('\\','\\\\').replaceAll('%','\\%').replaceAll('_','\\_')+'%';
// Filter the three event tables before joining bookings. A booking's current
// status, service date, or purchase-order status never erases a recorded payment.
export function cashQuery(parsed:ReturnType<typeof parseCashFilters>,diagnostic=false){
 const {filters:f,start,end}=parsed,args:any[]=[],branches:string[]=[];
 for(const kind of ['CUSTOMER','SUPPLIER','OTHER']){
  if(f.party!=='ALL'&&f.party!==kind)continue;
  const alias=kind==='OTHER'?'j':'e',where:string[]=kind==='OTHER'?["j.effect IN('CASH_IN','CASH_OUT')"]:[];
  if(f.state!=='ALL')where.push(alias+'.voided_at'+(f.state==='ACTIVE'?'=0':'<>0'));
  if(diagnostic){where.push('('+alias+'.occurred_at=0 AND ('+alias+'.created_at=0 OR ('+alias+'.created_at>=? AND '+alias+'.created_at<?)))');args.push(start,end);}
  else if(f.basis==='UNDATED')where.push(alias+'.occurred_at=0 AND '+alias+'.created_at=0');
  else{const column=alias+(f.basis==='OCCURRED'?'.occurred_at':'.created_at');where.push(column+'<>0 AND '+column+'>=? AND '+column+'<?');args.push(start,end);}
  const counterparty=kind==='SUPPLIER'?"COALESCE(s.name,'')":"COALESCE(pa.name,'')";
  if(f.q){where.push("(b.reference LIKE ? ESCAPE '\\' OR b.product_title LIKE ? ESCAPE '\\' OR "+counterparty+" LIKE ? ESCAPE '\\')");args.push(...Array(3).fill(like(f.q)));}
  const common="b.id AS bookingId,b.reference,b.product_title AS product,"+counterparty+" AS counterparty,'"+kind+"' AS party,"+alias+'.occurred_on AS occurredOn,'+alias+'.occurred_at AS occurredAt,'+alias+'.payment_timezone AS timezone,'+alias+'.created_at AS createdAt,'+alias+'.voided_at AS voidedAt';
  let select:string;
  if(kind==='CUSTOMER')select="'settlement:'||e.id AS source,"+common+",e.type AS effect,COALESCE(j.source_currency,'KRW') AS currency,CASE WHEN j.id IS NOT NULL AND j.source_currency<>'KRW' THEN j.source_minor ELSE e.amount END AS sourceMinor,e.amount AS amountKrw,'OFFLINE' AS channel,CASE WHEN e.currency<>'KRW' OR (e.journal_id<>'' AND (j.id IS NULL OR j.amount<>e.amount OR (j.voided_at=0)<>(e.voided_at=0))) THEN 1 ELSE 0 END AS linkBroken FROM settlement_entries e LEFT JOIN bookings b ON b.id=e.booking_id LEFT JOIN agent_financial_entries j ON j.id=e.journal_id AND j.booking_id=e.booking_id AND j.effect=e.type";
  else if(kind==='SUPPLIER')select="'supplier:'||e.id AS source,"+common+",e.type AS effect,p.currency,e.amount_minor AS sourceMinor,e.actual_krw AS amountKrw,e.channel,CASE WHEN p.id IS NULL OR s.id IS NULL THEN 1 ELSE 0 END AS linkBroken FROM supplier_payments e LEFT JOIN purchase_orders p ON p.id=e.order_id LEFT JOIN suppliers s ON s.id=p.supplier_id LEFT JOIN bookings b ON b.id=p.booking_id";
  else select="'agent:'||j.id AS source,"+common+",j.effect,j.source_currency AS currency,CASE WHEN j.source_currency='KRW' THEN j.amount ELSE j.source_minor END AS sourceMinor,j.amount AS amountKrw,'OFFLINE' AS channel,CASE WHEN j.currency<>'KRW' THEN 1 ELSE 0 END AS linkBroken FROM agent_financial_entries j LEFT JOIN bookings b ON b.id=j.booking_id";
  branches.push('SELECT '+select+' LEFT JOIN partner_agencies pa ON pa.id=b.agency_id WHERE '+where.join(' AND '));
 }
 const sql=branches.join(' UNION ALL ');
 return {sql:diagnostic?'SELECT COALESCE(SUM(CASE WHEN createdAt<>0 THEN 1 ELSE 0 END),0) AS unknownActual,COALESCE(SUM(CASE WHEN createdAt=0 THEN 1 ELSE 0 END),0) AS undated FROM ('+sql+')':'SELECT * FROM ('+sql+') ORDER BY '+(f.basis==='OCCURRED'?'occurredAt':f.basis==='RECORDED'?'createdAt':'source')+' DESC,source LIMIT 10001',args};
}
const stamp=(n:number)=>n?new Date(n+9*3600000).toISOString().slice(0,19):'';
const cell=(v:unknown)=>{let s=String(v??'');if(typeof v!=='number'&&/^[\s]*[=+\-@\t\r\n]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
export async function cashMovements(params:URLSearchParams,guard:AuthorizationGuard){
 const parsed=parseCashFilters(params),database=db(),query=cashQuery(parsed),diagnostics=cashQuery(parsed,true);
 const fence=()=>database.prepare('SELECT 1 AS allowed WHERE '+guard.sql).bind(...guard.args);
 const batch=await database.batch<any>([fence(),database.prepare(query.sql).bind(...query.args),database.prepare(diagnostics.sql).bind(...diagnostics.args),fence()]);
 if(!batch[0].results.length||!batch[3].results.length||!await fence().first())throw new AppError('이 작업을 수행할 직원 권한이 없습니다.',403);
 const raw=batch[1].results;if(raw.length>10000)throw new AppError('CASH_LIMIT',413);
 const all:CashRow[]=raw.map(cashRow),summary=cashSummary(all),total=all.length,pages=Math.max(1,Math.ceil(total/50));
 if(parsed.page>pages)throw new AppError('CASH_INPUT');
 return {schema:'cash-movements-v1',filters:parsed.filters,summary,diagnostics:batch[2].results[0],total,pages,page:parsed.page,asOf:Date.now(),rows:all.slice((parsed.page-1)*50,parsed.page*50),all};
}
export async function cashMovementResponse(params:URLSearchParams,guard:AuthorizationGuard){
 const locale=parseCashFilters(params).locale;
 try{
  const {all,...report}=await cashMovements(params,guard);
  if(params.get('format')!=='csv')return Response.json(report,{headers:{'Cache-Control':'private, no-store'}});
  const c=cashCopy(locale),keys=['source','reference','product','counterparty','effect','amount','krw','occurred','recorded','original','state','channel'] as const;
  const rows=all.map(r=>[r.source,r.reference,r.product,r.counterparty,c[r.effect as keyof typeof c]??r.effect,minorText(r.sourceMinor,r.currency)+' '+r.currency,r.amountKrw,stamp(r.occurredAt),stamp(r.createdAt),r.occurredOn+' / '+r.timezone,r.voidedAt?c.VOIDED:c.ACTIVE,c[r.channel as 'OFFLINE'|'ACCOUNT_BALANCE']]);
  const meta=[c.asOf,c.basis,c.from,c.to,c.inflow,c.outflow,c.net,c.balance,c.excluded,c.unknown,c.undated],values=[stamp(report.asOf),c[report.filters.basis],report.filters.from,report.filters.to,report.summary.inflow,report.summary.outflow,report.summary.net,report.summary.balance,report.summary.voided,report.diagnostics.unknownActual,report.diagnostics.undated];
  return new Response('\uFEFF'+[[...meta,...keys.map(k=>c[k])],...rows.map(r=>[...values,...r])].map(r=>r.map(cell).join(',')).join('\r\n'),{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="JHT-cash-movements-'+(report.filters.basis==='UNDATED'?'undated':report.filters.from+'-'+report.filters.to)+'.csv"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
 }catch(e){if(e instanceof AppError&&e.message.startsWith('CASH_'))throw new AppError(cashError(locale,e.message),e.status);throw e;}
}
