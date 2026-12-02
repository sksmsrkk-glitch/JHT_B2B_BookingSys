import type {TicketCategory} from './package-operations';
import {fareKindLabel} from './fare-presentation';
export const ticketStatusLabels:Record<string,string>={ACTIVE:'이용 가능',PARTIAL:'일부 이용',USED:'모두 이용',NOT_YET_VALID:'유효기간 전',EXPIRED:'유효기간 만료',VOID:'이용권 무효',REVIEW:'검표 재검토'};
export const ticketEventLabels:Record<string,string>={ISSUE:'이용권 발행',REISSUE:'이용권 재발행',VOID:'이용권 무효화',REDEEM:'검표 처리',REVERSE:'검표 정정'};
export const ticketDisclosure='JHT 내부 이용 코드입니다. 관광지·공급사의 입장권이 필요한 경우 담당자가 별도로 제공합니다.';

export function ticketCategoryLabel(category:TicketCategory,locale:string,t:(value:string)=>string){const legacy={ADULT:'성인',CHILD:'아동',INFANT:'유아'};return Object.hasOwn(legacy,category)?t(legacy[category as keyof typeof legacy]):fareKindLabel(category,locale);}
