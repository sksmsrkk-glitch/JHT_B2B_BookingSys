export const pendingParties={NONE:'대기 없음',AGENT:'여행사 (Agent)',SUPPLIER:'공급사 (Supplier)',OP:'OP'} as const;
export const workflowStates={OPEN:'미처리',ON_HOLD:'보류',DONE:'업무 처리 완료'} as const;
export type WorkflowState=keyof typeof workflowStates;
export type WorkflowDocument={operator:{userId:string;name:string}|null;pendingParty:keyof typeof pendingParties|null;state:WorkflowState;note:string;markers:string[];nextAction:string;holdReason:string;dueAt:number|null;reviewedBookingVersion:number|null};
export const emptyWorkflow=():WorkflowDocument=>({operator:null,pendingParty:null,state:'OPEN',note:'',markers:[],nextAction:'',holdReason:'',dueAt:null,reviewedBookingVersion:null});
export function workflowView(document:WorkflowDocument,bookingVersion:number,now:number){const needsReview=document.reviewedBookingVersion!==bookingVersion,effectiveState=document.state==='DONE'&&needsReview?'OPEN':document.state;return{...document,pendingParty:document.pendingParty??null,needsReview,effectiveState,overdue:effectiveState!=='DONE'&&document.dueAt!==null&&document.dueAt<now};}
export function koreaDatetime(value:number|null){return value===null?'':new Date(value+9*3600000).toISOString().slice(0,16);}
export function koreaTimestamp(value:string){if(!value)return null;if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))throw Error('기한의 날짜·시각을 확인해 주세요.');const n=Date.parse(value+':00+09:00');if(!Number.isFinite(n)||koreaDatetime(n)!==value)throw Error('기한의 날짜·시각을 확인해 주세요.');return n;}
