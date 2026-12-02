import type {FareKind} from './fare-categories';

export const fareCountMetrics={pax:'PAX',adults:'ADULT',children:'CHILD',seniors:'SENIOR',youths:'YOUTH',students:'STUDENT',infants:'INFANT'} as const satisfies Record<string,FareKind>;
export const legacyFareMetrics=['adults','children','infants'] as const;
