import fontkit from'@pdf-lib/fontkit';
import{PDFDocument,rgb}from'pdf-lib';
import{multilingualPdfText}from'./multilingual-pdf-text';
import{minorText,rateText}from'./procurement-types';
export async function renderFinancialNote(row:any,links:any[]){
 const document=JSON.parse(row.document),issuer=JSON.parse(row.issuer_snapshot),pdf=await PDFDocument.create();pdf.registerFontkit(fontkit);const text=await multilingualPdfText(pdf,{document,issuer,links}),navy=rgb(.08,.17,.24),gray=rgb(.38,.43,.47),teal=rgb(.04,.44,.47);let page=pdf.addPage([595.28,841.89]),y=786;
 const draw=(s:string,size=10,color=navy)=>{for(const line of text.wrap(s,499,size)){if(y<62){page=pdf.addPage([595.28,841.89]);y=786;}text.draw(page,line,48,y,size,color);y-=size+6;}};
 draw(issuer.englishName||issuer.name,12,teal);draw(row.signed_amount<0?'CREDIT NOTE / 청구 감액서':'DEBIT NOTE / 추가 청구서',19);draw(row.number,12);draw('Reference: '+document.reference+' | KRW '+new Intl.NumberFormat('en-US').format(Math.abs(row.signed_amount)),12);draw('Recorded: '+new Date(row.created_at).toISOString()+' | Issued: '+new Date(row.issued_at).toISOString(),8,gray);draw('Cause: '+row.cause,9,gray);y-=12;
 for(const [i,l]of document.lines.entries()){
  const link=links.find(x=>x.booking_id===l.bookingId);draw((i+1)+'. '+l.reference+' | '+l.title,12);draw('Service date (at change): '+l.serviceDate+' | Booking v'+l.bookingVersion,9);if(l.contactName)draw('Billing contact: '+l.contactName,9);if(l.partnerReference)draw('Partner reference: '+l.partnerReference,9);
  draw('Adjustment: '+(l.signedAmount<0?'-':'+')+'KRW '+new Intl.NumberFormat('en-US').format(Math.abs(l.signedAmount)),12,teal);draw('Source: '+l.sourceCurrency+' '+minorText(l.sourceMinor,l.sourceCurrency)+' | frozen KRW FX '+rateText(l.fxMicros),9);draw('Public reason: '+l.publicReason,10);
  if(l.baseBefore!==undefined)draw('Base charge: KRW '+l.baseBefore+' -> KRW '+l.baseAfter,9);
  if(link){draw('Original invoice: '+link.number+' | booking v'+link.booking_version,9);draw('Original file SHA-256: '+link.sha256,7,gray);}else draw('No original invoice: first cancellation fee before confirmation.',9,gray);
  if(l.reversesEntryId)draw('Reverses ledger adjustment: '+l.reversesEntryId,8);if(l.originalNoteNumber)draw('Reverses adjustment document: '+l.originalNoteNumber,9);y-=10;
 }
 draw('This document records a charge change. It does not record a payment or refund and is not a tax invoice, service confirmation or travel voucher.',9,gray);
 if(row.cause==='AMENDMENT')draw('The replacement invoice already includes the changed base price. This difference advice refers to the prior invoice; do not apply it again to the replacement invoice.',9,gray);
 draw('Issued copies remain unchanged. A later correction, cancellation or review can change the current balance. Check the portal and any reversal documents before settlement.',9,gray);y-=10;draw(issuer.address,8,gray);draw([issuer.phone,issuer.email].filter(Boolean).join(' / '),8,gray);
 const pages=pdf.getPages();for(let i=0;i<pages.length;i++)text.draw(pages[i],row.number+' | '+(i+1)+' / '+pages.length,48,28,8,gray);return pdf.save();
}
