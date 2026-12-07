import {AppError} from './booking-logic';
import type {Permission} from './permissions';
import {agentFinancialSnapshotSql,agentPaymentStatusSql} from './agent-finance-sql';
import {isBookingProductGroup,bookingProductTypeConditions} from './booking-product-type';
import {isProductType,productTypes} from './product-discovery';

export const bookingSearchTextKeys=['productName','packageName','optionName','agencyName','accountCode','partnerReference','contactName','travelerName','supplierName','supplierReference','purchaseCode','operatorName','marker','tagName'] as const;
export const bookingSearchIdKeys=['productId','packageId','optionId','agencyId','accountId','supplierId','operatorId'] as const;
export const bookingSearchDateKeys=['bookedFrom','bookedTo','serviceFrom','serviceTo'] as const;
export const bookingSearchEnumKeys=['referenceMatch','assignment','pendingParty','workflowReview','tagCoverage','paymentStatus','receiptMethod','billingStatus','billingReview'] as const;
export const bookingSearchKeys=[...bookingSearchDateKeys,...bookingSearchTextKeys,...bookingSearchIdKeys,...bookingSearchEnumKeys,'productGroup','productType'] as const;
export type BookingSearch=Partial<Record<typeof bookingSearchKeys[number],string>>;
const enums={referenceMatch:['CONTAINS','EXACT'],assignment:['ASSIGNED','UNASSIGNED'],pendingParty:['NONE','AGENT','SUPPLIER','OP','UNRECORDED'],workflowReview:['CURRENT','REVIEW'],tagCoverage:['RECORDED','UNRECORDED','UNTAGGED'],paymentStatus:['UNPAID','PARTIAL','PAID','REFUND_DUE','CANCELLED','NOT_INVOICED','REVIEW'],receiptMethod:['BANK','CARD','CASH','OTHER'],billingStatus:['UNSETTLED','SETTLED'],billingReview:['CURRENT','REVIEW','UNRECORDED']} as const;
export const validBookingSearchDate=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
const text=(v:unknown,max:number)=>{if(typeof v!=='string'||v.length>max||/[\u0000-\u001f\u007f]/.test(v))throw new AppError('BOOKING_FILTER_INPUT');return v.trim().normalize('NFC')};
// Inactive additions stay absent, preserving historical export serialization and replay keys.
export function bookingSearch(input:any):BookingSearch{
 if(!input||typeof input!=='object'||Array.isArray(input))throw new AppError('BOOKING_FILTER_INPUT');
 const result:BookingSearch={};
 for(const key of ['productGroup','productType'] as const){if(input[key]===undefined)continue;const value=text(input[key],40);if(!value)continue;if(key==='productGroup'?!isBookingProductGroup(value):!isProductType(value))throw new AppError('BOOKING_FILTER_INPUT');result[key]=value;}
 if(result.productGroup&&result.productType&&productTypes[result.productType as keyof typeof productTypes]!==result.productGroup)throw new AppError('BOOKING_FILTER_INPUT');
 for(const key of bookingSearchTextKeys){if(input[key]===undefined)continue;const value=text(input[key],key==='marker'?40:200);if(value)result[key]=value;}
 for(const key of bookingSearchIdKeys){if(input[key]===undefined)continue;const value=text(input[key],160);if(value){if(!/^[a-zA-Z0-9_-]+$/.test(value))throw new AppError('BOOKING_FILTER_INPUT');result[key]=value;}}
 for(const key of bookingSearchDateKeys){if(input[key]===undefined)continue;const value=text(input[key],10);if(value)result[key]=value;}
 for(const [from,to] of [['bookedFrom','bookedTo'],['serviceFrom','serviceTo']] as const){if(!!result[from]!==!!result[to]||result[from]&&(!validBookingSearchDate(result[from]!)||!validBookingSearchDate(result[to]!)||result[to]! < result[from]!))throw new AppError('BOOKING_FILTER_DATES');}
 for(const key of bookingSearchEnumKeys){if(input[key]===undefined)continue;const value=text(input[key],20);if(!value)continue;if(!(enums[key] as readonly string[]).includes(value))throw new AppError('BOOKING_FILTER_INPUT');if(key!=='referenceMatch'||value!=='CONTAINS')result[key]=value;}
 if(result.referenceMatch&&!result.partnerReference||result.assignment==='UNASSIGNED'&&(result.operatorId||result.operatorName)||result.tagName&&['UNRECORDED','UNTAGGED'].includes(result.tagCoverage??''))throw new AppError('BOOKING_FILTER_INPUT');
 return result;
}
export function bookingSearchPermissions(f:BookingSearch,exporting=false,partnerFinance=false):Permission[]{
 const required:Permission[]=[];
 if(f.supplierName||f.supplierId||f.supplierReference||f.purchaseCode)required.push('procurement.read');
 if(f.operatorName||f.operatorId||f.assignment||f.pendingParty||f.workflowReview||f.marker)required.push('operations.read');
 if(f.tagName||f.tagCoverage)required.push('catalog.read');
 if(exporting&&(f.contactName||f.travelerName))required.push('exports.personal');
 if(f.billingStatus||f.billingReview||(!partnerFinance||exporting)&&(f.paymentStatus||f.receiptMethod))required.push('finance.read');
 return required;
}
export function assertBookingSearchPermission(f:BookingSearch,can:(p:Permission)=>boolean,exporting=false,partnerFinance=false){if(!bookingSearchPermissions(f,exporting,partnerFinance).every(can))throw new AppError('BOOKING_FILTER_PERMISSION',403);}
const like=(s:string)=>'%'+s.replace(/[\\%_]/g,'\\$&')+'%';
export function bookingSearchConditions(f:BookingSearch){
 const clauses:string[]=[],args:any[]=[];
 const productType=bookingProductTypeConditions(f.productGroup,f.productType);clauses.push(...productType.sql);args.push(...productType.args);
 const add=(sql:string,...values:any[])=>{clauses.push(sql);args.push(...values)},contains=(sql:string,value?:string)=>{if(value)add(sql+" LIKE ? ESCAPE '\\'",like(value));};
 if(f.bookedFrom)add('b.created_at>=? AND b.created_at<?',Date.parse(f.bookedFrom+'T00:00:00+09:00'),Date.parse(f.bookedTo+'T00:00:00+09:00')+86400000);
 if(f.serviceFrom)add('b.service_date BETWEEN ? AND ?',f.serviceFrom,f.serviceTo);
 if(f.paymentStatus)add('('+agentPaymentStatusSql()+')=?',f.paymentStatus);
 if(f.receiptMethod)add("EXISTS(SELECT 1 FROM settlement_entries be WHERE be.booking_id=b.id AND be.type='RECEIPT' AND be.voided_at=0 AND be.method=?)",f.receiptMethod);
 if(f.billingStatus)add("COALESCE((SELECT status FROM billing_records WHERE target_kind='AGENT' AND target_id=b.id),'UNSETTLED')=?",f.billingStatus);
 if(f.billingReview==='UNRECORDED')add("NOT EXISTS(SELECT 1 FROM billing_records WHERE target_kind='AGENT' AND target_id=b.id)");
 else if(f.billingReview)add("EXISTS(SELECT 1 FROM billing_records br WHERE br.target_kind='AGENT' AND br.target_id=b.id AND br.financial_snapshot"+(f.billingReview==='CURRENT'?'=':'<>')+agentFinancialSnapshotSql('b.id')+')');
 for(const [key,column] of [['productId','product_id'],['agencyId','agency_id'],['accountId','agent_account_id']] as const)if(f[key])add('b.'+column+'=?',f[key]);
 for(const [key,path] of [['packageId','packageId'],['optionId','optionId']] as const)if(f[key])add("json_extract(b.snapshot,'$.selection."+path+"')=?",f[key]);
 contains('b.product_title',f.productName);contains("json_extract(b.snapshot,'$.selection.packageName')",f.packageName);contains("json_extract(b.snapshot,'$.selection.optionName')",f.optionName);contains('b.contact_name',f.contactName);
 if(f.partnerReference)f.referenceMatch==='EXACT'?add('b.partner_reference=?',f.partnerReference):contains('b.partner_reference',f.partnerReference);
 if(f.travelerName)add("EXISTS(SELECT 1 FROM json_each(b.snapshot,'$.bookingAnswers.travelers') bt WHERE json_extract(bt.value,'$.nameEn') LIKE ? ESCAPE '\\' OR json_extract(bt.value,'$.nameZh') LIKE ? ESCAPE '\\')",like(f.travelerName),like(f.travelerName));
 if(f.agencyName)add("EXISTS(SELECT 1 FROM partner_agencies ba WHERE ba.id=b.agency_id AND ba.name LIKE ? ESCAPE '\\')",like(f.agencyName));
 if(f.accountCode)add("EXISTS(SELECT 1 FROM partner_accounts bac WHERE bac.id=b.agent_account_id AND bac.code LIKE ? ESCAPE '\\')",like(f.accountCode));
 if(f.supplierId||f.supplierName||f.supplierReference||f.purchaseCode){
  const conditions=["bp.booking_id=b.id","bp.status<>'DRAFT'"],values:any[]=[];
  if(f.supplierId){conditions.push('bp.supplier_id=?');values.push(f.supplierId);}
  if(f.supplierName){conditions.push("EXISTS(SELECT 1 FROM suppliers bs WHERE bs.id=bp.supplier_id AND bs.name LIKE ? ESCAPE '\\')");values.push(like(f.supplierName));}
  if(f.supplierReference){conditions.push("json_extract(bp.document,'$.supplierReference') LIKE ? ESCAPE '\\'");values.push(like(f.supplierReference));}
  if(f.purchaseCode){conditions.push("bp.code LIKE ? ESCAPE '\\'");values.push(like(f.purchaseCode));}
  add('EXISTS(SELECT 1 FROM purchase_orders bp WHERE '+conditions.join(' AND ')+')',...values);
 }
 if(f.operatorId||f.operatorName||f.assignment||f.pendingParty||f.workflowReview||f.marker){
  const conditions=['bw.booking_id=b.id'],values:any[]=[];
  if(f.operatorId){conditions.push('bw.operator_id=?');values.push(f.operatorId);}
  if(f.operatorName){conditions.push("json_extract(bw.document,'$.operator.name') LIKE ? ESCAPE '\\'");values.push(like(f.operatorName));}
  if(f.assignment==='ASSIGNED')conditions.push("COALESCE(bw.operator_id,'')<>''");
  if(f.assignment==='UNASSIGNED')conditions.push("COALESCE(bw.operator_id,'')=''");
  if(f.pendingParty){conditions.push("COALESCE(json_extract(bw.document,'$.pendingParty'),'UNRECORDED')=?");values.push(f.pendingParty);}
  if(f.workflowReview==='CURRENT')conditions.push("json_extract(bw.document,'$.reviewedBookingVersion')=b.status_version");
  if(f.workflowReview==='REVIEW')conditions.push("COALESCE(json_extract(bw.document,'$.reviewedBookingVersion'),-1)<>b.status_version");
  if(f.marker){conditions.push("EXISTS(SELECT 1 FROM json_each(bw.document,'$.markers') bm WHERE bm.value=?)");values.push(f.marker);}
  // A missing workflow is explicitly unassigned / unrecorded / needing review.
  const missing=!f.operatorId&&!f.operatorName&&!f.marker&&f.assignment!=='ASSIGNED'&&(!f.pendingParty||f.pendingParty==='UNRECORDED')&&f.workflowReview!=='CURRENT';
  add('('+ (missing?'NOT EXISTS(SELECT 1 FROM booking_workflows bw WHERE bw.booking_id=b.id) OR ':'')+'EXISTS(SELECT 1 FROM booking_workflows bw WHERE '+conditions.join(' AND ')+'))',...values);
 }
 if(f.tagName||f.tagCoverage){
  const recorded="COALESCE(json_extract(bc.document,'$.coverage'),'UNRECORDED_LEGACY')<>'UNRECORDED_LEGACY'",current='bc.booking_id=b.id AND bc.booking_version=b.status_version';
  if(f.tagCoverage==='UNRECORDED')add('NOT EXISTS(SELECT 1 FROM booking_classifications bc WHERE '+current+' AND '+recorded+')');
  else{
   const conditions=[current,recorded],values:any[]=[];
   if(f.tagCoverage==='UNTAGGED')conditions.push("COALESCE(json_array_length(bc.document,'$.tags'),0)=0");
   if(f.tagName){conditions.push("EXISTS(SELECT 1 FROM json_each(bc.document,'$.tags') bt JOIN json_each(bt.value,'$.path') bn WHERE json_extract(bn.value,'$.name') LIKE ? ESCAPE '\\')");values.push(like(f.tagName));}
   add('EXISTS(SELECT 1 FROM booking_classifications bc WHERE '+conditions.join(' AND ')+')',...values);
  }
 }
 return{clauses,args};
}
