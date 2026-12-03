export const reservationStatuses=['REQUESTED','CONFIRMED','REJECTED','CANCELLED'] as const;
export type ReservationStatus=typeof reservationStatuses[number];
export const statusLabels:Record<ReservationStatus,string>={REQUESTED:'접수 대기',CONFIRMED:'예약 확정',REJECTED:'반려',CANCELLED:'취소'};
export const statusDescriptions:Record<ReservationStatus,string>={REQUESTED:'담당 OP가 운영 조건을 확인하고 있습니다.',CONFIRMED:'담당 OP가 예약을 확정했습니다. 안내받은 일정과 조건을 확인해 주세요.',REJECTED:'예약 요청이 반려되었습니다. 사유를 확인하고 필요한 경우 새로 예약해 주세요.',CANCELLED:'예약이 취소되었습니다. 취소 사유와 안내를 확인해 주세요.'};
export const transitions:Record<ReservationStatus,readonly ReservationStatus[]>={REQUESTED:['CONFIRMED','REJECTED','CANCELLED'],CONFIRMED:['CANCELLED'],REJECTED:[],CANCELLED:[]};
export const statusLabel=(s:string)=>statusLabels[s as ReservationStatus]??s;
export const statusDescription=(s:string)=>statusDescriptions[s as ReservationStatus]??'담당 OP에게 상태를 확인해 주세요.';
export const occupiesStock=(s:string)=>s==='REQUESTED'||s==='CONFIRMED';
export const packageAutomaticReason='패키지 운영 조건에 따른 자동 확정';
export function reservationReasonText(reason:unknown,operation:unknown,translate:(text:string)=>string){return operation==='PACKAGE_AUTO'&&reason===packageAutomaticReason?translate(packageAutomaticReason):typeof reason==='string'?reason:'';}
