import type {FrozenPackageOperations} from './package-operations';
// Commercial documents keep frozen policy only. Current secret codes belong to
// their independently revocable voucher edition, never to an archived invoice.
export function packageOperationDocument(value?:FrozenPackageOperations|null):[string,string][]{
 if(!value)return [];
 const p=value.policy,stamp=(n:number)=>new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:value.timezone}).format(n),transfer={NONE:'No pickup',CITY_HOTEL:'City hotel pickup',AREA_HOTEL:'Designated area hotel pickup',MEETING_POINT:'Meeting point pickup'}[p.transfer];
 return [
  ['Confirmation',p.confirmation==='AUTOMATIC'?'Automatic confirmation':'Operator confirmation'],
  ['JHT code issuance',p.redeemMethod==='ORDER'?'One code per booking item':'One code per traveler'],
  ['Code validity',stamp(value.validFrom)+' - '+stamp(value.validUntil)+' ('+value.timezone+'; end excluded)'],
  ['Pickup information',transfer+(p.transferInstructions?' / '+p.transferInstructions:'')],
  ['JHT service voucher','Download the current voucher edition from this booking in the partner portal. Check current verification status before use.'],
  ['Admission tickets','JHT codes are internal service codes. Venue or supplier admission tickets, when required, are provided separately by your operator.']
 ];
}
