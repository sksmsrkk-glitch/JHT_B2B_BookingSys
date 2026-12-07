export const copyPermissions=['catalog.read','catalog.write','pricing.write','inventory.write','media.write','packages.operations'] as const;
export const templateCapturePermissions=[...copyPermissions,'catalog.templates.manage'] as const;
export const permissionLabels={
 'channels.read':'판매 채널·외부 SKU 연결 조회','channels.write':'판매 채널·외부 SKU 연결 관리',
 'references.read':'예약번호 규칙·할당 이력 조회','references.manage':'예약번호 규칙 변경',
 'catalog.templates.manage':'상품 템플릿 등록·버전·상태 관리',
 'service-areas.read':'도시·서비스 지역·공항·경로 조회','service-areas.write':'서비스 지역·공항·경로·상품 연결 관리',
 'agreements.read':'약관 초안·게시 이력 조회','agreements.write':'약관 초안·언어·이미지 편집','agreements.publish':'약관 게시·활성·회수',
 'supplier-access.read':'공급사 계정·공개 발주 조회','supplier-access.manage':'공급사 역할·초대·접근 범위 관리','supplier-access.publish':'공급사 발주 공개·철회',
 'support.manage':'기술지원 접근 요청·회수',
 'quote-logs.read':'운송 견적 조회 이력 열람','quote-logs.manage':'운송 견적 이력 분류·결과 대조',
 'transfer.read':'운송 규칙 조회','transfer.write':'운송 규칙·SKU 연결 관리',
 'transfer.channels.read':'에이전트·차량 SKU 매핑 조회','transfer.channels.write':'에이전트·차량 SKU 매핑 관리',
 'resources.read':'차량·기사·가이드 자원 조회','resources.write':'차량·기사·가이드 자원·가용 시간 관리',
 'exceptions.read':'예약 예외·판정 근거 조회',
 'welcome.read':'Welcome Board 양식·이력 조회','welcome.write':'Welcome Board 양식·로고 연결 편집','welcome.generate':'최신 예약·배정 Welcome Board 출력',
 'site.read':'사이트 콘텐츠·초안 조회','site.write':'사이트 콘텐츠·이미지 초안 편집','site.publish':'사이트 콘텐츠 발행·철회',
 'affiliates.read':'제휴자·수수료 그룹 조회','affiliates.write':'제휴자·추천·수수료 설정 관리',
 'coupons.read':'쿠폰 규칙·사용 한도 조회','coupons.write':'쿠폰 생성·범위·상태 관리','coupons.history':'고객별 쿠폰 사용 내역 조회',
 'addons.read':'추가 옵션·공급사 연결·원가 조회','addons.write':'추가 옵션·적용 패키지·요금·재고 관리',
 'agency-pricing.read':'업체별 가격 그룹·전용 요금 조회','agency-pricing.write':'업체 가격·멤버·일괄 요금 관리',
 'supplier-tickets.read':'공급사 티켓 배치·가용량 조회','supplier-tickets.write':'공급사 티켓 템플릿·입고 관리','supplier-tickets.codes.read':'공급사 원본 코드 조회','supplier-tickets.issue':'확정 예약에 공급사 티켓 배정','supplier-tickets.correct':'공급사 티켓 회수·폐기·재사용 검토',
 'packages.operations':'패키지 확정·검표·픽업 운영 조건 설정','tickets.read':'발행 티켓·검표 이력 조회','tickets.codes.read':'티켓 원본 코드 조회','tickets.verify':'티켓 수량 검표','tickets.correct':'검표 기록 정정','tickets.issue':'기존 티켓 무효화·재발행',
 'bookings.export':'예약 검색 결과 CSV·Excel 내보내기','exports.manage':'예약 내보내기 양식 관리','exports.personal':'연락처·예약 메모 내보내기','exports.audit':'다른 직원의 예약 내보내기 작업·파일 조회',
 'bookings.fulfill':'서비스 완료·No Show 기록',
 'bookings.fulfillment.correct':'이용 결과 정정·되돌림',
 'statistics.financial.read':'원가 포함 재무 통계·CSV 조회',
 'statistics.read':'예약·수량·인원 통계 조회',
 'operations.read':'예약 운영 업무함·내부 메모 조회','operations.write':'담당 OP·업무 메모·표식·기한 편집',
 'bookings.amend':'예약 변경 견적·검토',
 'bookings.read':'전체 예약 조회','bookings.create':'내부 예약 접수','bookings.confirm':'예약 확정','bookings.cancel':'예약 반려·취소',
 'documents.read':'예약 문서 조회','documents.generate':'예약 문서 재발급','documents.send':'예약 문서 이메일 발송','documents.settings':'발행사·문서 설정',
 'catalog.read':'비공개 상품 조회','catalog.write':'상품 콘텐츠 편집','catalog.publish':'상품 공개·판매 중지','media.write':'상품 미디어 편집',
 'pricing.read':'일자 요금 조회','pricing.write':'요금 편집','inventory.read':'일자 재고 조회','inventory.write':'재고·Black-out 편집','promotions.read':'프로모션 조회','promotions.write':'프로모션 편집','fx.read':'환율 조회','fx.write':'환율 편집','audit.read':'상품 변경 이력 조회',
 'partners.manage':'여행사 가입·승인 관리','finance.read':'전체 정산 조회·내보내기','finance.write':'고객 청구 조정·재무 기록·정정',
 'dispatch.read':'예약 배정·현황 조회','dispatch.write':'개별·일괄 배정·날짜 메모 편집',
 'suppliers.read':'공급사·공급사 상품 조회','suppliers.write':'공급사·상품 SKU 연결 편집',
 'procurement.read':'공급사 발주·매입 원가 조회','procurement.write':'발주·공급사 응답·합의 원가 기록','payables.read':'공급사 채무·원장·마진 조회','payables.write':'공급사 지급·환급·원가 검토 기록',
 'inquiries.read':'파트너 문의 조회','settings.read':'연결 상태 조회','migrations.manage':'CSV 이전·원본·되돌림','staff.manage':'내부 직원·역할 관리'
} as const;
export type Permission=keyof typeof permissionLabels;
export const permissionKeys=Object.keys(permissionLabels) as Permission[];
export const permissionDependencies:Partial<Record<Permission,Permission[]>>={
 'channels.read':['catalog.read'],'channels.write':['channels.read'],
 'references.read':['settings.read'],'references.manage':['references.read'],
 'catalog.templates.manage':['catalog.read'],
 'service-areas.read':['catalog.read','pricing.read'],'service-areas.write':['service-areas.read','catalog.write','pricing.write','inventory.write'],
 'agreements.write':['agreements.read'],'agreements.publish':['agreements.write'],
 'supplier-access.read':['suppliers.read'],'supplier-access.manage':['supplier-access.read'],'supplier-access.publish':['supplier-access.read','procurement.write'],'support.manage':['settings.read'],
 'quote-logs.read':['bookings.read','pricing.read'],'quote-logs.manage':['quote-logs.read'],
 'transfer.read':['catalog.read','pricing.read'],'transfer.write':['transfer.read','catalog.write','pricing.write','inventory.write'],
 'transfer.channels.read':['transfer.read'],'transfer.channels.write':['transfer.channels.read'],
 'resources.read':['dispatch.read'],'resources.write':['resources.read'],
 'exceptions.read':['operations.read'],
 'welcome.write':['welcome.read'],'welcome.generate':['bookings.read','dispatch.read','documents.read'],
 'site.write':['site.read'],'site.publish':['site.read'],
 'affiliates.write':['affiliates.read'],
 'coupons.read':['catalog.read','pricing.read'],'coupons.write':['coupons.read'],'coupons.history':['coupons.read','bookings.read'],
 'agency-pricing.read':['catalog.read'],'agency-pricing.write':['agency-pricing.read'],
 'addons.read':['catalog.read','pricing.read','inventory.read'],'addons.write':['addons.read','catalog.write','pricing.write','inventory.write','suppliers.read'],
 'supplier-tickets.read':['suppliers.read','bookings.read'],'supplier-tickets.write':['supplier-tickets.read'],'supplier-tickets.codes.read':['supplier-tickets.read'],'supplier-tickets.issue':['supplier-tickets.read'],'supplier-tickets.correct':['supplier-tickets.read'],
 'packages.operations':['catalog.write','pricing.write','inventory.write'],'tickets.read':['bookings.read'],'tickets.codes.read':['tickets.read'],'tickets.verify':['tickets.read'],'tickets.correct':['tickets.verify'],'tickets.issue':['tickets.codes.read'],
 'bookings.export':['bookings.read'],'exports.manage':['bookings.export'],'exports.personal':['bookings.export'],'exports.audit':['bookings.export'],
 'bookings.fulfill':['operations.read'],
 'bookings.fulfillment.correct':['bookings.fulfill'],
 'statistics.financial.read':['statistics.read','payables.read','operations.read'],
 'statistics.read':['bookings.read'],
 'operations.read':['bookings.read'],'operations.write':['operations.read'],
 'procurement.read':['bookings.read','suppliers.read'],'procurement.write':['procurement.read'],'payables.read':['procurement.read','finance.read'],'payables.write':['payables.read'],
 'bookings.amend':['bookings.read','catalog.read','pricing.read','inventory.read'],
 'bookings.confirm':['bookings.read'],'bookings.cancel':['bookings.read'],'documents.read':['bookings.read'],
 'documents.generate':['documents.read'],'documents.send':['documents.read'],'catalog.write':['catalog.read'],
 'catalog.publish':['catalog.read'],'media.write':['catalog.read'],'pricing.read':['catalog.read'],'pricing.write':['pricing.read'],
 'inventory.read':['catalog.read'],'inventory.write':['inventory.read'],'promotions.read':['catalog.read'],'promotions.write':['promotions.read'],'fx.read':['catalog.read'],'fx.write':['fx.read'],'audit.read':['catalog.read'],
 'suppliers.write':['suppliers.read','catalog.read'],'dispatch.read':['bookings.read'],'dispatch.write':['dispatch.read','suppliers.read'],
 'finance.write':['finance.read'],'documents.settings':['settings.read'],'migrations.manage':['catalog.write','pricing.write','inventory.write']
};
export function expandedPermissions(values:Permission[]){const result=new Set(values);const add=(p:Permission)=>{for(const d of permissionDependencies[p]??[]){result.add(d);add(d)}};values.forEach(add);return [...result];}
export function validatePermissions(values:unknown):Permission[]{
 if(!Array.isArray(values)||values.some(v=>typeof v!=='string'||!Object.hasOwn(permissionLabels,v))||new Set(values).size!==values.length)throw Error('권한 목록을 확인해 주세요.');
 const required=expandedPermissions(values as Permission[]);if(required.length!==values.length)throw Error('편집·처리에 필요한 조회 권한도 선택해 주세요.');return values as Permission[];
}
export const rolePresets={
 channelManager:expandedPermissions(['channels.write']),
 agreementManager:expandedPermissions(['agreements.publish']),
 supplierAccessManager:expandedPermissions(['supplier-access.manage','supplier-access.publish']),
 supportRequester:expandedPermissions(['support.manage','site.read']),
 quoteLogReviewer:expandedPermissions(['quote-logs.manage']),
 exceptionReviewer:expandedPermissions(['exceptions.read']),
 welcomeManager:expandedPermissions(['welcome.write']),welcomePrinter:expandedPermissions(['welcome.generate']),
 siteEditor:expandedPermissions(['site.write']),sitePublisher:expandedPermissions(['site.publish']),
 affiliateManager:expandedPermissions(['affiliates.write']),
 couponManager:expandedPermissions(['coupons.write','coupons.history']),
  agencyPricing:expandedPermissions(['agency-pricing.write']),
  addonManager:expandedPermissions(['addons.write']),
 supplierTickets:expandedPermissions(['supplier-tickets.write','supplier-tickets.issue']),
 supplierTicketSupervisor:expandedPermissions(['supplier-tickets.correct','supplier-tickets.codes.read']),
 ticketClerk:expandedPermissions(['tickets.verify']),
 ticketSupervisor:expandedPermissions(['tickets.correct','tickets.issue','documents.generate']),
 packageOperations:expandedPermissions(['packages.operations','suppliers.read']),
 bookingExporter:expandedPermissions(['bookings.export']),
 exportManager:expandedPermissions(['exports.manage']),
 fulfillment:expandedPermissions(['bookings.fulfill']),
 fulfillmentSupervisor:expandedPermissions(['bookings.fulfillment.correct']),
 financialStatistics:expandedPermissions(['statistics.financial.read']),
 procurement:expandedPermissions(['procurement.write']),
 supplierFinance:expandedPermissions(['payables.write']),
 product:expandedPermissions(['catalog.write','catalog.publish','media.write','pricing.write','inventory.write','promotions.write','fx.write','audit.read']),
 operator:expandedPermissions(['statistics.read','operations.write','bookings.read','bookings.create','bookings.confirm','bookings.cancel','documents.read','documents.generate','documents.send','inquiries.read']),
 finance:expandedPermissions(['finance.read','finance.write','bookings.read','documents.read']),
 readonly:expandedPermissions(['statistics.read','bookings.read','catalog.read','documents.read','finance.read','pricing.read','inventory.read','promotions.read','fx.read','audit.read']),
 administrator:[...permissionKeys]
} as const;
export const sectionPermissions:Record<string,Permission[]>={'job-monitor':['operations.read','bookings.read'],'channel-skus':['channels.read'],'finance-archive':['finance.read','documents.read'],'voucher-templates':['documents.settings'],'reference-numbers':['references.read'],'service-areas':['service-areas.read'],agreements:['agreements.read'],'supplier-access':['supplier-access.read'],'support-access':['support.manage'],'quote-logs':['quote-logs.read'],'vehicle-mappings':['transfer.channels.read'],'transfer-rules':['transfer.read'],resources:['resources.read'],exceptions:['exceptions.read'],'welcome-boards':['welcome.read'],'site-content':['site.read'],addons:['addons.read'],'agency-pricing':['agency-pricing.read'],'supplier-tickets':['supplier-tickets.read'],tickets:['tickets.read'],exports:['bookings.export'],'financial-statistics':['statistics.financial.read'],statistics:['statistics.read'],operations:['operations.read'],procurement:['procurement.read'],payables:['payables.read'],orders:['bookings.read'],changes:['bookings.read'],dispatch:['dispatch.read'],suppliers:['suppliers.read'],bookings:['bookings.read'],cancellations:['bookings.read'],products:['catalog.read'],'poi-library':['catalog.read'],organization:['catalog.read'],variants:['catalog.read'],pricing:['pricing.read'],inventory:['inventory.read'],promotions:['promotions.read'],coupons:['coupons.read'],affiliates:['affiliates.read'],fx:['fx.read'],audit:['audit.read'],partners:['partners.manage'],settlements:['finance.read'],inquiries:['inquiries.read'],settings:['settings.read'],migrations:['migrations.manage'],staff:['staff.manage']};

export function calendarFields<T extends Record<string,any>>(rows:T[],pricing:boolean,inventory:boolean):T[]{
 if(!pricing&&!inventory)return [];if(pricing&&inventory)return rows;
 const hidden=new Set([...(pricing?[]:['price','priceMinor','overridePrice','oldPrice','adultPrice','childPrice','infantPrice','unitPrice','overrides']),...(inventory?[]:['capacity','oldCapacity','used','remaining','blackout','oldBlackout','note','poolCapacity','poolUsed','poolRemaining','poolConfigured','poolBlackout','unlimited','poolUnlimited','quota','optionUsed','optionRemaining','available'])]);
 return rows.map(row=>{const result=Object.fromEntries(Object.entries(row).filter(([key])=>!hidden.has(key)));if(Array.isArray(result.fares))result.fares=calendarFields(result.fares,pricing,inventory);if(result.previous&&typeof result.previous==='object'&&!Array.isArray(result.previous))result.previous=calendarFields([result.previous],pricing,inventory)[0];return result as T;});
}

export function actionPermissions(action:string,method:string,input:any):Permission[]{
 if(action==='job-monitor')return ['operations.read','bookings.read'];
 if(action==='product-lifecycle')return method==='GET'?['catalog.read']:['catalog.write','catalog.publish'];
 if(action==='channel-skus')return [method==='GET'?'channels.read':'channels.write'];
 if(action==='reference-numbers')return [method==='GET'?'references.read':'references.manage'];
 if(action==='service-areas')return [method==='GET'?'service-areas.read':'service-areas.write'];
 if(action==='quote-logs')return [method==='GET'?'quote-logs.read':'quote-logs.manage'];
 if(action==='transfer-rules')return [method==='GET'?'transfer.read':'transfer.write'];
 if(action==='transfer-vehicles')return method==='GET'?['transfer.channels.read']:['transfer.channels.read','transfer.channels.write'];
 if(action==='physical-resources')return [method==='GET'?'resources.read':'resources.write'];
 if(action==='resource-reservations')return method==='GET'?['dispatch.read']:['dispatch.write','resources.read'];
 if(action==='site-content')return method==='GET'?['site.read']:['PUBLISH','UNPUBLISH'].includes(input?.op)?['site.publish']:['site.write'];
 if(action==='coupons-admin')return [method==='GET'?'coupons.read':'coupons.write'];
 if(action==='affiliate-finance')return ['affiliates.read',method==='GET'?'finance.read':'finance.write'];
 if(action==='affiliate-accounts')return ['affiliates.write'];
 if(action==='affiliates-admin')return [method==='GET'?'affiliates.read':'affiliates.write'];
 if(action==='agency-pricing')return [method==='GET'?'agency-pricing.read':'agency-pricing.write'];
 if(action==='addons-admin')return [method==='GET'?'addons.read':'addons.write'];
 if(action==='supplier-package-choices')return ['packages.operations','suppliers.read'];
 if(action==='supplier-tickets')return method==='GET'?['supplier-tickets.read']:input?.op==='issue'?['supplier-tickets.issue']:['retire','recover','void','review-batch-source'].includes(input?.op)?['supplier-tickets.correct']:['supplier-tickets.write'];
 if(action==='ticket-admin')return method==='GET'||input?.op==='lookup'?['tickets.read']:input?.op==='redeem'?['tickets.verify']:input?.op==='reverse'?['tickets.correct']:input?.op==='reissue'?['tickets.issue']:['tickets.read'];
 if(action==='fulfillment-edit')return [input?.op==='reset'||input?.op==='correct'?'bookings.fulfillment.correct':'bookings.fulfill'];
 const fixed:Record<string,Permission[]>={'agent-voucher-generate':['documents.generate'],'order-document-generate':['documents.generate'],'orders-admin':['bookings.read'],admin:['bookings.read'],'inquiries-admin':['inquiries.read'],settings:['settings.read'],'document-settings':['documents.settings'],'document-generate':['documents.generate'],'mail-send':['documents.send'],'mail-check':['documents.send'],'mail-connect':['documents.settings'],'partners-admin':['partners.manage'],'settlement-post':['finance.write'],'settlement-void':['finance.write'],'translation-admin':method==='GET'?['catalog.read']:input?.op==='publish'?['catalog.write','catalog.publish']:['catalog.write']};
 if(action==='financial-statistics'||action==='cash-movements')return ['statistics.financial.read'];
 if(action==='traveler-statistics')return ['statistics.read'];
 if(action==='workflows')return method==='GET'?['operations.read']:['operations.write'];
 if(action==='product-operators')return method==='GET'?['catalog.read']:['catalog.write'];
 if(action==='poi-library')return method==='GET'?['catalog.read']:['catalog.write',...(Array.isArray(input?.gallery)&&input.gallery.some((a:any)=>a?.type==='PRODUCT')?['media.write' as Permission]:[])];
 if(action==='catalog-search')return ['catalog.read'];
 if(action==='product-copy')return method==='GET'?['catalog.read']:[...copyPermissions];
 if(action==='product-templates')return method==='GET'?['catalog.read']:input?.op==='CAPTURE'||input?.op==='REFRESH'?[...templateCapturePermissions]:['catalog.templates.manage'];
 if(action==='product-template-media')return ['catalog.read'];
 if(action==='change-queue')return ['bookings.read'];
 if(action==='change-review')return input?.op==='decline'||input?.op==='preview'&&input?.agreedTotal==null?['bookings.amend']:['bookings.amend','finance.write'];
 if(action==='amendments')return method==='GET'||input?.op==='preview'&&input?.agreedTotal==null?['bookings.amend']:['bookings.amend','finance.write'];
 if(action==='order-agent-finance')return method==='GET'||input?.op==='preview'?['finance.read']:['finance.write'];
 if(action==='financial-note-retry')return ['finance.write'];
 if(action==='organization')return method==='GET'?['catalog.read']:['save-group','delete-group'].includes(input?.op)?['catalog.write','catalog.publish']:['catalog.write'];
 if(action==='agent-journal')return method==='GET'?['finance.read']:['finance.write'];
 if(action==='agent-billing')return method==='GET'?['finance.read']:['finance.write'];
 if(action==='supplier-billing')return method==='GET'?['payables.read']:['payables.write'];
 if(action==='financial-file-retire')return input?.kind==='AGENT'?['finance.write']:['payables.write'];
 if(action==='supplier-vouchers')return method==='GET'?['procurement.read','documents.read']:['procurement.read','documents.generate'];
 if(action==='supplier-voucher-download')return ['procurement.read','documents.read'];
 if(action==='procurement')return method==='GET'?['procurement.read']:['procurement.write'];
 if(action==='supplier-finance'||action==='supplier-finance-export')return method==='GET'?['payables.read']:['payables.write'];
 if(action==='dispatch')return method==='GET'?['dispatch.read']:['dispatch.write'];
 if(action==='suppliers')return method==='GET'?['suppliers.read']:['suppliers.write'];
 if(action==='cancellation-queue')return ['bookings.read'];
 if(action==='cancellation-review')return input?.op==='decline'?['bookings.cancel']:['bookings.cancel','finance.write'];
 if(fixed[action])return fixed[action];
 if(action==='order-status')return [input?.op==='preview-cancellation'?'bookings.cancel':input?.targetStatus==='CONFIRMED'?'bookings.confirm':'bookings.cancel'];
 if(action==='booking-status')return [input?.op==='preview-cancellation'?'bookings.cancel':input?.targetStatus==='CONFIRMED'?'bookings.confirm':'bookings.cancel'];
 if(action==='commerce'){
  if(method==='GET')return ['catalog.read'];
  const op=input?.op;if(op==='save-product')return ['catalog.write',...(Array.isArray(input?.product?.libraryMedia)&&input.product.libraryMedia.length?['media.write' as Permission]:[])];if(op==='product-status')return ['catalog.publish'];if(op==='save-promotion')return ['promotions.write'];if(op==='save-fx')return ['fx.write'];if(op==='media-update')return ['media.write'];
  if(op==='calendar-preview'||op==='calendar-apply'){const patch=input?.patch??{};return [...(Object.hasOwn(patch,'price')?['pricing.write'] as Permission[]:[]),...(['capacity','blackout','note'].some(k=>Object.hasOwn(patch,k))?['inventory.write'] as Permission[]:[])].length?([...(Object.hasOwn(patch,'price')?['pricing.write']:[]),...(['capacity','blackout','note'].some(k=>Object.hasOwn(patch,k))?['inventory.write']:[])] as Permission[]):['inventory.write'];}
  return ['catalog.write'];
 }
 if(action==='selling'){
  if(method==='GET')return ['catalog.read'];if(input?.op==='save-model')return ['catalog.write','pricing.write','inventory.write'];
  const patch=input?.patch??{},prices=['price','adultPrice','childPrice','infantPrice','unitPrice'].some(k=>Object.hasOwn(patch,k)),stock=['capacity','quota','blackout','note'].some(k=>Object.hasOwn(patch,k));return [...(prices?['pricing.write'] as Permission[]:[]),...(stock||!prices?['inventory.write'] as Permission[]:[])];
 }
 return [];
}
