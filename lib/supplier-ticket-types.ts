import type {TicketCategory} from './package-operations';
export const supplierTicketUnits={ORDER:'예약 항목당 1장',TRAVELER:'승객 종류별 1인 1장'} as const;
export const supplierItemStates={FREE:'미배정',ISSUED:'배정됨',QUARANTINED:'회수 검토',VOID:'폐기'} as const;
export type SupplierTicketUnit=keyof typeof supplierTicketUnits;
export type SupplierTicketCategory='ORDER'|TicketCategory;
export type SupplierTicketInput={code:string;category:SupplierTicketCategory};
export type SupplierTicketTemplate={id:string;resourceId:string;name:string;unit:SupplierTicketUnit;lowStock:number;status:'ACTIVE'|'INACTIVE';revision:number};
