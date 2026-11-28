export const openCancellationStates=['PENDING','AWAITING_CONSENT','CONSENTED'] as const;
export const cancellationLabels:Record<string,string>={PENDING:'취소 요청 검토 중',AWAITING_CONSENT:'취소료 동의 대기',CONSENTED:'취소료 동의 완료',APPROVED:'취소 요청 승인',DECLINED:'취소 요청 거절',WITHDRAWN:'취소 요청 철회'};
