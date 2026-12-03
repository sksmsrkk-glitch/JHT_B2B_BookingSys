import type{CatalogTagPath}from'./catalog-organization-types';
import type {ProductSourceLocale} from './product-language';
import type {SellingModel} from './selling-types';
import type {BookingRules} from './product-rules';
import type {ProductContent} from './product-content';
import type {BookingRequirements} from './booking-requirements';
import type {ProductType,CatalogKeys} from './product-discovery';
export type Media={id:string;url:string;kind:'image'|'video';alt:string;name:string;sort?:number};
export type Product={sourceLocale?:ProductSourceLocale;productType?:ProductType|null;catalogKeys?:CatalogKeys;sortOrder?:number;classification?:CatalogTagPath[];id:string;title:string;subtitle:string;region:string;category:string;unit:'PERSON'|'GROUP'|'VEHICLE';price:number|null;maxPeople:number;maxLuggage:number;duration:string;description:string;includes:string[];policy:string;revision:number;tone:string;tag:string;currency?:string;status?:'DRAFT'|'PUBLISHED'|'ARCHIVED'|'DELETED';media?:Media[];videoUrl?:string;meetingPoint?:string;excludes?:string[];demo?:boolean;sellingModel?:SellingModel;hasDailyPrice?:boolean;content?:ProductContent;timezone?:string;bookingRules?:BookingRules;bookingRequirements?:BookingRequirements;source?:Record<string,string>};
// Authoritative server catalog for this first slice. These are synthetic review products.
export const catalog:Product[]=[
 {id:'seoul-airport',title:'서울 공항 프라이빗 이동',subtitle:'Incheon / Gimpo · Private transfer',region:'서울',category:'공항 이동',unit:'VEHICLE',price:120000,maxPeople:6,maxLuggage:6,duration:'편도 이동',description:'공항과 서울 시내를 잇는 우리 일행만의 이동. 선택한 차량의 승객·수하물 정원을 기준으로 예약을 요청합니다.',includes:['전용 차량 1대','기사 서비스','기본 통행료'],policy:'검토용 조건: 접수 후 OP가 운행 가능 여부와 추가요금을 확인합니다. 취소 조건은 확정 안내에서 확인해 주세요.',revision:1,tone:'navy',tag:'프라이빗'},
 {id:'seoul-city',title:'서울의 하루, 시티 하이라이트',subtitle:'Seoul · Culture & city walk',region:'서울',category:'데이 투어',unit:'PERSON',price:85000,maxPeople:20,maxLuggage:0,duration:'약 7시간',description:'궁궐과 오래된 골목, 도시의 풍경을 함께 보는 하루. 파트너의 인원과 서비스 날짜를 기준으로 접수합니다.',includes:['가이드 동행','일정 내 입장료','투어 운영'],policy:'검토용 조건: 운영 가능 날짜·언어·관광지 휴무는 OP 확인이 필요합니다. 접수만으로 투어가 확정되지는 않습니다.',revision:1,tone:'green',tag:'문화·산책'},
 {id:'busan-private',title:'부산 프라이빗 데이 투어',subtitle:'Busan · Coast & local stories',region:'부산',category:'데이 투어',unit:'GROUP',price:360000,maxPeople:6,maxLuggage:0,duration:'약 8시간',description:'바다와 로컬 명소를 작은 그룹으로 둘러보는 일정. 그룹 수와 실제 여행자 수를 별도로 기록합니다.',includes:['그룹 전용 차량','가이드 동행','기본 투어 운영'],policy:'검토용 조건: 그룹당 최대 6명입니다. 픽업 위치와 세부 일정은 OP가 확인한 뒤 안내합니다.',revision:1,tone:'blue',tag:'소규모 그룹'},
 {id:'jeju-custom',title:'제주 맞춤 단체 여정',subtitle:'Jeju · Tailor-made itinerary',region:'제주',category:'맞춤 여행',unit:'GROUP',price:null,maxPeople:40,maxLuggage:0,duration:'일정 협의',description:'여행 기간·인원·숙박·가이드 조건에 맞춰 설계하는 단체 일정. 담당 OP에게 견적 문의를 남겨 주세요.',includes:['맞춤 일정 상담','조건별 견적 검토'],policy:'가격 미설정 상품입니다. 무료 예약으로 처리하지 않고 견적 문의로 접수합니다.',revision:1,tone:'sand',tag:'견적 문의'}
];
export const faq=[
 {id:'confirmation',question:'예약 접수와 확정은 무엇이 다른가요?',answer:'예약 접수는 요청이 저장된 상태입니다. OP가 공급사와 운영 조건을 확인한 뒤 별도로 확정 안내를 드립니다.'},
 {id:'changes',question:'변경·취소는 어떻게 요청하나요?',answer:'파트너 상담에서 예약번호와 변경 내용을 남겨 주세요. 취소료·차액·공급사 처리 결과를 확인한 뒤 안내합니다. 챗봇은 예약을 직접 변경하거나 취소하지 않습니다.'},
 {id:'documents',question:'바우처와 인보이스는 언제 받나요?',answer:'관리자가 예약을 확정하면 확정서와 인보이스 PDF를 자동 발급합니다. 내 예약 상세에서 같은 원본 파일을 내려받을 수 있습니다. 이메일 발송은 OP가 수신자와 첨부 문서를 확인한 뒤 진행합니다.'},
 {id:'closures',question:'관광지 휴무는 확인되나요?',answer:'관광지 운영일·운영시간은 최종 일정과 공식 안내를 대조해야 합니다. 필요한 경우 OP에게 관광지 검증을 요청해 주세요. 현재 상담은 실시간 휴무 검증을 수행하지 않습니다.'}
];
