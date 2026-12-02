import {AppError} from './booking-logic';
import {packagePickupField,packagePickupErrors} from './package-pickup';
function booleanCell(value:string|undefined){if(value===undefined||!value.trim())return undefined;const text=value.trim().toLowerCase();if(['true','1','yes'].includes(text))return true;if(['false','0','no'].includes(text))return false;throw new AppError(packagePickupErrors.settings);}
export function packagePickupCsvFields(values:Record<string,string>){
 const pickupHotel=booleanCell(values.pickupHotelRequired),dropoffHotel=booleanCell(values.dropoffHotelRequired),sameAddress=booleanCell(values.samePickupDropoffAddress),defaultTime=values.defaultPickupTime?.trim();
 return packagePickupField({...(pickupHotel===undefined?{}:{pickupHotel}),...(dropoffHotel===undefined?{}:{dropoffHotel}),...(sameAddress===undefined?{}:{sameAddress}),...(defaultTime?{defaultTime}:{})});
}
