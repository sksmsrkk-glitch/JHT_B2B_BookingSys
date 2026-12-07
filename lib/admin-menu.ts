import {sectionPermissions,type Permission} from './permissions';
export const adminMenuGroups=[
 {id:'overview',sections:['job-monitor']},
 {id:'products',sections:['products','organization','variants','addons','pricing','inventory','promotions','poi-library','migrations']},
 {id:'bookings',sections:['bookings','orders','operations','changes','cancellations','exceptions','exports']},
 {id:'channels',sections:['channel-skus']},
 {id:'dispatch',sections:['dispatch','resources','vehicle-mappings','transfer-rules','service-areas','quote-logs','welcome-boards']},
 {id:'redeem',sections:['tickets']},
 {id:'suppliers',sections:['suppliers','supplier-tickets','procurement','supplier-access']},
 {id:'partners',sections:['partners','agency-pricing','inquiries']},
 {id:'finance',sections:['settlements','payables','financial-statistics','statistics','finance-archive']},
 {id:'marketing',sections:['site-content','coupons','affiliates']},
 {id:'system',sections:['staff','fx','voucher-templates','reference-numbers','agreements','audit','settings','support-access']}
] as const;
export type AdminMenuGroup=typeof adminMenuGroups[number]['id'];
export function visibleAdminMenu(can:(permission:Permission)=>boolean){return adminMenuGroups.map(g=>({...g,sections:g.sections.filter(id=>sectionPermissions[id]?.every(can))})).filter(g=>g.sections.length);}
export const adminSectionLabels:Record<string,string>={'job-monitor':'','channel-skus':'','reference-numbers':'','poi-library':'','service-areas':'','agreements':'','supplier-access':'','support-access':'','quote-logs':'','vehicle-mappings':'','transfer-rules':'','resources':'차량·기사·가이드 자원','exceptions':'','welcome-boards':'','site-content':'','addons':'Add-on management','agency-pricing':'Agency pricing','supplier-tickets':'','tickets':'JHT 이용권·검표','exports':'예약 내보내기','financial-statistics':'재무 통계·이익','statistics':'상품별 이용 통계','operations':'예약 운영 업무함','bookings':'예약 목록','orders':'여러 항목 주문','cancellations':'취소 요청','changes':'변경 요청','suppliers':'공급사·상품 연결','procurement':'공급사 발주·원가','payables':'공급사 정산·마진','dispatch':'예약 배정·현황','organization':'상품 분류·순서','products':'상품 관리','migrations':'CSV 상품 이전','variants':'패키지·옵션','pricing':'요금 관리','inventory':'재고·Black-out','promotions':'프로모션','coupons':'Coupon management','affiliates':'제휴자·수수료 관리','fx':'환율 관리','audit':'변경 이력','partners':'파트너 가입·승인','staff':'직원·역할 권한','settlements':'정산·인보이스','inquiries':'파트너 문의','finance-archive':'','voucher-templates':'','settings':'연결 상태'};
