import {normalizePackageOperations} from './package-operations';
import {AppError} from './booking-logic';
import {findProduct,revision} from './commerce';
import {permits,type StaffAccess} from './staff-access';
import {actionPermissions} from './permissions';
import {normalizeBookingRules,productTimezone} from './product-rules';
import {normalizeBookingRequirements} from './booking-requirements';
export async function authorizeStaffAction(access:StaffAccess,action:string,method:string,input:any){
 if(access.root)return;for(const p of actionPermissions(action,method,input))if(!permits(access,p))throw new AppError('이 작업을 수행할 직원 권한이 없습니다.',403);
 if(!actionPermissions(action,method,input).length&&!['affiliate-own-finance','affiliate-referral','affiliate-invitation','affiliate-me','booking-supplier-tickets','booking-tickets','ticket-document-download','ticket-document-generate','fulfillment','financial-notes','financial-note-download','agent-vouchers','agent-voucher-download','document-download','partner-account','partner-team','settlements','settlements-csv','settlement-detail','booking-detail','partner-cancellation','partner-change','cart','order-quote','orders-post','orders-get','order-detail','order-document-download','bookings-get','partner-apply','partner-accept','quote','bookings-post','handoff','chat'].includes(action))throw new AppError('등록되지 않은 작업 권한입니다.',403);
 if(action==='selling'&&method==='POST'&&input?.op==='save-model'&&!permits(access,'suppliers.read')&&input.model?.packages?.some((p:any)=>['PRELOADED','PER_ORDER'].includes(p.operations?.voucherSource))){const old=await findProduct(String(input.productId??''),true),refs=(model:any)=>(model?.packages??[]).filter((p:any)=>['PRELOADED','PER_ORDER'].includes(p.operations?.voucherSource)).map((p:any)=>({id:p.id,templateId:p.operations.supplierTemplateId,resourceId:p.operations.supplierResourceId})).sort((a:any,b:any)=>a.id.localeCompare(b.id));if(JSON.stringify(refs(old.sellingModel))!==JSON.stringify(refs(input.model)))throw new AppError('공급사 티켓 연결에는 공급사 조회 권한이 필요합니다.',403);}
 if(action==='selling'&&method==='POST'&&input?.op==='save-model'&&!permits(access,'packages.operations')){const old=await findProduct(String(input.productId??''),true),policies=(model:any)=>(model?.packages??[]).filter((p:any)=>p.operations!==undefined&&p.operations!==null).map((p:any)=>({id:p.id,operations:normalizePackageOperations(p.operations)})).sort((a:any,b:any)=>a.id.localeCompare(b.id));if(JSON.stringify(policies(old.sellingModel))!==JSON.stringify(policies(input.model)))throw new AppError('패키지 확정·검표·픽업 운영 조건 설정 권한이 필요합니다.',403);}
 if(action==='commerce'&&method==='POST'&&input?.op==='save-product'){
  // Validate the submitted global revision before reading protected fields.
  // Every subsequent write uses that same monotonic revision in its SQL CAS.
  if(input.revision!==await revision())throw new AppError('상품 조건이 변경되었습니다. 새로고침해 주세요.',409);
  if(!permits(access,'suppliers.read')&&input.product?.sellingModel?.packages?.some((p:any)=>['PRELOADED','PER_ORDER'].includes(p.operations?.voucherSource)))throw new AppError('공급사 티켓 연결에는 공급사 조회 권한이 필요합니다.',403);
  const p=input.product??{};if(!permits(access,'packages.operations')&&p.sellingModel?.packages?.some((p:any)=>p.operations))throw new AppError('패키지 운영 조건 설정 권한이 필요합니다.',403);const old=p.id?await findProduct(p.id,true).catch((e:any)=>{if(e?.status===404)return null;throw e}):null;
  const rules=normalizeBookingRules(p.bookingRules??old?.bookingRules),oldRules=normalizeBookingRules(old?.bookingRules);
  if(!permits(access,'inventory.write')&&JSON.stringify(normalizeBookingRequirements(p.bookingRequirements??old?.bookingRequirements))!==JSON.stringify(normalizeBookingRequirements(old?.bookingRequirements)))throw new AppError('예약 입력 항목 편집 권한이 필요합니다.',403);
  if(!permits(access,'inventory.write')&&(productTimezone(p.timezone??old?.timezone)!==productTimezone(old?.timezone)||JSON.stringify(rules.cutoff)!==JSON.stringify(oldRules.cutoff)))throw new AppError('운영 시간대·예약 마감 편집 권한이 필요합니다.',403);
  if(!permits(access,'pricing.write')&&JSON.stringify(rules.cancellation)!==JSON.stringify(oldRules.cancellation))throw new AppError('취소료 정책 편집 권한이 필요합니다.',403);
  if(!old&&p.sellingModel?.pools?.length&&p.sellingModel?.packages?.length&&(!permits(access,'pricing.write')||!permits(access,'inventory.write')))throw new AppError('패키지 요금·공유 재고 초기화 권한이 필요합니다.',403);
  if(!permits(access,'catalog.publish')&&p.status!==(old?.status??'DRAFT'))throw new AppError('상품 공개·판매 중지 권한이 필요합니다.',403);
  if(!permits(access,'pricing.write')&&(p.price!==(old?.price??null)||(p.currency??'KRW')!==(old?.currency??'KRW')||p.unit!==(old?.unit??'PERSON')))throw new AppError('가격·통화·요금 단위 편집 권한이 필요합니다.',403);
 }
}
