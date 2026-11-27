import { sqliteTable, text, integer, uniqueIndex, index } from 'drizzle-orm/sqlite-core';
export const quotes=sqliteTable('quotes',{
 id:text('id').primaryKey(),ownerId:text('owner_id').notNull(),productId:text('product_id').notNull(),
 snapshot:text('snapshot').notNull(),expiresAt:integer('expires_at').notNull(),createdAt:integer('created_at').notNull()
});
export const bookings=sqliteTable('bookings',{
 id:text('id').primaryKey(),reference:text('reference').notNull().unique(),ownerId:text('owner_id').notNull(),
 quoteId:text('quote_id').notNull().unique(),idempotencyKey:text('idempotency_key').notNull(),fingerprint:text('fingerprint').notNull(),
 status:text('status').notNull(),productId:text('product_id').notNull(),productTitle:text('product_title').notNull(),
 serviceDate:text('service_date').notNull(),travelers:integer('travelers').notNull(),currency:text('currency').notNull(),
 total:integer('total').notNull(),contactName:text('contact_name').notNull(),contactEmail:text('contact_email').notNull(),
 partnerReference:text('partner_reference').notNull(),note:text('note').notNull(),snapshot:text('snapshot').notNull(),createdAt:integer('created_at').notNull()
},t=>[uniqueIndex('booking_idempotency').on(t.ownerId,t.idempotencyKey),index('booking_owner_date').on(t.ownerId,t.createdAt)]);
export const inquiries=sqliteTable('inquiries',{
 id:text('id').primaryKey(),ownerId:text('owner_id').notNull(),contactEmail:text('contact_email').notNull(),
 message:text('message').notNull(),status:text('status').notNull(),createdAt:integer('created_at').notNull(),
 requestKey:text('request_key').notNull()
},t=>[uniqueIndex('inquiry_request').on(t.ownerId,t.requestKey)]);
export const chatLimits=sqliteTable('chat_limits',{
 id:text('id').primaryKey(),count:integer('count').notNull(),expiresAt:integer('expires_at').notNull()
});
