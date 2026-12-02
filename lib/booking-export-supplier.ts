import {env} from 'cloudflare:workers';
import {AppError} from './booking-logic';
import {supplierPublishedOrder} from './external-access-core';
import {minorText} from './procurement-types';
import {exportConditions,type ExportFilters,type ExportTemplate} from './booking-export-core';
import type {AuthorizationGuard} from './authorization-transaction';

export type SupplierExportToken={id:string;revision:number;bookingId:string;bookingVersion:number;bookingStatus:string;supplierRevision:number;resourceId:string;resourceRevision:number};
export const supplierExportSourceError=()=>new AppError('EXPORT_SOURCE_CHANGED',409);
const currentSql="p.status<>'DRAFT' AND p.booking_version=b.status_version AND (b.status IN ('REQUESTED','CONFIRMED') OR p.status IN ('DECLINED','CANCELLED')) AND s.status='ACTIVE' AND r.status='ACTIVE' AND EXISTS(SELECT 1 FROM supplier_resource_links l WHERE l.resource_id=p.resource_id AND l.product_id=b.product_id AND l.option_id=COALESCE(json_extract(b.snapshot,'$.selection.optionId'),''))";
const joins=' FROM purchase_orders p JOIN bookings b ON b.id=p.booking_id JOIN suppliers s ON s.id=p.supplier_id JOIN supplier_resources r ON r.id=p.resource_id AND r.supplier_id=p.supplier_id ';
/** Every application change to these records increments its revision/version. Links are checked live. */
export function supplierExportGuard(t:ExportTemplate,tokens:SupplierExportToken[]=[]):AuthorizationGuard{
 return {sql:"EXISTS(SELECT 1 FROM suppliers WHERE id=? AND status='ACTIVE') AND NOT EXISTS(SELECT 1 FROM json_each(?) token WHERE NOT EXISTS(SELECT 1"+joins+" WHERE p.id=json_extract(token.value,'$.id') AND p.revision=json_extract(token.value,'$.revision') AND p.supplier_id=? AND b.id=json_extract(token.value,'$.bookingId') AND b.status_version=json_extract(token.value,'$.bookingVersion') AND b.status=json_extract(token.value,'$.bookingStatus') AND s.revision=json_extract(token.value,'$.supplierRevision') AND r.id=json_extract(token.value,'$.resourceId') AND r.revision=json_extract(token.value,'$.resourceRevision') AND "+currentSql+'))',args:[t.supplierId,JSON.stringify(tokens),t.supplierId]};
}
export async function assertSupplierExportSource(t:ExportTemplate,tokens:SupplierExportToken[]=[]){const g=supplierExportGuard(t,tokens),r=await env.DB!.prepare('SELECT CASE WHEN '+g.sql+' THEN 1 ELSE 0 END AS valid').bind(...g.args).first<any>();if(r?.valid!==1)throw supplierExportSourceError();}
export async function supplierExportCandidates(t:ExportTemplate,f:ExportFilters,project=false){
 const w=exportConditions(f),rows=(await env.DB!.prepare("SELECT b.id,b.reference,b.status_version,b.product_id,b.product_title,b.service_date,b.status,b.travelers,json_object('quantity',json_extract(b.snapshot,'$.quantity'),'selection',json_extract(b.snapshot,'$.selection'),'timezone',json_extract(b.snapshot,'$.timezone'),'bookingAnswers',json_object('pickup',json_extract(b.snapshot,'$.bookingAnswers.pickup'))) AS snapshot,p.id AS po_id,p.code AS po_code,p.revision AS po_revision,p.status AS po_status,p.booking_version,p.currency AS po_currency,p.cost_minor,p.charge_minor,p.due_on,p.document AS po_document,s.name AS supplier_name,s.revision AS supplier_revision,r.id AS resource_id,r.revision AS resource_revision,CASE WHEN "+currentSql+' THEN 1 ELSE 0 END AS current_source'+joins.replace(' JOIN suppliers',' LEFT JOIN suppliers').replace(' JOIN supplier_resources',' LEFT JOIN supplier_resources')+' LEFT JOIN booking_fulfillments fs ON fs.booking_id=b.id WHERE p.supplier_id=? AND p.status<>\'DRAFT\' AND '+w.sql+' ORDER BY b.created_at DESC,b.id,p.id LIMIT 2001').bind(t.supplierId,...w.args).all<any>()).results;
 if(rows.length>2000)throw new AppError('내보내기는 최대 2,000건입니다. 검색 조건을 줄여 주세요.',413);
 const reviewCount=rows.filter(r=>!r.current_source).length,tokens:SupplierExportToken[]=rows.map(r=>({id:r.po_id,revision:r.po_revision,bookingId:r.id,bookingVersion:r.status_version,bookingStatus:r.status,supplierRevision:r.supplier_revision,resourceId:r.resource_id,resourceRevision:r.resource_revision}));
 const source=project&&!reviewCount?rows.map(r=>{
  const p={id:r.po_id,code:r.po_code,status:r.po_status,supplier_id:t.supplierId,resource_id:r.resource_id,currency:r.po_currency,cost_minor:r.cost_minor,charge_minor:r.charge_minor,due_on:r.due_on,document:r.po_document},safe=supplierPublishedOrder(p,r);
  return {row:r,supplier:{purchaseCode:safe.code,purchaseStatus:safe.status,supplierName:r.supplier_name,resourceName:safe.resource.name,resourceSku:safe.resource.sku,purchaseCurrency:safe.commercial.currency,purchaseCost:minorText(safe.commercial.costMinor,safe.commercial.currency),purchaseCharge:minorText(safe.commercial.chargeMinor,safe.commercial.currency),purchaseDue:safe.commercial.dueOn}};
 }):[];
 return {rows,tokens,source,reviewCount,bookingCount:new Set(rows.map(r=>r.id)).size};
}
