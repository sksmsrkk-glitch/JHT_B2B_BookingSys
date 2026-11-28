export const dispatchLabels={UNASSIGNED:'미배정',DRAFT:'배정 초안',ASSIGNED:'배정 완료',VOIDED:'예약 종료로 무효'} as const;
export type DispatchStatus=keyof typeof dispatchLabels;
export type DispatchPerson={name:string;dialCode:string;phone:string;imType:string;imValue:string};
export type DispatchDetails={supplierId:string;resourceId:string;supplier?:{id:string;code:string;name:string};resource?:{id:string;name:string;supplierSku:string};driver:DispatchPerson;guide:DispatchPerson;licensePlate:string;language:string;groupNumber:string;pickupTime:string;meetingNote:string;internalNote:string;shareWithPartner:boolean};
export type DispatchTarget={bookingId:string;bookingVersion:number;revision:number};
export const blankDispatch=():DispatchDetails=>({supplierId:'',resourceId:'',driver:{name:'',dialCode:'',phone:'',imType:'Line',imValue:''},guide:{name:'',dialCode:'',phone:'',imType:'Line',imValue:''},licensePlate:'',language:'',groupNumber:'',pickupTime:'',meetingNote:'',internalNote:'',shareWithPartner:false});
