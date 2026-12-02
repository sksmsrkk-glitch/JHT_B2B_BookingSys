import {ticketCategories,snapshotTicketCounts} from './package-operations';
import {AppError} from './booking-logic';
import {localInstant,productTimezone} from './product-rules';
import type {SupplierTicketInput,SupplierTicketUnit} from './supplier-ticket-types';
import {parseCsv} from './migration-csv';
export function stText(v:any,max:number,label:string,required=true){if(typeof v!=='string'||v.length>max||/[\u0000-\u001f\u007f]/.test(v))throw new AppError(label+' 형식·길이를 확인해 주세요.');const s=v.trim().normalize('NFC');if(required&&!s)throw new AppError(label+' 항목을 입력해 주세요.');return s;}
export function stId(v:any){const s=stText(v,80,'ID');if(!/^[a-zA-Z0-9_-]+$/.test(s))throw new AppError('ID 형식을 확인해 주세요.');return s;}
export function stRevision(v:any){if(!Number.isSafeInteger(v)||v<0)throw new AppError('최신 개정을 확인해 주세요.');return v as number;}
export function stDate(v:any){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v+'T00:00:00Z'))||new Date(v+'T00:00:00Z').toISOString().slice(0,10)!==v)throw new AppError('유효한 날짜를 입력해 주세요.');return v;}
export function supplierTicketWindow(from:any,until:any,zone:any){from=stDate(from);until=stDate(until);if(from>until)throw new AppError('티켓 유효기간 순서를 확인해 주세요.');const timezone=productTimezone(zone);return {from,until,timezone,validFrom:localInstant(from,'00:00',timezone),validUntil:localInstant(until,'24:00',timezone)};}
export function supplierTicketRows(v:any,unit:SupplierTicketUnit):SupplierTicketInput[]{if(!Array.isArray(v)||v.length<1||v.length>500)throw new AppError('한 번에 공급사 티켓 1~500장을 등록해 주세요.');const rows=v.map(r=>{if(!r||Object.keys(r).some(k=>!['code','category'].includes(k)))throw new AppError('티켓 열은 code, category만 허용합니다.');const code=supplierCodeValue(r.code);if(unit==='ORDER'?r.category!=='ORDER':!Object.hasOwn(ticketCategories,r.category))throw new AppError('템플릿 단위에 맞는 티켓 구분을 선택해 주세요.');return {code,category:r.category} as SupplierTicketInput;});if(new Set(rows.map(r=>r.code)).size!==rows.length)throw new AppError('업로드 안에 같은 공급사 코드가 있습니다.');return rows;}
// Codes are opaque credentials: preserve Unicode and case exactly; reject stray edge whitespace.
export function supplierCodeValue(v:any){if(typeof v!=='string'||!v||v.length>200||/[\u0000-\u001f\u007f]/.test(v)||v.trim()!==v)throw new AppError('공급사 코드의 길이·제어 문자·앞뒤 공백을 확인해 주세요.');return v}
export function parseSupplierTicketCsv(text:string,unit:SupplierTicketUnit){const csv=parseCsv(text);if(csv.headers.length!==2||!csv.headers.includes('code')||!csv.headers.includes('category'))throw new AppError('CSV 헤더는 code,category 두 열이어야 합니다.');return supplierTicketRows(csv.rows.map(r=>({code:r[csv.headers.indexOf('code')],category:r[csv.headers.indexOf('category')]})),unit)}
export function supplierRequiredCounts(unit:SupplierTicketUnit,snapshot:any,travelers:number){const counts=snapshotTicketCounts(snapshot,travelers);return unit==='ORDER'?{ORDER:1}:counts;}
