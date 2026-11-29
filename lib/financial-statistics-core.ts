import {strictCountDate} from './statistics-period';

export class FinancialStatisticsError extends Error {
 constructor(message:string,public status=400){super(message)}
}
export const financialStateLabels={ANY:'전체',PAID:'수납 완료',PARTIAL:'일부 수납',UNPAID:'미수',REFUND_DUE:'환급 대기',REVIEW:'재무 재검토',NOT_INVOICED:'청구 전',CANCELLED:'종료·청구 없음'} as const;
export const financialGroupLabels={PRODUCT:'상품',AGENCY:'여행사',OP:'담당 OP',SERVICE_DAY:'이용일',BOOKED_DAY:'접수일 (한국 시간)'} as const;
export const financialSortLabels={SERVICE:'이용일',BOOKED:'접수 시각',CHARGE:'현재 청구액',GROSS:'검토 완료 매출총이익',CONTRIBUTION:'검토 완료 기여 이익'} as const;
export const financialCompareLabels={'':'조건 없음',LT:'미만',LE:'이하',EQ:'같음',GE:'이상',GT:'초과'} as const;
export const financialSecondaryRanges=[['booked','접수일 (한국 시간)'],['service','이용일'],['paid','고객 입금 실제 처리일 (한국 시간)'],['recorded','재무 기록 등록일 (한국 시간)'],['billing','여행사 수동 정산일'],['supplierBilling','공급사 수동 정산일']] as const;
export function defaultFinancialFilters(now=Date.now()){
 const today=new Date(now+9*3600000).toISOString().slice(0,10);
 return {rangeMode:'RANGE',basis:'SERVICE',from:today.slice(0,7)+'-01',to:today,statuses:'CONFIRMED,CANCELLED',productIds:'[]',agencyId:'',accountId:'',supplierId:'',operatorId:'',bookedById:'',tagGroupId:'',tagPath:'[]',tagCoverage:'ANY',groupBy:'PRODUCT',profitBasis:'GROSS',profitSign:'ANY',paymentStatus:'ANY',financialReview:'ANY',costReview:'ANY',agentBilling:'ANY',supplierBilling:'ANY',supplierState:'ANY',receiptMethod:'',q:'',partnerReference:'',orderReference:'',supplierReference:'',contactName:'',travelerName:'',category:'',region:'',flightNumber:'',departureCity:'',bookedFrom:'',bookedTo:'',serviceFrom:'',serviceTo:'',paidFrom:'',paidTo:'',recordedFrom:'',recordedTo:'',billingFrom:'',billingTo:'',supplierBillingFrom:'',supplierBillingTo:'',saleProfitOp:'',saleProfitValue:'',costProfitOp:'',costProfitValue:'',sortBy:'SERVICE',sortDir:'DESC'};
}
export type FinancialFilters=ReturnType<typeof defaultFinancialFilters>;
const fail=(message:string,status=400):never=>{throw new FinancialStatisticsError(message,status)};
export function financialRange(from:string,to:string){
 try{strictCountDate(from);strictCountDate(to)}catch{fail('1900~9998년의 정확한 날짜를 입력해 주세요.')}
 const length=(Date.parse(to)-Date.parse(from))/86400000+1;
 if(length<1||length>366)fail('조회 범위는 시작일부터 최대366일입니다.');
 return {from,to,days:Array.from({length},(_,i)=>new Date(Date.parse(from)+i*86400000).toISOString().slice(0,10)),startKst:Date.parse(from)-9*3600000,endKst:Date.parse(to)+86400000-9*3600000};
}
export function financialThreshold(value:string){
 if(!/^-?\d{1,12}(?:\.\d{1,2})?$/.test(value))fail('이익률은 소수 둘째 자리까지의 숫자여야 합니다.');
 const negative=value.startsWith('-'),[whole,fraction='']=value.replace(/^-/,'').split('.');
 const amount=BigInt(whole)*BigInt(100)+BigInt(fraction.padEnd(2,'0'));
 return negative?-amount:amount;
}
export function parseFinancialFilters(params:URLSearchParams,now=Date.now()){
 const defaults=defaultFinancialFilters(now),f={...defaults};
 for(const k of Object.keys(defaults) as (keyof FinancialFilters)[])if(params.has(k))f[k]=params.get(k)!;
 for(const value of Object.values(f))if(value.length>20000||/[\u0000-\u001f\u007f]/.test(value))fail('조회 조건의 길이·제어 문자를 확인해 주세요.');
 const enums:Partial<Record<keyof FinancialFilters,readonly string[]>>={rangeMode:['RANGE','ALL'],basis:['SERVICE','BOOKED'],groupBy:Object.keys(financialGroupLabels),profitBasis:['GROSS','CONTRIBUTION'],profitSign:['ANY','LOSS','NON_NEGATIVE'],paymentStatus:Object.keys(financialStateLabels),financialReview:['ANY','REQUIRED','CLEAR'],costReview:['ANY','READY','NOT_READY'],agentBilling:['ANY','SETTLED','UNSETTLED','STALE'],supplierBilling:['ANY','SETTLED','UNSETTLED','STALE'],supplierState:['ANY','NONE','DRAFT','ORDERED','ACCEPTED','DECLINED','CANCELLED'],receiptMethod:['','BANK','CARD','CASH','OTHER'],sortBy:Object.keys(financialSortLabels),sortDir:['ASC','DESC'],saleProfitOp:Object.keys(financialCompareLabels),costProfitOp:Object.keys(financialCompareLabels)};
 for(const [key,values]of Object.entries(enums))if(!values!.includes(f[key as keyof FinancialFilters]))fail('조회 조건의 선택값을 확인해 주세요: '+key);
 const statuses=f.statuses.split(',');if(statuses.some(s=>!['REQUESTED','CONFIRMED','CANCELLED','REJECTED'].includes(s))||new Set(statuses).size!==statuses.length)fail('중복 없이 예약 상태를 선택해 주세요.');
 let productIds:unknown;try{productIds=JSON.parse(f.productIds)}catch{fail('상품 목록을 확인해 주세요.')}
 if(!Array.isArray(productIds)||productIds.length>200||productIds.some(v=>typeof v!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(v))||new Set(productIds).size!==productIds.length)fail('상품은 중복 없이 최대200개입니다.');
 f.productIds=JSON.stringify(productIds);
 for(const key of ['agencyId','accountId','supplierId'] as const)if(f[key]&&!/^[A-Za-z0-9_-]{1,80}$/.test(f[key]))fail('업체·계정·공급사 ID를 확인해 주세요.');
 for(const key of ['operatorId','bookedById'] as const)if(f[key]&&(f[key].length>160||/\s/.test(f[key])))fail('담당자·접수자 ID를 확인해 주세요.');
 for(const key of ['q','partnerReference','orderReference','supplierReference','contactName','travelerName','category','region','flightNumber','departureCity'] as const){f[key]=f[key].trim();if(f[key].length>150)fail('검색어는150자 이내입니다.')}
 if(f.rangeMode==='ALL'){f.from='';f.to=''}
 const range=f.rangeMode==='ALL'?{from:'',to:'',days:[] as string[],startKst:0,endKst:0}:financialRange(f.from,f.to),secondary:Partial<Record<typeof financialSecondaryRanges[number][0],ReturnType<typeof financialRange>>>={};
 for(const[key]of financialSecondaryRanges){const from=f[(key+'From') as keyof FinancialFilters],to=f[(key+'To') as keyof FinancialFilters];if(!!from!==!!to)fail('추가 날짜 조건의 시작일·종료일을 함께 입력해 주세요.');if(from)secondary[key]=financialRange(from,to)}
 for(const kind of ['sale','cost'] as const){const op=f[(kind+'ProfitOp') as keyof FinancialFilters],value=f[(kind+'ProfitValue') as keyof FinancialFilters];if(!!op!==!!value)fail('이익률 비교와 기준값을 함께 입력해 주세요.');if(value)financialThreshold(value)}
 if(f.supplierState==='NONE'&&(f.supplierId||f.supplierReference||f.supplierBilling!=='ANY'||secondary.supplierBilling))fail('공급사 발주 없음과 특정 공급사 조건은 함께 사용할 수 없습니다.');
 const positivePage=(key:string)=>{const v=params.get(key)??'1';if(!/^\d+$/.test(v)||Number(v)<1||Number(v)>100000)fail('페이지를 확인해 주세요.');return Number(v)};
 return {filters:f,range,secondary,productIds:productIds as string[],statuses,page:positivePage('page'),groupPage:positivePage('groupPage')};
}
export function exactPercent(numerator:number|bigint,denominator:number|bigint){
 const n=BigInt(numerator),d=BigInt(denominator);if(d<=BigInt(0))return null;
 const negative=n<BigInt(0),abs=negative?-n:n,bps=(abs*BigInt(10000)+d/BigInt(2))/d;
 return (negative&&bps!==BigInt(0)?'-':'')+(bps/BigInt(100)).toString()+'.'+(bps%BigInt(100)).toString().padStart(2,'0');
}
export function matchesFinancialRatio(numerator:number,denominator:number,op:string,value:string){
 if(!op)return true;if(denominator<=0)return false;
 const left=BigInt(numerator)*BigInt(10000),right=financialThreshold(value)*BigInt(denominator);
 return op==='LT'?left<right:op==='LE'?left<=right:op==='EQ'?left===right:op==='GE'?left>=right:left>right;
}
const integer=(value:unknown,label:string,nonnegative=false)=>{const n=Number(value);if(value===null||value===undefined||!Number.isSafeInteger(n)||nonnegative&&n<0)fail(label+' 값이 안전한 정수 범위를 벗어났습니다. 조회 범위를 줄이거나 기록을 검토해 주세요.',413);return n};
const safeNumber=(n:bigint)=>{if(n>BigInt(Number.MAX_SAFE_INTEGER)||n<BigInt(Number.MIN_SAFE_INTEGER))fail('금액 합계의 정수 범위를 초과했습니다. 조회 범위를 줄여 주세요.',413);return Number(n)};
const exactAdd=(...values:number[])=>safeNumber(values.reduce((n,v)=>n+BigInt(v),BigInt(0)));
export function financialRow(raw:any){
 if(raw.currency!=='KRW'||Number(raw.unsupported_ledger_currency)!==0)fail('예약·수납의 통화·유형·정수 금액을 먼저 대사해 주세요.',409);
 if(Number(raw.unsupported_journal??0)!==0||Number(raw.unsupported_purchase??0)!==0)fail('지원하지 않는 재무·발주 유형 또는 금액이 있습니다. 원장을 먼저 대사해 주세요.',409);
 const charge=integer(raw.charge,'청구액',true),adjustment=integer(raw.adjustment,'청구 조정'),receipts=integer(raw.receipts,'입금',true),refunds=integer(raw.refunds,'환급',true),net=exactAdd(receipts,-refunds);
 if(net<0)fail('순수납이 음수인 원장을 먼저 대사해 주세요.',409);
 const cost=integer(raw.supplier_cost,'공급사 원가',true),projected=integer(raw.projected_cost,'예상 원가',true),opIncome=integer(raw.operating_income,'기타 수익',true),opCost=integer(raw.operating_cost,'기타 비용',true),cashIn=integer(raw.other_cash_in,'기타 유입',true),cashOut=integer(raw.other_cash_out,'기타 유출',true),financeReview=!!raw.finance_review,costReady=!!raw.cost_ready,reviewed=costReady&&!financeReview,operatingNet=exactAdd(opIncome,-opCost),gross=reviewed?exactAdd(charge,-cost):null,contribution=gross===null?null:exactAdd(gross,operatingNet),createdAt=integer(raw.created_at,'접수 시각');
 try{strictCountDate(String(raw.service_date));if(createdAt!==0)strictCountDate(new Date(createdAt+9*3600000).toISOString().slice(0,10))}catch{fail('예약의 이용일·접수 시각을 대사해 주세요.',409)}
 const paymentStatus=financeReview?'REVIEW':net>charge?'REFUND_DUE':charge>0?(net===charge?'PAID':net>0?'PARTIAL':'UNPAID'):['CANCELLED','REJECTED'].includes(raw.status)?'CANCELLED':raw.status!=='CONFIRMED'?'NOT_INVOICED':'PAID';
 const billing=raw.billing_json?JSON.parse(raw.billing_json):{status:'UNSETTLED',billingOn:'',stale:false};
 return {bookingId:String(raw.id),reference:String(raw.reference),orderKey:String(raw.order_key),orderReference:raw.order_reference??'',productId:String(raw.product_id),productTitle:String(raw.product_title),agencyId:raw.agency_id??'',agencyName:raw.agency_name??'업체 연결 없는 예약',accountCode:raw.account_code??'',operatorId:raw.operator_id??'',operatorName:raw.operator_name??'',category:raw.category??'',region:raw.region??'',status:String(raw.status),serviceDate:String(raw.service_date),createdAt,bookedDay:createdAt===0?'':new Date(createdAt+9*3600000).toISOString().slice(0,10),unknownBookedTime:createdAt===0,quantity:integer(raw.quantity,'수량',true),travelers:integer(raw.travelers,'기록 인원',true),unknownQuantity:!!raw.unknown_quantity,unknownClassification:!!raw.unknown_classification,currentChargeKrw:charge,chargeAdjustmentKrw:adjustment,receiptsKrw:receipts,refundsKrw:refunds,netReceivedKrw:net,dueKrw:Math.max(0,exactAdd(charge,-net)),refundDueKrw:Math.max(0,exactAdd(net,-charge)),supplierCostKrw:cost,projectedCostKrw:projected,supplierCashKrw:integer(raw.supplier_cash,'공급사 순현금'),operatingIncomeKrw:opIncome,operatingCostKrw:opCost,operatingNetKrw:operatingNet,otherCashInKrw:cashIn,otherCashOutKrw:cashOut,otherCashNetKrw:exactAdd(cashIn,-cashOut),purchaseOrders:integer(raw.purchase_count,'공급사 발주 수',true),pendingPurchaseOrders:integer(raw.pending_count,'공급사 미검토 수',true),unknownPaymentTimeEntries:integer(raw.unknown_payment_time,'처리 시각 미기록 수',true),financialReview:financeReview,costReady,reviewed,paymentStatus,agentBillingStatus:billing.status,agentBillingOn:billing.billingOn,agentBillingStale:!!billing.stale,grossMarginKrw:gross,contributionKrw:contribution,grossSalePercent:gross===null?null:exactPercent(gross,charge),grossCostPercent:gross===null?null:exactPercent(gross,cost),contributionSalePercent:contribution===null?null:exactPercent(contribution,charge),contributionCostPercent:contribution===null?null:exactPercent(contribution,cost)};
}
export type FinancialStatRow=ReturnType<typeof financialRow>;
export function financialMatches(r:FinancialStatRow,f:FinancialFilters){
 if(f.paymentStatus!=='ANY'&&r.paymentStatus!==f.paymentStatus||f.financialReview==='REQUIRED'&&!r.financialReview||f.financialReview==='CLEAR'&&r.financialReview||f.costReview==='READY'&&!r.costReady||f.costReview==='NOT_READY'&&r.costReady)return false;
 if(f.agentBilling==='STALE'&&!r.agentBillingStale||['SETTLED','UNSETTLED'].includes(f.agentBilling)&&r.agentBillingStatus!==f.agentBilling)return false;
 const profit=f.profitBasis==='GROSS'?r.grossMarginKrw:r.contributionKrw;
 if(f.profitSign!=='ANY'&&(profit===null||(f.profitSign==='LOSS'?profit>=0:profit<0)))return false;
 if((f.saleProfitOp||f.costProfitOp)&&profit===null)return false;
 return matchesFinancialRatio(profit??0,r.currentChargeKrw,f.saleProfitOp,f.saleProfitValue)&&matchesFinancialRatio(profit??0,r.supplierCostKrw,f.costProfitOp,f.costProfitValue);
}
export const financialSumKeys=['bookings','quantity','travelers','unknownQuantityBookings','unknownClassificationBookings','unknownBookedTimeBookings','currentChargeKrw','chargeAdjustmentKrw','receiptsKrw','refundsKrw','netReceivedKrw','dueKrw','refundDueKrw','supplierCostKrw','projectedCostKrw','supplierCashKrw','operatingIncomeKrw','operatingCostKrw','operatingNetKrw','otherCashInKrw','otherCashOutKrw','otherCashNetKrw','purchaseOrders','pendingPurchaseOrders','reviewedBookings','financialReviewBookings','costReviewBookings','unknownPaymentTimeEntries','reviewedChargeKrw','reviewedSupplierCostKrw','reviewedOperatingNetKrw','reviewedGrossMarginKrw','reviewedContributionKrw','reviewedLossBookings'] as const;
type MetricKey=typeof financialSumKeys[number];
type Bucket={values:Record<MetricKey,bigint>;orders:Set<string>};
const bucket=():Bucket=>({values:Object.fromEntries(financialSumKeys.map(k=>[k,BigInt(0)])) as Record<MetricKey,bigint>,orders:new Set()});
function addRow(b:Bucket,r:FinancialStatRow,f:FinancialFilters){
 const extras:any={bookings:1,unknownQuantityBookings:r.unknownQuantity?1:0,unknownClassificationBookings:r.unknownClassification?1:0,unknownBookedTimeBookings:r.unknownBookedTime?1:0,reviewedBookings:r.reviewed?1:0,financialReviewBookings:r.financialReview?1:0,costReviewBookings:r.costReady?0:1,reviewedChargeKrw:r.reviewed?r.currentChargeKrw:0,reviewedSupplierCostKrw:r.reviewed?r.supplierCostKrw:0,reviewedOperatingNetKrw:r.reviewed?r.operatingNetKrw:0,reviewedGrossMarginKrw:r.grossMarginKrw??0,reviewedContributionKrw:r.contributionKrw??0,reviewedLossBookings:(f.profitBasis==='GROSS'?r.grossMarginKrw:r.contributionKrw)!<0?1:0};
 for(const key of financialSumKeys)b.values[key]+=BigInt(key in extras?extras[key]:(r as any)[key]);b.orders.add(r.orderKey);
}
function finish(b:Bucket,f:FinancialFilters){
 const v=Object.fromEntries(financialSumKeys.map(k=>[k,safeNumber(b.values[k])])) as Record<MetricKey,number>,allReviewed=v.reviewedBookings===v.bookings,profit=f.profitBasis==='GROSS'?v.reviewedGrossMarginKrw:v.reviewedContributionKrw;
 return {...v,orders:b.orders.size,unreviewedBookings:v.bookings-v.reviewedBookings,fullGrossMarginKrw:allReviewed?v.reviewedGrossMarginKrw:null,fullContributionKrw:allReviewed?v.reviewedContributionKrw:null,reviewedSaleProfitPercent:exactPercent(profit,v.reviewedChargeKrw),reviewedCostProfitPercent:exactPercent(profit,v.reviewedSupplierCostKrw),fullSaleProfitPercent:allReviewed?exactPercent(profit,v.reviewedChargeKrw):null,fullCostProfitPercent:allReviewed?exactPercent(profit,v.reviewedSupplierCostKrw):null};
}
const publicRow=(r:FinancialStatRow)=>{const{orderKey,...rest}=r;return rest};
export function buildFinancialStatistics(rawRows:any[],parsed:ReturnType<typeof parseFinancialFilters>,asOf:number){
 const{filters:f,range,page,groupPage}=parsed,rows=rawRows.map(financialRow).filter(r=>financialMatches(r,f)),total=bucket(),dayMap=new Map(range.days.map(day=>[day,bucket()])),groups=new Map<string,{label:string;latest:string;bucket:Bucket}>();
 for(const r of rows){
  const day=f.basis==='SERVICE'?r.serviceDate:r.bookedDay||'접수 시각 미기록';if(f.rangeMode==='ALL'&&!dayMap.has(day))dayMap.set(day,bucket());if(!dayMap.has(day))fail('조회 날짜와 원장 집계 범위가 일치하지 않습니다.',503);
  addRow(total,r,f);addRow(dayMap.get(day)!,r,f);
  const [id,label]=f.groupBy==='PRODUCT'?['product:'+r.productId,r.productTitle]:f.groupBy==='AGENCY'?['agency:'+r.agencyId,r.agencyName]:f.groupBy==='OP'?['operator:'+r.operatorId,r.operatorName||'담당 OP 미배정']:f.groupBy==='SERVICE_DAY'?['service:'+r.serviceDate,r.serviceDate]:['booked:'+r.bookedDay,r.bookedDay||'접수 시각 미기록'],latest=String(r.createdAt).padStart(16,'0')+r.bookingId;
  let g=groups.get(id);if(!g){g={label,latest,bucket:bucket()};groups.set(id,g)}else if(latest>g.latest){g.label=label;g.latest=latest}addRow(g.bucket,r,f);
 }
 const totals=finish(total,f),days=[...dayMap.keys()].sort().map(date=>({date,...finish(dayMap.get(date)!,f)})),allGroups=[...groups].map(([id,g])=>({id,label:g.label,...finish(g.bucket,f)})).sort((a,b)=>a.label.localeCompare(b.label,'ko')||a.id.localeCompare(b.id));
 for(const key of financialSumKeys){const sum=(values:any[])=>values.reduce((n,v)=>n+BigInt(v[key]),BigInt(0));if(sum(days)!==BigInt(totals[key])||sum(allGroups)!==BigInt(totals[key]))fail('전체·일자·그룹 합계가 일치하지 않습니다.',503)}
 const value=(r:FinancialStatRow)=>f.sortBy==='SERVICE'?r.serviceDate:f.sortBy==='BOOKED'?r.createdAt:f.sortBy==='CHARGE'?r.currentChargeKrw:f.sortBy==='GROSS'?r.grossMarginKrw:r.contributionKrw;
 rows.sort((a,b)=>{const x=value(a),y=value(b);if(x===null&&y!==null)return 1;if(y===null&&x!==null)return -1;const comparison=x===y?0:x!<y!?-1:1;return comparison*(f.sortDir==='ASC'?1:-1)||b.createdAt-a.createdAt||a.bookingId.localeCompare(b.bookingId)});
 return {report:{asOf,currency:'KRW',filters:f,primaryRange:{mode:f.rangeMode,basis:f.basis,from:range.from,to:range.to},candidateCount:rawRows.length,candidateLimit:10000,total:rows.length,page,pageSize:50,groupPage,groupPageSize:100,groupCount:allGroups.length,totals,days,groups:allGroups.slice((groupPage-1)*100,groupPage*100),rows:rows.slice((page-1)*50,page*50).map(publicRow),definitions:{money:'예약·청구·고정 환율로 기록한 원화. 기간 내 현금흐름이나 현재 시세 재평가가 아닌 조회 시점 전체 원장',dates:'기본 날짜는 이용일 또는 한국 접수일. 추가 입금/재무 등록일 조건은 해당 이벤트가 있는 예약을 고르며 금액 자체를 그 이벤트 기간으로 잘라 합산하지 않음',orders:'JT 한 건은 예약1건. 같은 JO는 기간 내 고유 주문1건. 일자/그룹 고유 주문 수는 서로 합산하지 않음',receipts:'settlement_entries의 유효 입금/환급을 한 번만 합산. Agent 분류 입금의 연결 행을 다시 더하지 않음',profit:'현재 예약 버전의 고객 재무와 공급사 전체 원가 검토가 유효할 때만 이익 확정. 미검토가 있으면 전체 이익은 미확정(null), 검토 완료분은 별도 합계',supplier:'공급사 조건에 맞는 발주가 있는 예약 전체의 금액. 한 예약의 매출을 공급사별로 배분한 값이 아니며 공급사별 재조회 합계는 더하지 않음',ratios:'이익/매출 또는 이익/양의 원가. 0 분모는 미정, 소수 둘째 자리 반올림. 이익률 필터는 반올림 전 정수 비율로 비교',history:'과거 이용/접수일을 선택해도 현재 원장 결과를 조회. 과거 특정 시점의 회계 복원이나 원본 보관 DB와의 대사는 별도'}} ,allRows:rows.map(publicRow),allGroups};
}
