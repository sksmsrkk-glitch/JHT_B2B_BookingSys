// A write can commit even when its acknowledgement is lost. Never remove lease
// files while the database says they are referenced, or that read is uncertain.
export async function cleanupUncommittedDocumentFiles(database:D1Database,bucket:R2Bucket|undefined,id:string,keys:string[],kind:'BOOKING'|'ORDER'){
 if(!bucket||!keys.length)return;
 const current=kind==='ORDER'?'order_documents':'booking_documents',archive=kind==='ORDER'?'order_document_archives':'document_archives',json=JSON.stringify(keys);let referenced=true;
 try{referenced=!!await database.prepare("SELECT id FROM "+current+" WHERE id=? AND (confirmation_key IN(SELECT value FROM json_each(?)) OR invoice_key IN(SELECT value FROM json_each(?))) UNION ALL SELECT id FROM "+archive+" WHERE id=? AND (json_extract(record,'$.confirmation_key') IN(SELECT value FROM json_each(?)) OR json_extract(record,'$.invoice_key') IN(SELECT value FROM json_each(?))) UNION ALL SELECT note_id AS id FROM financial_note_invoice_links WHERE object_key IN(SELECT value FROM json_each(?)) LIMIT 1").bind(id,json,json,id,json,json,json).first();}catch{}
 if(!referenced)await Promise.allSettled(keys.map(key=>bucket.delete(key)));
}
