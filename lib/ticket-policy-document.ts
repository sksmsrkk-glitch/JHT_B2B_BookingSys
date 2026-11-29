import type {FrozenPackageOperations} from './package-operations';
// Commercial documents keep frozen policy only. Current secret codes belong to
// their independently revocable voucher edition, never to an archived invoice.
export function packageOperationDocument(value?:FrozenPackageOperations|null):[string,string][]{
 if(!value)return [];
 const p=value.policy,stamp=(n:number)=>new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:value.timezone}).format(n),transfer={NONE:'No pickup',CITY_HOTEL:'City hotel pickup',AREA_HOTEL:'Designated area hotel pickup',MEETING_POINT:'Meeting point pickup'}[p.transfer];
 if(p.voucherSource==='PER_ORDER')return [
  ['Confirmation',p.confirmation==='AUTOMATIC'?'Automatic confirmation':'Operator confirmation'],
  ['Supplier originals','Provided separately after operator verification.\nBooking confirmation does not mean supplier files have been delivered.'],
  ['Package validity',stamp(value.validFrom)+' - '+stamp(value.validUntil)+' ('+value.timezone+'; end excluded)'],
  ['Pickup information',transfer+(p.transferInstructions?' / '+p.transferInstructions:'')],
  ['Current documents','Download current supplier originals in the partner portal.\nChanges or cancellation stop sharing previous files.\nAsk your operator to verify replacement or cancellation.\nPortal retirement does not cancel external supplier tickets.']
 ];
 if(p.voucherSource==='PRELOADED')return [
  ['Confirmation',p.confirmation==='AUTOMATIC'?'Automatic confirmation':'Operator confirmation'],
  ['Supplier code delivery',p.redeemMethod==='ORDER'?'One original code per booking item':'One original code per traveler'],
  ['Package code validity',stamp(value.validFrom)+' - '+stamp(value.validUntil)+' ('+value.timezone+'; end excluded)'],
  ['Pickup information',transfer+(p.transferInstructions?' / '+p.transferInstructions:'')],
  ['Supplier ticket source','Original supplier codes are allocated from pre-purchased stock. View current codes in this booking after confirmation. This document is not a supplier-issued admission file.'],
  ['Admission ticket status','Check the current supplier ticket assignment in the partner portal. Changes and cancellation may require operator review. This document does not revoke external supplier codes.']
 ];
 return [
  ['Confirmation',p.confirmation==='AUTOMATIC'?'Automatic confirmation':'Operator confirmation'],
  ['JHT code issuance',p.redeemMethod==='ORDER'?'One code per booking item':'One code per traveler'],
  ['Code validity',stamp(value.validFrom)+' - '+stamp(value.validUntil)+' ('+value.timezone+'; end excluded)'],
  ['Pickup information',transfer+(p.transferInstructions?' / '+p.transferInstructions:'')],
  ['JHT service voucher','Download the current voucher edition from this booking in the partner portal. Check current verification status before use.'],
  ['Admission tickets','JHT codes are internal service codes. Venue or supplier admission tickets, when required, are provided separately by your operator.']
 ];
}
