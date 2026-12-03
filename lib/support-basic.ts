import type {Locale} from './i18n-data';
import {formatOperationMessage} from './operations-locale';
import {statusLabel} from './reservation-status';
import {translateText} from './i18n-data';

/** The caller supplies only its already-authorized projection; business titles stay literal. */
export function supportBookingAnswer(bookings:{reference:string;product:string;date:string;status:string;travelers:number}[],locale:Locale,requestedReference=false){
 if(!bookings.length&&requestedReference)return translateText('예약을 찾을 수 없습니다.',locale);
 return bookings.length?bookings.map(b=>formatOperationMessage(locale,'{0} · {1} · {2} · {3} · 여행자 {4}명',[b.reference,b.product,b.date,translateText(statusLabel(b.status),locale),b.travelers])).join('\n'):translateText('본인 계정의 접수된 예약이 아직 없습니다. 상품에서 날짜와 인원을 선택하고 예약을 요청해 주세요.',locale);
}
export function supportVehicleAnswer(product:{title:string;maxPeople:number;maxLuggage:number}|undefined,locale:Locale){
 return product?formatOperationMessage(locale,'{0}: 차량당 최대 승객 {1}명, 수하물 {2}개입니다. 날짜별 금액과 잔여 재고는 상품에서 확인해 주세요.',[product.title,product.maxPeople,product.maxLuggage]):translateText('판매 중인 차량 상품을 찾을 수 없습니다. 담당 OP에게 문의해 주세요.',locale);
}
