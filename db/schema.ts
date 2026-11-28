import { sqliteTable, text, integer, uniqueIndex, index } from 'drizzle-orm/sqlite-core';
export const quotes=sqliteTable('quotes',{
 id:text('id').primaryKey(),ownerId:text('owner_id').notNull(),productId:text('product_id').notNull(),
 snapshot:text('snapshot').notNull(),expiresAt:integer('expires_at').notNull(),createdAt:integer('created_at').notNull()
});
export const bookings=sqliteTable('bookings',{
 id:text('id').primaryKey(),reference:text('reference').notNull().unique(),ownerId:text('owner_id').notNull(),
 quoteId:text('quote_id').notNull().unique(),idempotencyKey:text('idempotency_key').notNull(),fingerprint:text('fingerprint').notNull(),
 status:text('status').notNull(),statusVersion:integer('status_version').notNull().default(0),statusUpdatedAt:integer('status_updated_at').notNull().default(0),statusReason:text('status_reason').notNull().default(''),productId:text('product_id').notNull(),productTitle:text('product_title').notNull(),
 serviceDate:text('service_date').notNull(),travelers:integer('travelers').notNull(),currency:text('currency').notNull(),
 total:integer('total').notNull(),contactName:text('contact_name').notNull(),contactEmail:text('contact_email').notNull(),
 partnerReference:text('partner_reference').notNull(),note:text('note').notNull(),snapshot:text('snapshot').notNull(),createdAt:integer('created_at').notNull()
},t=>[uniqueIndex('booking_idempotency').on(t.ownerId,t.idempotencyKey),index('booking_owner_date').on(t.ownerId,t.createdAt),index('booking_product_service').on(t.productId,t.serviceDate,t.status)]);
export const bookingStatusEvents=sqliteTable('booking_status_events',{
 id:text('id').primaryKey(),bookingId:text('booking_id').notNull(),requestKey:text('request_key').notNull(),fromStatus:text('from_status').notNull(),toStatus:text('to_status').notNull(),reason:text('reason').notNull(),actor:text('actor').notNull(),createdAt:integer('created_at').notNull(),version:integer('version').notNull()
},t=>[uniqueIndex('booking_status_version').on(t.bookingId,t.version),uniqueIndex('booking_status_request').on(t.bookingId,t.requestKey)]);
export const inquiries=sqliteTable('inquiries',{
 id:text('id').primaryKey(),ownerId:text('owner_id').notNull(),contactEmail:text('contact_email').notNull(),
 message:text('message').notNull(),status:text('status').notNull(),createdAt:integer('created_at').notNull(),
 requestKey:text('request_key').notNull()
},t=>[uniqueIndex('inquiry_request').on(t.ownerId,t.requestKey)]);
export const chatLimits=sqliteTable('chat_limits',{
 id:text('id').primaryKey(),count:integer('count').notNull(),expiresAt:integer('expires_at').notNull()
});
export const products=sqliteTable('products',{
 id:text('id').primaryKey(),document:text('document').notNull(),revision:integer('revision').notNull(),updatedAt:integer('updated_at').notNull()
});
export const productCalendar=sqliteTable('product_calendar',{
 productId:text('product_id').notNull(),date:text('date').notNull(),price:integer('price'),capacity:integer('capacity').notNull(),blackout:integer('blackout').notNull(),note:text('note').notNull(),revision:integer('revision').notNull()
},t=>[uniqueIndex('calendar_product_date').on(t.productId,t.date)]);
export const promotions=sqliteTable('promotions',{
 id:text('id').primaryKey(),document:text('document').notNull(),updatedAt:integer('updated_at').notNull()
});
export const exchangeRates=sqliteTable('exchange_rates',{
 currency:text('currency').primaryKey(),document:text('document').notNull(),updatedAt:integer('updated_at').notNull()
});
export const commerceState=sqliteTable('commerce_state',{
 id:text('id').primaryKey(),revision:integer('revision').notNull()
});
export const productMedia=sqliteTable('product_media',{
 id:text('id').primaryKey(),productId:text('product_id').notNull(),objectKey:text('object_key').notNull(),kind:text('kind').notNull(),mime:text('mime').notNull(),name:text('name').notNull(),alt:text('alt').notNull(),sort:integer('sort').notNull(),deleted:integer('deleted').notNull(),createdAt:integer('created_at').notNull()
},t=>[index('media_product').on(t.productId)]);
export const commerceAudit=sqliteTable('commerce_audit',{
 id:text('id').primaryKey(),actor:text('actor').notNull(),operation:text('operation').notNull(),summary:text('summary').notNull(),createdAt:integer('created_at').notNull()
});
export const sellingModels=sqliteTable('selling_models',{
 productId:text('product_id').primaryKey(),document:text('document').notNull(),revision:integer('revision').notNull(),updatedAt:integer('updated_at').notNull()
});
export const optionCalendar=sqliteTable('option_calendar',{
 productId:text('product_id').notNull(),optionId:text('option_id').notNull(),date:text('date').notNull(),slotId:text('slot_id').notNull(),
 adultPrice:integer('adult_price'),childPrice:integer('child_price'),infantPrice:integer('infant_price'),unitPrice:integer('unit_price'),
 quota:integer('quota'),blackout:integer('blackout').notNull(),note:text('note').notNull(),revision:integer('revision').notNull()
},t=>[uniqueIndex('option_date_slot').on(t.productId,t.optionId,t.date,t.slotId)]);
export const poolCalendar=sqliteTable('pool_calendar',{
 productId:text('product_id').notNull(),poolId:text('pool_id').notNull(),date:text('date').notNull(),capacity:integer('capacity').notNull(),blackout:integer('blackout').notNull(),note:text('note').notNull(),revision:integer('revision').notNull()
},t=>[uniqueIndex('pool_date').on(t.productId,t.poolId,t.date)]);
export const stockAllocations=sqliteTable('stock_allocations',{
 bookingId:text('booking_id').primaryKey(),productId:text('product_id').notNull(),poolId:text('pool_id').notNull(),optionId:text('option_id').notNull(),slotId:text('slot_id').notNull(),date:text('date').notNull(),startMinute:integer('start_minute').notNull(),endMinute:integer('end_minute').notNull(),quantity:integer('quantity').notNull()
},t=>[index('allocation_pool_time').on(t.productId,t.poolId,t.date,t.startMinute,t.endMinute),index('allocation_option_slot').on(t.productId,t.optionId,t.date,t.slotId)]);
export const documentSettings=sqliteTable('document_settings',{
 id:text('id').primaryKey(),document:text('document').notNull(),revision:integer('revision').notNull(),updatedAt:integer('updated_at').notNull()
});
export const bookingDocuments=sqliteTable('booking_documents',{
 bookingId:text('booking_id').primaryKey(),id:text('id').notNull().unique(),confirmationVersion:integer('confirmation_version').notNull(),status:text('status').notNull(),revision:integer('revision').notNull(),issuedAt:integer('issued_at').notNull(),updatedAt:integer('updated_at').notNull(),issuerSnapshot:text('issuer_snapshot').notNull(),bookingSnapshot:text('booking_snapshot').notNull(),confirmationKey:text('confirmation_key').notNull(),invoiceKey:text('invoice_key').notNull(),confirmationHash:text('confirmation_hash').notNull(),invoiceHash:text('invoice_hash').notNull(),confirmationSize:integer('confirmation_size').notNull(),invoiceSize:integer('invoice_size').notNull(),leaseToken:text('lease_token').notNull(),leaseUntil:integer('lease_until').notNull(),attempts:integer('attempts').notNull(),error:text('error').notNull()
});
export const bookingEmails=sqliteTable('booking_emails',{
 id:text('id').primaryKey(),bookingId:text('booking_id').notNull(),documentId:text('document_id').notNull(),requestKey:text('request_key').notNull(),sequence:integer('sequence').notNull(),status:text('status').notNull(),recipient:text('recipient').notNull(),subject:text('subject').notNull(),body:text('body').notNull(),createdAt:integer('created_at').notNull(),updatedAt:integer('updated_at').notNull(),sentAt:integer('sent_at').notNull(),leaseToken:text('lease_token').notNull(),leaseUntil:integer('lease_until').notNull(),providerId:text('provider_id').notNull(),error:text('error').notNull()
},t=>[uniqueIndex('email_booking_request').on(t.bookingId,t.requestKey),uniqueIndex('email_booking_sequence').on(t.bookingId,t.sequence)]);
