export const openCancellationStates=['PENDING','AWAITING_CONSENT','CONSENTED'] as const;
export const cancellationLabels:Record<string,string>={PENDING:'취소 요청 검토 중',AWAITING_CONSENT:'취소료 동의 대기',CONSENTED:'취소료 동의 완료',APPROVED:'취소 요청 승인',DECLINED:'취소 요청 거절',WITHDRAWN:'취소 요청 철회'};
const systemReasons:Record<string,string>={ACCEPT:'제안된 취소료에 동의했습니다.',WITHDRAW:'파트너가 취소 요청을 철회했습니다.'};
export function cancellationHistoryReason(event:{operation?:string;reason?:string},translate:(text:string)=>string){
 const reason=typeof event.reason==='string'?event.reason:'',expected=event.operation?systemReasons[event.operation]:undefined;
 return expected&&reason===expected?translate(expected):reason;
}
