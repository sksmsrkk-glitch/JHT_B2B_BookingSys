// BookingDetail independently loads the authorized full booking before showing
// its contents. Lists retain selection, guests and prices, and omit the large
// product-content body only for the new rich-section format.
export const bookingListColumnNames=['id','reference','owner_id','quote_id','idempotency_key','fingerprint','status','product_id','product_title','service_date','travelers','currency','total','contact_name','contact_email','partner_reference','note','snapshot','created_at','status_version','status_updated_at','status_reason','agency_id','agent_account_id','cancellation_fee'] as const;
const rich="json_type(b.snapshot,'$.product.content.richSections')='object'";
export const bookingListProjectionSql=bookingListColumnNames.map(key=>key==='snapshot'?"CASE WHEN "+rich+" THEN json_remove(b.snapshot,'$.product.content') ELSE b.snapshot END AS snapshot":'b.'+key).join(',')+",CASE WHEN "+rich+' THEN 1 ELSE 0 END AS snapshot_summary';
