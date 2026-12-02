import {fareKinds,type FareKind} from './fare-categories';

export const agencyPriceCategories=['ALL',...fareKinds,'UNIT'] as const;
type PriceOption={pricingMode:'PAX'|'UNIT';fareCategories?:{kind:FareKind;enabled:boolean}[]};
/** A category rule targets its declared kind, never another passenger category. */
export function optionPriceCategories(option?:PriceOption|null):readonly string[]{
 if(!option)return agencyPriceCategories;
 if(option.pricingMode==='UNIT')return ['ALL','UNIT'];
 return ['ALL',...(option.fareCategories?fareKinds.filter(kind=>option.fareCategories!.some(f=>f.enabled&&f.kind===kind)):['ADULT','CHILD','INFANT'])];
}
