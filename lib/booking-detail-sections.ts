import type {Permission} from './permissions';
/** Display hints only. Every linked endpoint still enforces current authorization. */
export function bookingDetailSections(permissions:readonly Permission[],ownApprovedPartner:boolean,voucherSource:unknown){
 const can=(p:Permission)=>permissions.includes(p),supplier=can('supplier-tickets.read')||ownApprovedPartner;
 return {
  supplierFiles:supplier&&voucherSource==='PER_ORDER',
  supplierTickets:supplier&&voucherSource!=='PER_ORDER',
  serviceTickets:(can('tickets.read')||ownApprovedPartner)&&!['PRELOADED','PER_ORDER'].includes(String(voucherSource)),
  welcomeBoard:ownApprovedPartner||['welcome.generate','bookings.read','dispatch.read','documents.read'].every(p=>can(p as Permission)),
  internalWorkflow:can('operations.read'),procurement:can('procurement.read'),addonSources:can('addons.read')&&can('bookings.read')
 };
}
