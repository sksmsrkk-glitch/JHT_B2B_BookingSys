import type {BookingRules} from './product-rules';
import type {BookingRequirements} from './booking-requirements';
import type {PackageOperations} from './package-operations';
export type TimeSlot={id:string;name:string;start:string;end:string;enabled:boolean};
export type StockPool={id:string;name:string;scope:'DAY'|'TIME';unit:'PERSON'|'UNIT';unitLabel:string;countInfants:boolean;slots:TimeSlot[]};
export type SaleOption={id:string;name:string;description:string;enabled:boolean;poolId:string;slotIds:string[];pricingMode:'PAX'|'UNIT';adultPrice:number;childAllowed:boolean;childPrice:number|null;infantAllowed:boolean;infantPrice:number|null;unitPrice:number;unitsPerBooking:number;minAdults:number;minPax:number;maxPax:number;childMinAge:number;childMaxAge:number;language:string;pickup:string;bookingRules?:BookingRules;bookingRequirements?:BookingRequirements};
export type TourPackage={id:string;name:string;description:string;enabled:boolean;options:SaleOption[];operations?:PackageOperations};
export type SellingModel={enabled:boolean;pools:StockPool[];packages:TourPackage[]};
export type SelectionSnapshot={packageId:string;packageName:string;optionId:string;optionName:string;slotId:string;slotName:string;start:string;end:string;adults:number;children:number;infants:number;quantity:number;pricingMode:'PAX'|'UNIT';language:string;pickup:string;childMinAge:number;childMaxAge:number};
