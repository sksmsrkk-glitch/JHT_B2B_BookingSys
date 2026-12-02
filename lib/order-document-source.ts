import {AppError,digest} from './booking-logic';
import {orderSource,orderVersionGuard} from './order-source';
import {effectiveVoucherTemplate} from './voucher-templates';
import {effectiveVoucherTemplateSql} from './voucher-template-sql';
type CommercialSource=Awaited<ReturnType<typeof orderSource>>;

/** Native consolidated documents use the agency's published guest disclosure
 * setting. Keep commercial operation tokens independent from document settings. */
export async function withOrderDocumentPolicy(source:CommercialSource){
 const template=await effectiveVoucherTemplate('AGENT',source.order.agency_id??''),commercialFingerprint=(source as any).documentCommercialFingerprint??source.fingerprint;
 if(template&&typeof template.document.includeGuests!=='boolean')throw new AppError('VT_INPUT',409);
 const policy=template?{id:template.id,version:template.version,includeGuests:template.document.includeGuests}:null;
 const snapshot={...source.snapshot};delete (snapshot as any).voucherTemplate;
 return {...source,documentCommercialFingerprint:commercialFingerprint,documentPolicy:policy,
  fingerprint:policy?await digest({commercial:commercialFingerprint,guestDisclosure:policy}):commercialFingerprint,
  snapshot:policy?{...snapshot,voucherTemplate:{id:policy.id,version:policy.version,document:{includeGuests:policy.includeGuests}}}:snapshot};
}
export async function documentOrderSource(...args:Parameters<typeof orderSource>){return withOrderDocumentPolicy(await orderSource(...args));}
export function orderDocumentVersionGuard(source:Awaited<ReturnType<typeof documentOrderSource>>){
 const commercial=orderVersionGuard(source.order.id,source.rows),identity=source.documentPolicy?{id:source.documentPolicy.id,version:source.documentPolicy.version}:null;
 return {sql:'('+commercial.sql+') AND COALESCE('+effectiveVoucherTemplateSql('AGENT','(SELECT agency_id FROM orders WHERE id=?)',false)+",'null')=?",args:[...commercial.args,source.order.id,JSON.stringify(identity)]};
}
