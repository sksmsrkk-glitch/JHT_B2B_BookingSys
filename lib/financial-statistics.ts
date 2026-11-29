import {env} from 'cloudflare:workers';
import {affiliateReviewRequiredSql} from './affiliate-finance-sql';
import {AppError} from './booking-logic';
import type {PortalUser} from './partners';
import {currentChargeSql,agentAdjustmentSql,agentReviewSql} from './agent-finance-sql';
import {costReadySql} from './procurement-read';
import {netCashSql} from './procurement-source';
import {billingSummarySql} from './financial-source';
import {bookingTagChoices,bookingTagFilter,classificationJoin,recordedClassification} from './booking-tag-filter';
import {countProductChoices} from './traveler-statistics';
import {workflowChoices} from './booking-workflow';
import {buildFinancialStatistics,parseFinancialFilters,FinancialStatisticsError} from './financial-statistics-core';

const db=()=>{if(!env.DB)throw new AppError('데이터베이스 연결이 필요합니다.',503);return env.DB};
const like=(s:string)=>'%'+s.replaceAll('\\','\\\\').replaceAll('%','\\%').replaceAll('_','\\_')+'%';
const join=" FROM bookings b LEFT JOIN order_items oi ON oi.booking_id=b.id LEFT JOIN orders jo ON jo.id=oi.order_id LEFT JOIN partner_agencies pa ON pa.id=b.agency_id LEFT JOIN partner_accounts ac ON ac.id=b.agent_account_id LEFT JOIN booking_workflows w ON w.booking_id=b.id "+classificationJoin;
function conditions(parsed:ReturnType<typeof parseFinancialFilters>,params:URLSearchParams){
 const{filters:f,range,secondary,productIds,statuses}=parsed,tags=bookingTagFilter(params),clauses=["b.status IN(SELECT value FROM json_each(?))"],args:any[]=[JSON.stringify(statuses)];
 const add=(sql:string,...values:any[])=>{clauses.push(sql);args.push(...values)};
 if(f.basis==='BOOKED'&&f.rangeMode!=='ALL')add('b.created_at<>0');
 if(f.rangeMode!=='ALL')add(f.basis==='SERVICE'?'b.service_date BETWEEN ? AND ?':'b.created_at>=? AND b.created_at<?',...(f.basis==='SERVICE'?[f.from,f.to]:[range.startKst,range.endKst]));
 if(productIds.length)add('b.product_id IN(SELECT value FROM json_each(?))',JSON.stringify(productIds));
 for(const [key,column]of [['agencyId','b.agency_id'],['accountId','b.agent_account_id'],['operatorId','w.operator_id'],['bookedById','b.owner_id']] as const)if(f[key])add(column+'=?',f[key]);
 if(f.q)add("(b.reference LIKE ? ESCAPE '\\' OR b.product_title LIKE ? ESCAPE '\\' OR b.partner_reference LIKE ? ESCAPE '\\' OR jo.reference LIKE ? ESCAPE '\\' OR pa.name LIKE ? ESCAPE '\\')",...Array(5).fill(like(f.q)));
 for(const[key,column]of [['partnerReference','b.partner_reference'],['orderReference','jo.reference'],['contactName','b.contact_name']] as const)if(f[key])add(column+" LIKE ? ESCAPE '\\'",like(f[key]));
 for(const[key,path]of [['category','$.product.category'],['region','$.product.region'],['flightNumber','$.bookingAnswers.order.flightNumber'],['departureCity','$.bookingAnswers.order.departureCity']] as const)if(f[key])add("json_extract(b.snapshot,'"+path+"') LIKE ? ESCAPE '\\'",like(f[key]));
 if(f.travelerName)add("EXISTS(SELECT 1 FROM json_each(b.snapshot,'$.bookingAnswers.travelers') traveler WHERE json_extract(traveler.value,'$.nameEn') LIKE ? ESCAPE '\\' OR json_extract(traveler.value,'$.nameZh') LIKE ? ESCAPE '\\')",like(f.travelerName),like(f.travelerName));
 if(secondary.service)add('b.service_date BETWEEN ? AND ?',secondary.service.from,secondary.service.to);
 if(secondary.booked)add('b.created_at<>0 AND b.created_at>=? AND b.created_at<?',secondary.booked.startKst,secondary.booked.endKst);
 if(secondary.paid||f.receiptMethod){const parts=["paid.booking_id=b.id","paid.voided_at=0","paid.type='RECEIPT'"];const values:any[]=[];if(secondary.paid){parts.push('paid.occurred_at>=? AND paid.occurred_at<?');values.push(secondary.paid.startKst,secondary.paid.endKst)}if(f.receiptMethod){parts.push('paid.method=?');values.push(f.receiptMethod)}add('EXISTS(SELECT 1 FROM settlement_entries paid WHERE '+parts.join(' AND ')+')',...values)}
 if(secondary.recorded){const a=secondary.recorded.startKst,z=secondary.recorded.endKst;add("(EXISTS(SELECT 1 FROM settlement_entries e WHERE e.booking_id=b.id AND e.voided_at=0 AND e.created_at>=? AND e.created_at<?) OR EXISTS(SELECT 1 FROM agent_financial_entries e WHERE e.booking_id=b.id AND e.voided_at=0 AND e.created_at>=? AND e.created_at<?) OR EXISTS(SELECT 1 FROM supplier_payments e JOIN purchase_orders p ON p.id=e.order_id WHERE p.booking_id=b.id AND e.voided_at=0 AND e.created_at>=? AND e.created_at<?))",a,z,a,z,a,z)}
 if(secondary.billing)add("EXISTS(SELECT 1 FROM billing_records bill WHERE bill.target_kind='AGENT' AND bill.target_id=b.id AND bill.billing_on BETWEEN ? AND ?)",secondary.billing.from,secondary.billing.to);
 if(f.supplierState==='NONE')add('NOT EXISTS(SELECT 1 FROM purchase_orders sp WHERE sp.booking_id=b.id)');
 else if(f.supplierId||f.supplierReference||f.supplierState!=='ANY'||f.supplierBilling!=='ANY'||secondary.supplierBilling){
  const parts=['sp.booking_id=b.id'],values:any[]=[];
  if(f.supplierId){parts.push('sp.supplier_id=?');values.push(f.supplierId)}
  if(f.supplierReference){parts.push("(sp.code LIKE ? ESCAPE '\\' OR json_extract(sp.document,'$.supplierReference') LIKE ? ESCAPE '\\')");values.push(like(f.supplierReference),like(f.supplierReference))}
  if(f.supplierState!=='ANY'){parts.push('sp.status=?');values.push(f.supplierState)}
  if(f.supplierBilling!=='ANY'){const summary=billingSummarySql('SUPPLIER','sp.id');if(f.supplierBilling==='STALE')parts.push("json_extract("+summary+",'$.stale')=1");else{parts.push("COALESCE(json_extract("+summary+",'$.status'),'UNSETTLED')=?");values.push(f.supplierBilling)}}
  if(secondary.supplierBilling){parts.push("EXISTS(SELECT 1 FROM billing_records bill WHERE bill.target_kind='SUPPLIER' AND bill.target_id=sp.id AND bill.billing_on BETWEEN ? AND ?)");values.push(secondary.supplierBilling.from,secondary.supplierBilling.to)}
  add('EXISTS(SELECT 1 FROM purchase_orders sp WHERE '+parts.join(' AND ')+')',...values);
 }
 clauses.push(...tags.clauses);args.push(...tags.args);return{where:clauses.join(' AND '),args,tags:tags.selection};
}
const ledgerColumns="SUM(CASE WHEN e.type='RECEIPT' THEN e.amount ELSE 0 END) AS receipts,SUM(CASE WHEN e.type='REFUND' THEN e.amount ELSE 0 END) AS refunds,SUM(CASE WHEN e.occurred_at<=0 THEN 1 ELSE 0 END) AS unknown_payment_time,MAX(CASE WHEN e.currency<>'KRW' OR e.type NOT IN ('RECEIPT','REFUND') OR typeof(e.amount)<>'integer' OR e.amount<0 THEN 1 ELSE 0 END) AS unsupported_ledger_currency";
const journalColumns=['OPERATING_INCOME','OPERATING_COST','CASH_IN','CASH_OUT'].map((effect,i)=>"SUM(CASE WHEN j.effect='"+effect+"' THEN j.amount ELSE 0 END) AS "+['operating_income','operating_cost','other_cash_in','other_cash_out'][i]).join(',')+",MAX(CASE WHEN j.effect NOT IN ('CHARGE_DEBIT','CHARGE_CREDIT','RECEIPT','REFUND','OPERATING_INCOME','OPERATING_COST','CASH_IN','CASH_OUT') OR typeof(j.amount)<>'integer' OR j.amount<0 THEN 1 ELSE 0 END) AS unsupported_journal";
const query=(where:string)=>
 "WITH selected AS MATERIALIZED(SELECT b.id"+join+' WHERE '+where+' ORDER BY b.id LIMIT 10001),'+
 'ledger AS(SELECT e.booking_id,'+ledgerColumns+' FROM settlement_entries e JOIN selected s ON s.id=e.booking_id WHERE e.voided_at=0 GROUP BY e.booking_id),'+
 'journal AS(SELECT j.booking_id,'+journalColumns+' FROM agent_financial_entries j JOIN selected s ON s.id=j.booking_id WHERE j.voided_at=0 GROUP BY j.booking_id),'+
 "purchases AS(SELECT p.booking_id,SUM(p.charge_krw) AS supplier_cost,SUM(CASE WHEN p.status IN ('DRAFT','ORDERED','ACCEPTED') THEN p.cost_krw ELSE p.charge_krw END) AS projected_cost,SUM("+netCashSql()+") AS supplier_cash,COUNT(*) AS purchase_count,SUM(CASE WHEN p.booking_version<>b.status_version OR p.status IN ('DRAFT','ORDERED') OR (b.status NOT IN ('REQUESTED','CONFIRMED') AND p.status='ACCEPTED') THEN 1 ELSE 0 END) AS pending_count,MAX(CASE WHEN typeof(p.charge_krw)<>'integer' OR typeof(p.cost_krw)<>'integer' OR p.charge_krw<0 OR p.cost_krw<0 OR p.status NOT IN ('DRAFT','ORDERED','ACCEPTED','DECLINED','CANCELLED') OR EXISTS(SELECT 1 FROM supplier_payments invalid WHERE invalid.order_id=p.id AND invalid.voided_at=0 AND (invalid.type NOT IN ('PAYMENT','REFUND') OR typeof(invalid.actual_krw)<>'integer' OR invalid.actual_krw<0)) THEN 1 ELSE 0 END) AS unsupported_purchase FROM purchase_orders p JOIN selected s ON s.id=p.booking_id JOIN bookings b ON b.id=p.booking_id GROUP BY p.booking_id) "+
 "SELECT b.id,b.reference,b.product_id,b.product_title,b.service_date,b.created_at,b.status,b.currency,b.travelers,b.agency_id,pa.name AS agency_name,ac.code AS account_code,jo.reference AS order_reference,CASE WHEN oi.order_id IS NULL THEN 'JT:'||b.id ELSE 'JO:'||oi.order_id END AS order_key,w.operator_id,json_extract(w.document,'$.operator.name') AS operator_name,json_extract(b.snapshot,'$.product.category') AS category,json_extract(b.snapshot,'$.product.region') AS region,"+
 "CASE WHEN json_type(b.snapshot,'$.quantity')='integer' AND json_extract(b.snapshot,'$.quantity')>=0 THEN json_extract(b.snapshot,'$.quantity') ELSE 0 END AS quantity,CASE WHEN json_type(b.snapshot,'$.quantity')='integer' AND json_extract(b.snapshot,'$.quantity')>=0 THEN 0 ELSE 1 END AS unknown_quantity,CASE WHEN "+recordedClassification+" THEN 0 ELSE 1 END AS unknown_classification,"+
 currentChargeSql()+' AS charge,'+agentAdjustmentSql('b.id')+' AS adjustment,'+'('+agentReviewSql()+' OR '+affiliateReviewRequiredSql()+')'+' AS finance_review,CASE WHEN '+costReadySql+' THEN 1 ELSE 0 END AS cost_ready,'+billingSummarySql('AGENT','b.id')+' AS billing_json,'+
 ['receipts','refunds','unknown_payment_time','unsupported_ledger_currency'].map(k=>'COALESCE(l.'+k+',0) AS '+k).join(',')+','+
 ['operating_income','operating_cost','other_cash_in','other_cash_out','unsupported_journal'].map(k=>'COALESCE(j.'+k+',0) AS '+k).join(',')+','+
 ['supplier_cost','projected_cost','supplier_cash','purchase_count','pending_count','unsupported_purchase'].map(k=>'COALESCE(p.'+k+',0) AS '+k).join(',')+
 join+' JOIN selected s ON s.id=b.id LEFT JOIN ledger l ON l.booking_id=b.id LEFT JOIN journal j ON j.booking_id=b.id LEFT JOIN purchases p ON p.booking_id=b.id LEFT JOIN booking_cost_reviews r ON r.booking_id=b.id ORDER BY b.id';

async function calculate(params:URLSearchParams){
 try{
  const parsed=parseFinancialFilters(params),filter=conditions(parsed,params),asOf=Date.now();
  const[count,rows]=await db().batch<any>([db().prepare('SELECT COUNT(*) AS count'+join+' WHERE '+filter.where).bind(...filter.args),db().prepare(query(filter.where)).bind(...filter.args)]);
  const candidates=Number(count.results[0].count);if(candidates>10000)throw new AppError('기본 날짜·검색 조건에 해당하는 예약이10,000건을 초과했습니다. 기간·상품 조건을 줄여 주세요.',413);
  if(rows.results.length!==candidates)throw new AppError('예약 후보 수와 읽기 결과가 일치하지 않습니다.',503);
  const result=buildFinancialStatistics(rows.results,parsed,asOf);result.report.filters={...result.report.filters,...filter.tags};return result;
 }catch(e){if(e instanceof FinancialStatisticsError)throw new AppError(e.message,e.status);if(String(e).toLowerCase().includes('integer overflow'))throw new AppError('원장 합계의 정수 범위를 초과했습니다. 조회 범위를 줄여 주세요.',413);throw e}
}
export async function financialStatistics(params:URLSearchParams){return(await calculate(params)).report}
export async function financialStatisticsChoices(user:PortalUser,includeCurrent:boolean){
 const[products,tags,operators,agencies,accounts,suppliers,identities,facets,historicalOperators]=await Promise.all([
  countProductChoices(includeCurrent),bookingTagChoices(includeCurrent),workflowChoices(user),
  db().prepare('SELECT id,name,status FROM partner_agencies ORDER BY name,id LIMIT 2001').all<any>(),
  db().prepare('SELECT id,agency_id AS agencyId,code,name,role,status FROM partner_accounts ORDER BY agency_id,code LIMIT 40001').all<any>(),
  db().prepare('SELECT id,code,name,status FROM suppliers ORDER BY name,id LIMIT 2001').all<any>(),
  db().prepare("SELECT DISTINCT b.owner_id AS id,COALESCE(sa.name,ac.name,'예약 접수자') AS name FROM bookings b LEFT JOIN staff_accounts sa ON sa.user_id=b.owner_id LEFT JOIN partner_accounts ac ON ac.user_id=b.owner_id ORDER BY b.owner_id LIMIT 5001").all<any>(),
  db().prepare("SELECT DISTINCT json_extract(snapshot,'$.product.category') AS category,json_extract(snapshot,'$.product.region') AS region FROM bookings ORDER BY category,region LIMIT 5001").all<any>(),
  db().prepare("SELECT DISTINCT operator_id AS userId,json_extract(document,'$.operator.name') AS name FROM booking_workflows WHERE operator_id<>'' ORDER BY operator_id,name LIMIT 5001").all<any>()
 ]);
 if(agencies.results.length>2000||accounts.results.length>40000||suppliers.results.length>2000||identities.results.length>5000||facets.results.length>5000||historicalOperators.results.length>5000)throw new AppError('통계 선택 정보의 한도를 초과했습니다. 선택 범위 조정이 필요합니다.',413);
 const operatorMap=new Map<string,any>(operators.operators.map(o=>[o.userId,o]));for(const o of historicalOperators.results)if(!operatorMap.has(o.userId))operatorMap.set(o.userId,{...o,historical:true});
 const result={products,tagChoices:tags,operators:[...operatorMap.values()],agencies:agencies.results,accounts:accounts.results,suppliers:suppliers.results,bookers:identities.results,categories:[...new Set(facets.results.map(r=>r.category).filter(Boolean))],regions:[...new Set(facets.results.map(r=>r.region).filter(Boolean))]};
 if(new TextEncoder().encode(JSON.stringify(result)).length>4000000)throw new AppError('통계 선택 정보가4MB를 초과했습니다.',413);return result;
}
const csvCell=(value:any)=>{let s=String(value??'');if(typeof value!=='number'&&/^[=+\-@\t\r\n]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
export async function financialStatisticsCsv(params:URLSearchParams){
 const{report,allRows,allGroups}=await calculate(params),format=params.get('export')||'bookings';if(!['bookings','groups','days'].includes(format))throw new AppError('CSV 형식을 확인해 주세요.');
 const fields=format!=='bookings'?[format==='days'?'date':'label','bookings','orders','quantity','travelers','currentChargeKrw','receiptsKrw','refundsKrw','netReceivedKrw','dueKrw','refundDueKrw','supplierCostKrw','projectedCostKrw','supplierCashKrw','operatingNetKrw','otherCashNetKrw','reviewedBookings','unreviewedBookings','financialReviewBookings','costReviewBookings','reviewedGrossMarginKrw','reviewedContributionKrw','fullGrossMarginKrw','fullContributionKrw','reviewedSaleProfitPercent','reviewedCostProfitPercent','fullSaleProfitPercent','fullCostProfitPercent']:['reference','orderReference','productTitle','serviceDate','bookedDay','agencyName','accountCode','operatorName','status','quantity','travelers','unknownBookedTime','unknownQuantity','unknownClassification','currentChargeKrw','chargeAdjustmentKrw','receiptsKrw','refundsKrw','netReceivedKrw','dueKrw','refundDueKrw','supplierCostKrw','projectedCostKrw','supplierCashKrw','operatingIncomeKrw','operatingCostKrw','operatingNetKrw','otherCashInKrw','otherCashOutKrw','otherCashNetKrw','purchaseOrders','pendingPurchaseOrders','unknownPaymentTimeEntries','financialReview','costReady','reviewed','paymentStatus','agentBillingStatus','agentBillingOn','agentBillingStale','grossMarginKrw','contributionKrw','grossSalePercent','grossCostPercent','contributionSalePercent','contributionCostPercent'];
 const meta=['reportAsOfKst','currency','rangeMode','dateBasis','from','to','groupBy','profitBasis'],asOf=new Date(report.asOf+9*3600000).toISOString().slice(0,19),metaValues=[asOf,'KRW',report.filters.rangeMode,report.filters.basis,report.filters.from,report.filters.to,format==='days'?(report.filters.basis==='SERVICE'?'SERVICE_DAY':'BOOKED_DAY'):report.filters.groupBy,report.filters.profitBasis],items=format==='groups'?allGroups:format==='days'?report.days:allRows;
 return new Response('\uFEFF'+[[...meta,...fields],...items.map(r=>[...metaValues,...fields.map(k=>(r as any)[k])])].map(row=>row.map(csvCell).join(',')).join('\r\n'),{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="JHT-financial-statistics-'+format+'-'+(report.filters.rangeMode==='ALL'?'all':report.filters.from+'-'+report.filters.to)+'.csv"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
}
