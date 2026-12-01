export const contentBookingId='owned-rich-booking';
export const contentBookingSnapshot={
 product:{id:'owned-rich-product',title:'Owned itinerary',unit:'PERSON',meetingPoint:'Seoul station',includes:['Admission'],excludes:['Flights'],policy:'Owned terms',content:{richHtml:'<p>Visit the palace.</p>'}},
 quantity:2,travelers:2,luggage:0,timezone:'Asia/Seoul',
 bookingAnswers:{travelers:[{nameEn:'OWNED GUEST ONE'},{nameEn:'OWNED GUEST TWO'}],order:{},contact:{name:'Owned guest',email:'onsite@example.test'}}
};
export function seedContentBooking(sql,snapshot=contentBookingSnapshot,id=contentBookingId){
 sql.prepare(`INSERT INTO bookings(id,reference,owner_id,quote_id,idempotency_key,fingerprint,status,product_id,product_title,service_date,travelers,currency,total,contact_name,contact_email,partner_reference,note,snapshot,created_at,status_version,status_updated_at,status_reason)
 VALUES(?,?,?,?,?,?,'CONFIRMED',?,?,'2027-02-03',2,'KRW',120000,'Owned contact','contact@example.test','OWNED-PARTNER','',?,1796169600000,1,1796169600000,'Owned test')`).run(id,'OWNED-'+id,'qa-admin','quote-'+id,'key-'+id,'fingerprint-'+id,snapshot.product.id,snapshot.product.title,JSON.stringify(snapshot));return id;
}
