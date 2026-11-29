export const fulfillmentLabels={UNRECORDED:'이용 결과 미기록',COMPLETED:'서비스 이용 완료',NO_SHOW:'No Show · 미이용'} as const;
export type FulfillmentState=keyof typeof fulfillmentLabels;
export const fulfillmentStates=Object.keys(fulfillmentLabels) as FulfillmentState[];
export const fulfillmentClosed=(state:string)=>state==='COMPLETED'||state==='NO_SHOW';
export function fulfillmentSummary(row:any){
 const state=(row.fulfillment_state??'UNRECORDED') as FulfillmentState;
 return {state,revision:Number(row.fulfillment_revision??0),bookingVersion:row.fulfillment_booking_version??null,occurredAt:row.fulfillment_occurred_at??null,needsReview:fulfillmentClosed(state)&&(row.fulfillment_booking_version!==row.status_version||row.status!=='CONFIRMED')};
}
