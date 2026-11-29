export const supplierTicketUnits={ORDER:'예약 항목당 1장',TRAVELER:'성인·아동·유아별 1인 1장'} as const;
export const supplierItemStates={FREE:'미배정',ISSUED:'배정됨',QUARANTINED:'회수 검토',VOID:'폐기'} as const;
export type SupplierTicketUnit=keyof typeof supplierTicketUnits;
export type SupplierTicketCategory='ORDER'|'ADULT'|'CHILD'|'INFANT';
export type SupplierTicketInput={code:string;category:SupplierTicketCategory};
export type SupplierTicketTemplate={id:string;resourceId:string;name:string;unit:SupplierTicketUnit;lowStock:number;status:'ACTIVE'|'INACTIVE';revision:number};
