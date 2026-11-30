import {AppError} from './booking-logic';
import {serviceAreaExportHeading,serviceAreaDocumentFields} from './service-area-document';
import {isLocale,translateText,type Locale} from './i18n-data';
import type {Permission} from './permissions';
import {statusLabel} from './reservation-status';
import {fulfillmentLabels} from './fulfillment-types';

export const exportFields=[
 ['reference','예약번호'],['orderReference','주문번호'],['partnerReference','파트너 예약번호'],['version','예약 버전'],
 ['productId','상품 ID'],['product','상품명'],['package','패키지'],['option','옵션'],['slot','시간대'],['addOns','선택한 추가 옵션'],['serviceOrigin','운송 출발지'],['serviceDestination','운송 도착지'],['serviceRoute','운송 경로'],['serviceAreaFee','지역 추가요금'],['couponCode','쿠폰 코드'],['couponName','쿠폰 이름'],['couponDiscount','쿠폰 할인'],['beforeCoupon','쿠폰 적용 전'],['date','서비스 날짜'],
 ['status','예약 상태'],['outcome','서비스 이용 결과'],['travelers','실제 여행자 수'],['quantity','수량'],['adults','성인'],['children','아동'],['infants','유아'],
 ['agency','업체명'],['account','계정 코드'],['bookedAt','접수 시각 · 한국 시간'],['currency','통화'],['total','예약 금액'],
 ['contactName','담당자 이름'],['contactEmail','담당자 이메일'],['note','예약 메모'],['internalNote','내부 업무 메모']
] as const;
export type ExportField=typeof exportFields[number][0];
export type ExportColumn={field:ExportField;heading:string};
export type ExportTemplate={name:string;locale:Locale;columns:ExportColumn[];roleIds:string[];status:'ACTIVE'|'DISABLED'};
export type ExportFilters={q:string;status:string;fulfillment:string;from:string;to:string;basis:'SERVICE'|'BOOKED';bookingIds:string[]};
export const defaultExportTemplate:ExportTemplate={name:'JHT booking report',locale:'en',columns:['reference','product','package','option','slot','date','status','outcome','travelers','quantity'].map(field=>({field:field as ExportField,heading:''})),roleIds:[],status:'ACTIVE'};
export const fieldPermissions=(field:ExportField):Permission[]=>field==='internalNote'?['operations.read']:['contactName','contactEmail','note','serviceOrigin','serviceDestination'].includes(field)?['exports.personal']:['total','couponDiscount','beforeCoupon','serviceAreaFee'].includes(field)?['finance.read']:[];
export const templatePermissions=(t:ExportTemplate):Permission[]=>[...new Set<Permission>(['bookings.export',...t.columns.flatMap(c=>fieldPermissions(c.field))])];
const text=(v:unknown,n:number)=>{if(typeof v!=='string'||v.length>n||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v))throw new AppError('내보내기 입력 형식·길이를 확인해 주세요.');return v.trim().normalize('NFC')};
export function exportId(v:unknown){const s=text(v,160);if(!s||!/^[a-zA-Z0-9_-]+$/.test(s))throw new AppError('내보내기 ID를 확인해 주세요.');return s}
export function exportTemplate(input:any):ExportTemplate{
 if(!input||!isLocale(input.locale)||!['ACTIVE','DISABLED'].includes(input.status)||!Array.isArray(input.columns)||input.columns.length<1||input.columns.length>exportFields.length||!Array.isArray(input.roleIds)||input.roleIds.length>100)throw new AppError('내보내기 양식 설정을 확인해 주세요.');
 const name=text(input.name,100),columns=input.columns.map((c:any)=>{if(!c||!exportFields.some(([f])=>f===c.field))throw new AppError('허용된 내보내기 필드만 선택해 주세요.');return {field:c.field,heading:text(c.heading??'',80)}}),roleIds=input.roleIds.map(exportId);
 if(!name||new Set(columns.map((c:ExportColumn)=>c.field)).size!==columns.length||new Set(roleIds).size!==roleIds.length)throw new AppError('양식 이름·중복 필드·역할을 확인해 주세요.');
 return {name,columns,locale:input.locale,roleIds:[...roleIds].sort(),status:input.status};
}
const validDate=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
export function exportFilters(input:any):ExportFilters{
 if(!input||typeof input!=='object'||Array.isArray(input))throw new AppError('내보내기 검색 조건을 확인해 주세요.');
 const q=text(input.q??'',100),status=text(input.status??'',20),fulfillment=text(input.fulfillment??'',20),from=text(input.from??'',10),to=text(input.to??'',10),basis=input.basis??'SERVICE',bookingIds=input.bookingIds??[];
 if(status&&!['REQUESTED','CONFIRMED','REJECTED','CANCELLED'].includes(status)||fulfillment&&!['REVIEW','UNRECORDED','COMPLETED','NO_SHOW'].includes(fulfillment)||!['SERVICE','BOOKED'].includes(basis)||!!from!==!!to||from&&(!validDate(from)||!validDate(to)||to<from)||!Array.isArray(bookingIds)||bookingIds.length>200)throw new AppError('내보내기 검색 조건을 확인해 주세요.');
 const ids=bookingIds.map(exportId);if(new Set(ids).size!==ids.length)throw new AppError('중복 예약 ID를 확인해 주세요.');return {q,status,fulfillment,from,to,basis,bookingIds:[...ids].sort()};
}
export function exportConditions(f:ExportFilters){
 const clauses=['1=1'],args:any[]=[];const add=(sql:string,...a:any[])=>{clauses.push(sql);args.push(...a)};
 if(f.q){const like='%'+f.q.replace(/[\\%_]/g,'\\$&')+'%';add("(b.reference LIKE ? ESCAPE '\\' OR b.product_title LIKE ? ESCAPE '\\' OR b.contact_name LIKE ? ESCAPE '\\' OR b.partner_reference LIKE ? ESCAPE '\\' OR json_extract(b.snapshot,'$.selection.packageName') LIKE ? ESCAPE '\\' OR json_extract(b.snapshot,'$.selection.optionName') LIKE ? ESCAPE '\\' OR json_extract(b.snapshot,'$.selection.slotName') LIKE ? ESCAPE '\\')",...Array(7).fill(like));}
 if(f.status)add('b.status=?',f.status);
 if(f.fulfillment==='REVIEW')add("fs.state IN ('COMPLETED','NO_SHOW') AND (fs.booking_version<>b.status_version OR b.status<>'CONFIRMED')");else if(f.fulfillment){add("COALESCE(fs.state,'UNRECORDED')=?",f.fulfillment);if(f.fulfillment==='UNRECORDED')add("b.status='CONFIRMED'");}
 if(f.from)add(f.basis==='SERVICE'?'b.service_date BETWEEN ? AND ?':'b.created_at>=? AND b.created_at<?',...(f.basis==='SERVICE'?[f.from,f.to]:[Date.parse(f.from+'T00:00:00+09:00'),Date.parse(f.to+'T00:00:00+09:00')+86400000]));
 if(f.bookingIds.length)add('b.id IN(SELECT value FROM json_each(?))',JSON.stringify(f.bookingIds));return {sql:clauses.join(' AND '),args};
}
export function exportHeading(column:ExportColumn,locale:Locale){return column.heading||serviceAreaExportHeading(column.field,locale)||translateText(exportFields.find(([f])=>f===column.field)![1],locale)}
export function projectExport(row:any,t:ExportTemplate){
 const s=JSON.parse(row.snapshot),sel=s.selection??{},p=s.product??{},areaRows=serviceAreaDocumentFields(s,t.locale);
 const source:Record<ExportField,string|number>={serviceOrigin:areaRows[0]?.[1]??'',serviceDestination:areaRows[1]?.[1]??'',serviceRoute:s.serviceArea?.route?.name?.[t.locale]??'',serviceAreaFee:s.serviceArea?.feeKrw??0,reference:row.reference,orderReference:row.order_reference??'',partnerReference:row.partner_reference,version:row.status_version,productId:row.product_id,product:row.product_title,package:sel.packageName??'',option:sel.optionName??'',couponCode:s.coupon?.code??'',couponName:s.coupon?.names?.[t.locale]??s.coupon?.name??'',couponDiscount:s.coupon?.discountKrw??0,beforeCoupon:s.coupon?.beforeKrw??row.total,addOns:(s.addOns??[]).map((a:any)=>(a.names?.[t.locale]??a.name)+' × '+a.quantity).join('\n'),slot:[sel.slotName,sel.start,sel.end].filter(Boolean).join(' · '),date:row.service_date,status:translateText(statusLabel(row.status),t.locale),outcome:translateText(fulfillmentLabels[(row.fulfillment_state??'UNRECORDED') as keyof typeof fulfillmentLabels],t.locale),travelers:row.travelers,quantity:s.quantity??'',adults:sel.adults??'',children:sel.children??'',infants:sel.infants??'',agency:row.agency_name??'',account:row.account_code??'',bookedAt:row.created_at?new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',dateStyle:'short',timeStyle:'medium'}).format(row.created_at):'',currency:row.currency,total:row.total,contactName:row.contact_name,contactEmail:row.contact_email,note:row.note,internalNote:row.workflow_document?JSON.parse(row.workflow_document).note??'':''};
 return t.columns.map(c=>{const v=source[c.field];if(typeof v==='number'&&!Number.isSafeInteger(v))throw new AppError('내보내기 금액·수량의 정수 범위를 확인해 주세요.',413);if(String(v??'').length>30000)throw new AppError('내보내기 셀이 너무 깁니다.',413);return v??''});
}
export const exportCsv=(rows:(string|number)[][])=>'\uFEFF'+rows.map(row=>row.map(v=>{let s=String(v);if(/^[\s\uFEFF]*[=+\-@]/u.test(s)||/^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}).join(',')).join('\r\n');

// Minimal OOXML workbook. Explicit inline strings cannot become formulas or links.
const enc=new TextEncoder(),xml=(v:unknown)=>String(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\uFFFE\uFFFF]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;');
const crc=(a:Uint8Array)=>{let c=0xffffffff;for(const b of a){c^=b;for(let i=0;i<8;i++)c=c&1?(c>>>1)^0xedb88320:c>>>1}return(c^0xffffffff)>>>0};
const concat=(a:Uint8Array[])=>{const out=new Uint8Array(a.reduce((n,b)=>n+b.length,0));let i=0;for(const b of a){out.set(b,i);i+=b.length}return out};
function zip(files:Record<string,string>){const local:Uint8Array[]=[],central:Uint8Array[]=[];let offset=0;for(const[name,value]of Object.entries(files)){const n=enc.encode(name),b=enc.encode(value),sum=crc(b),h=new Uint8Array(30+n.length),v=new DataView(h.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,33,true);v.setUint32(14,sum,true);v.setUint32(18,b.length,true);v.setUint32(22,b.length,true);v.setUint16(26,n.length,true);h.set(n,30);const c=new Uint8Array(46+n.length),d=new DataView(c.buffer);d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);d.setUint16(6,20,true);d.setUint16(8,0x800,true);d.setUint16(14,33,true);d.setUint32(16,sum,true);d.setUint32(20,b.length,true);d.setUint32(24,b.length,true);d.setUint16(28,n.length,true);d.setUint32(42,offset,true);c.set(n,46);local.push(h,b);central.push(c);offset+=h.length+b.length}const size=central.reduce((n,b)=>n+b.length,0),end=new Uint8Array(22),d=new DataView(end.buffer);d.setUint32(0,0x06054b50,true);d.setUint16(8,central.length,true);d.setUint16(10,central.length,true);d.setUint32(12,size,true);d.setUint32(16,offset,true);return concat([...local,...central,end])}
export function exportXlsx(rows:(string|number)[][]){
 const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',sheet='<worksheet xmlns="'+ns+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetData>'+rows.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((v,j)=>{let col='',n=j+1;while(n){n--;col=String.fromCharCode(65+n%26)+col;n=Math.floor(n/26)}const ref=col+(i+1);return typeof v==='number'?'<c r="'+ref+'"><v>'+v+'</v></c>':'<c r="'+ref+'" t="inlineStr"><is><t xml:space="preserve">'+xml(v)+'</t></is></c>'}).join('')+'</row>').join('')+'</sheetData></worksheet>';
 return zip({'[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>','_rels/.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>','xl/workbook.xml':'<workbook xmlns="'+ns+'" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Bookings" sheetId="1" r:id="rId1"/></sheets></workbook>','xl/_rels/workbook.xml.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>','xl/worksheets/sheet1.xml':sheet});
}
