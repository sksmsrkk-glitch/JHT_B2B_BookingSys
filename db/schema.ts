import { sqliteTable,primaryKey, text, integer, uniqueIndex, index, check } from 'drizzle-orm/sqlite-core';
import {sql} from 'drizzle-orm';
export const bookingTicketStates=sqliteTable('booking_ticket_states',{bookingId:text('booking_id').primaryKey(),revision:integer('revision').notNull(),bookingVersion:integer('booking_version').notNull(),currentSetId:text('current_set_id').notNull(),totalCount:integer('total_count').notNull(),usedCount:integer('used_count').notNull(),updatedAt:integer('updated_at').notNull()},t=>[check('ticket_state_valid',sql`${t.revision}>0 AND ${t.bookingVersion}>=0 AND ${t.usedCount}>=0 AND ${t.totalCount}>=${t.usedCount} AND ${t.totalCount}<=100 AND (${t.currentSetId}<>'' OR ${t.usedCount}=0)`)]);
export const ticketSets=sqliteTable('ticket_sets',{id:text('id').primaryKey(),bookingId:text('booking_id').notNull(),bookingVersion:integer('booking_version').notNull(),edition:integer('edition').notNull(),status:text('status').notNull(),document:text('document').notNull(),fingerprint:text('fingerprint').notNull(),createdAt:integer('created_at').notNull(),voidedAt:integer('voided_at').notNull(),voidReason:text('void_reason').notNull()},t=>[uniqueIndex('ticket_set_edition').on(t.bookingId,t.edition),index('ticket_set_booking').on(t.bookingId,t.status),check('ticket_set_valid',sql`${t.edition}>0 AND ${t.bookingVersion}>=0 AND ${t.status} IN ('ACTIVE','VOID') AND json_valid(${t.document})`)]);
export const ticketCodes=sqliteTable('ticket_codes',{id:text('id').primaryKey(),setId:text('set_id').notNull(),bookingId:text('booking_id').notNull(),codeHash:text('code_hash').notNull().unique(),codeValue:text('code_value').notNull(),ordinal:integer('ordinal').notNull(),counts:text('counts').notNull(),used:text('used').notNull(),revision:integer('revision').notNull(),validFrom:integer('valid_from').notNull(),validUntil:integer('valid_until').notNull(),status:text('status').notNull(),seats:text('seats').notNull(),createdAt:integer('created_at').notNull()},t=>[uniqueIndex('ticket_code_ordinal').on(t.setId,t.ordinal),index('ticket_code_booking').on(t.bookingId,t.status),check('ticket_code_valid',sql`${t.revision}>0 AND ${t.ordinal}>0 AND ${t.validUntil}>${t.validFrom} AND ${t.status} IN ('ACTIVE','VOID') AND json_valid(${t.counts}) AND json_valid(${t.used}) AND json_valid(${t.seats}) AND COALESCE(json_type(${t.counts},'$.ADULT'),'')='integer' AND COALESCE(json_type(${t.counts},'$.CHILD'),'')='integer' AND COALESCE(json_type(${t.counts},'$.INFANT'),'')='integer' AND COALESCE(json_type(${t.used},'$.ADULT'),'')='integer' AND COALESCE(json_type(${t.used},'$.CHILD'),'')='integer' AND COALESCE(json_type(${t.used},'$.INFANT'),'')='integer' AND json_extract(${t.used},'$.ADULT') BETWEEN 0 AND json_extract(${t.counts},'$.ADULT') AND json_extract(${t.used},'$.CHILD') BETWEEN 0 AND json_extract(${t.counts},'$.CHILD') AND json_extract(${t.used},'$.INFANT') BETWEEN 0 AND json_extract(${t.counts},'$.INFANT') AND (json_extract(${t.counts},'$.ADULT')+json_extract(${t.counts},'$.CHILD')+json_extract(${t.counts},'$.INFANT')) BETWEEN 1 AND 100`)]);
export const ticketEvents=sqliteTable('ticket_events',{id:text('id').primaryKey(),bookingId:text('booking_id').notNull(),setId:text('set_id').notNull(),codeId:text('code_id').notNull(),revision:integer('revision').notNull(),operation:text('operation').notNull(),actor:text('actor').notNull(),requestKey:text('request_key').notNull(),fingerprint:text('fingerprint').notNull(),reason:text('reason').notNull(),document:text('document').notNull(),reversesId:text('reverses_id'),createdAt:integer('created_at').notNull()},t=>[uniqueIndex('ticket_event_request').on(t.actor,t.requestKey),index('ticket_event_code_time').on(t.codeId,t.createdAt),uniqueIndex('ticket_event_revision').on(t.bookingId,t.revision),uniqueIndex('ticket_event_reverse').on(t.reversesId),check('ticket_event_valid',sql`${t.revision}>0 AND ${t.operation} IN ('ISSUE','REISSUE','VOID','REDEEM','REVERSE') AND json_valid(${t.document}) AND (${t.operation}='REVERSE')=(${t.reversesId} IS NOT NULL)`)]);
export const ticketLookups=sqliteTable('ticket_lookups',{id:text('id').primaryKey(),actor:text('actor').notNull(),requestKey:text('request_key').notNull(),codeHash:text('code_hash').notNull(),codeId:text('code_id'),bookingId:text('booking_id'),method:text('method').notNull(),result:text('result').notNull(),createdAt:integer('created_at').notNull()},t=>[uniqueIndex('ticket_lookup_request').on(t.actor,t.requestKey),index('ticket_lookup_booking').on(t.bookingId,t.createdAt),index('ticket_lookup_code_time').on(t.codeId,t.createdAt),index('ticket_lookup_actor_time').on(t.actor,t.createdAt)]);
export const ticketDocuments=sqliteTable('ticket_documents',{id:text('id').primaryKey(),setId:text('set_id').notNull(),locale:text('locale').notNull(),status:text('status').notNull(),revision:integer('revision').notNull(),objectKey:text('object_key').notNull(),sha256:text('sha256').notNull(),bytes:integer('bytes').notNull(),leaseToken:text('lease_token').notNull(),leaseUntil:integer('lease_until').notNull(),attempts:integer('attempts').notNull(),error:text('error').notNull(),createdAt:integer('created_at').notNull(),updatedAt:integer('updated_at').notNull()},t=>[uniqueIndex('ticket_document_variant').on(t.setId,t.locale)]);
export const exportTemplates=sqliteTable('export_templates',{id:text('id').primaryKey(),revision:integer('revision').notNull(),status:text('status').notNull(),document:text('document').notNull(),updatedAt:integer('updated_at').notNull(),updatedBy:text('updated_by').notNull()},t=>[check('export_template_valid',sql`${t.revision}>0 AND ${t.status} IN ('ACTIVE','DISABLED') AND json_valid(${t.document})`)]);
export const exportTemplateVersions=sqliteTable('export_template_versions',{id:text('id').primaryKey(),templateId:text('template_id').notNull(),revision:integer('revision').notNull(),document:text('document').notNull(),actor:text('actor').notNull(),reason:text('reason').notNull(),requestKey:text('request_key').notNull(),fingerprint:text('fingerprint').notNull(),createdAt:integer('created_at').notNull()},t=>[uniqueIndex('export_template_revision').on(t.templateId,t.revision),uniqueIndex('export_template_request').on(t.actor,t.requestKey)]);
export const bookingExports=sqliteTable('booking_exports',{id:text('id').primaryKey(),ownerId:text('owner_id').notNull(),requestKey:text('request_key').notNull(),fingerprint:text('fingerprint').notNull(),templateId:text('template_id').notNull(),templateRevision:integer('template_revision').notNull(),document:text('document').notNull(),status:text('status').notNull(),revision:integer('revision').notNull(),rowCount:integer('row_count').notNull(),snapshotKey:text('snapshot_key').notNull(),snapshotHash:text('snapshot_hash').notNull(),snapshotBytes:integer('snapshot_bytes').notNull(),objectKey:text('object_key').notNull(),sha256:text('sha256').notNull(),bytes:integer('bytes').notNull(),leaseToken:text('lease_token').notNull(),leaseUntil:integer('lease_until').notNull(),attempts:integer('attempts').notNull(),error:text('error').notNull(),createdAt:integer('created_at').notNull(),updatedAt:integer('updated_at').notNull(),expiresAt:integer('expires_at').notNull()},t=>[uniqueIndex('booking_export_request').on(t.ownerId,t.requestKey),index('booking_export_owner_time').on(t.ownerId,t.createdAt),check('booking_export_valid',sql`${t.status} IN ('QUEUED','RUNNING','READY','FAILED') AND ${t.revision}>0 AND ${t.rowCount}>=0 AND ${t.rowCount}<=2000 AND json_valid(${t.document})`)]);
export const bookingExportEvents=sqliteTable('booking_export_events',{id:text('id').primaryKey(),jobId:text('job_id').notNull(),operation:text('operation').notNull(),actor:text('actor').notNull(),revision:integer('revision').notNull(),document:text('document').notNull(),createdAt:integer('created_at').notNull()},t=>[index('booking_export_history').on(t.jobId,t.createdAt)]);
export const bookingWorkflows=sqliteTable('booking_workflows',{
 bookingId:text('booking_id').primaryKey(),revision:integer('revision').notNull(),operatorId:text('operator_id').notNull(),state:text('state').notNull(),dueAt:integer('due_at'),reviewedBookingVersion:integer('reviewed_booking_version'),document:text('document').notNull(),updatedAt:integer('updated_at').notNull(),updatedBy:text('updated_by').notNull()
},t=>[index('workflow_owner_state_due').on(t.operatorId,t.state,t.dueAt),index('workflow_due').on(t.dueAt)]);
export const bookingWorkflowEvents=sqliteTable('booking_workflow_events',{
 id:text('id').primaryKey(),bookingId:text('booking_id').notNull(),revision:integer('revision').notNull(),bookingVersion:integer('booking_version').notNull(),actor:text('actor').notNull(),actorName:text('actor_name').notNull(),requestKey:text('request_key').notNull(),fingerprint:text('fingerprint').notNull(),reason:text('reason').notNull(),beforeJson:text('before_json').notNull(),afterJson:text('after_json').notNull(),createdAt:integer('created_at').notNull()
},t=>[uniqueIndex('workflow_actor_request').on(t.actor,t.requestKey),uniqueIndex('workflow_booking_revision').on(t.bookingId,t.revision)]);
export const quotes=sqliteTable('quotes',{
 id:text('id').primaryKey(),ownerId:text('owner_id').notNull(),productId:text('product_id').notNull(),
 snapshot:text('snapshot').notNull(),expiresAt:integer('expires_at').notNull(),createdAt:integer('created_at').notNull(),agencyId:text('agency_id'),agentAccountId:text('agent_account_id')
});
export const bookings=sqliteTable('bookings',{
 id:text('id').primaryKey(),reference:text('reference').notNull().unique(),ownerId:text('owner_id').notNull(),
 quoteId:text('quote_id').notNull().unique(),idempotencyKey:text('idempotency_key').notNull(),fingerprint:text('fingerprint').notNull(),
 status:text('status').notNull(),statusVersion:integer('status_version').notNull().default(0),statusUpdatedAt:integer('status_updated_at').notNull().default(0),statusReason:text('status_reason').notNull().default(''),productId:text('product_id').notNull(),productTitle:text('product_title').notNull(),
 serviceDate:text('service_date').notNull(),travelers:integer('travelers').notNull(),currency:text('currency').notNull(),
 total:integer('total').notNull(),cancellationFee:integer('cancellation_fee').notNull().default(0),agencyId:text('agency_id'),agentAccountId:text('agent_account_id'),contactName:text('contact_name').notNull(),contactEmail:text('contact_email').notNull(),
 partnerReference:text('partner_reference').notNull(),note:text('note').notNull(),snapshot:text('snapshot').notNull(),createdAt:integer('created_at').notNull()
},t=>[uniqueIndex('booking_idempotency').on(t.ownerId,t.idempotencyKey),index('booking_owner_date').on(t.ownerId,t.createdAt),index('booking_agency_service').on(t.agencyId,t.serviceDate,t.status),index('booking_product_service').on(t.productId,t.serviceDate,t.status),index('booking_service_status').on(t.serviceDate,t.status),index('booking_created_status').on(t.createdAt,t.status)]);
export const bookingStatusEvents=sqliteTable('booking_status_events',{
 id:text('id').primaryKey(),bookingId:text('booking_id').notNull(),requestKey:text('request_key').notNull(),fromStatus:text('from_status').notNull(),toStatus:text('to_status').notNull(),operation:text('operation').notNull().default('STATUS'),amendmentId:text('amendment_id').notNull().default(''),reason:text('reason').notNull(),actor:text('actor').notNull(),createdAt:integer('created_at').notNull(),version:integer('version').notNull()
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
 id:text('id').primaryKey(),productId:text('product_id').notNull(),objectKey:text('object_key').notNull(),placement:text('placement').notNull().default('GALLERY'),kind:text('kind').notNull(),mime:text('mime').notNull(),name:text('name').notNull(),alt:text('alt').notNull(),sort:integer('sort').notNull(),deleted:integer('deleted').notNull(),createdAt:integer('created_at').notNull()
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
 bookingId:text('booking_id').primaryKey(),id:text('id').notNull().unique(),confirmationVersion:integer('confirmation_version').notNull(),edition:integer('edition').notNull().default(1),status:text('status').notNull(),revision:integer('revision').notNull(),issuedAt:integer('issued_at').notNull(),updatedAt:integer('updated_at').notNull(),issuerSnapshot:text('issuer_snapshot').notNull(),bookingSnapshot:text('booking_snapshot').notNull(),confirmationKey:text('confirmation_key').notNull(),invoiceKey:text('invoice_key').notNull(),confirmationHash:text('confirmation_hash').notNull(),invoiceHash:text('invoice_hash').notNull(),confirmationSize:integer('confirmation_size').notNull(),invoiceSize:integer('invoice_size').notNull(),leaseToken:text('lease_token').notNull(),leaseUntil:integer('lease_until').notNull(),attempts:integer('attempts').notNull(),error:text('error').notNull()
});
export const bookingEmails=sqliteTable('booking_emails',{
 id:text('id').primaryKey(),bookingId:text('booking_id').notNull(),documentId:text('document_id').notNull(),requestKey:text('request_key').notNull(),sequence:integer('sequence').notNull(),status:text('status').notNull(),recipient:text('recipient').notNull(),subject:text('subject').notNull(),body:text('body').notNull(),createdAt:integer('created_at').notNull(),updatedAt:integer('updated_at').notNull(),sentAt:integer('sent_at').notNull(),leaseToken:text('lease_token').notNull(),leaseUntil:integer('lease_until').notNull(),providerId:text('provider_id').notNull(),error:text('error').notNull()
},t=>[uniqueIndex('email_booking_request').on(t.bookingId,t.requestKey),uniqueIndex('email_booking_sequence').on(t.bookingId,t.sequence)]);

export const partnerAgencies=sqliteTable('partner_agencies',{
 id:text('id').primaryKey(),code:text('code').notNull().unique(),name:text('name').notNull(),country:text('country').notNull(),businessNumber:text('business_number').notNull(),website:text('website').notNull(),phone:text('phone').notNull(),applicantId:text('applicant_id').notNull().unique(),status:text('status').notNull(),reason:text('reason').notNull(),revision:integer('revision').notNull(),createdAt:integer('created_at').notNull(),updatedAt:integer('updated_at').notNull(),reviewedBy:text('reviewed_by').notNull()
});
export const partnerAccounts=sqliteTable('partner_accounts',{
 id:text('id').primaryKey(),agencyId:text('agency_id').notNull(),userId:text('user_id').unique(),email:text('email').notNull().unique(),name:text('name').notNull(),role:text('role').notNull(),code:text('code').notNull().unique(),slot:integer('slot').notNull(),status:text('status').notNull(),inviteHash:text('invite_hash').notNull(),inviteExpiresAt:integer('invite_expires_at').notNull(),requestKey:text('request_key').notNull(),createdAt:integer('created_at').notNull(),updatedAt:integer('updated_at').notNull()
},t=>[uniqueIndex('partner_agency_slot').on(t.agencyId,t.slot),uniqueIndex('partner_account_request').on(t.agencyId,t.requestKey),index('partner_subject').on(t.userId,t.status)]);
export const partnerEvents=sqliteTable('partner_events',{
 id:text('id').primaryKey(),agencyId:text('agency_id').notNull(),accountId:text('account_id').notNull(),operation:text('operation').notNull(),actor:text('actor').notNull(),reason:text('reason').notNull(),createdAt:integer('created_at').notNull()
},t=>[index('partner_event_agency').on(t.agencyId,t.createdAt)]);
export const settlementEntries=sqliteTable('settlement_entries',{
 id:text('id').primaryKey(),bookingId:text('booking_id').notNull(),type:text('type').notNull(),amount:integer('amount').notNull(),currency:text('currency').notNull(),method:text('method').notNull(),reference:text('reference').notNull(),note:text('note').notNull(),occurredOn:text('occurred_on').notNull(),actor:text('actor').notNull(),requestKey:text('request_key').notNull().unique(),fingerprint:text('fingerprint').notNull(),createdAt:integer('created_at').notNull(),voidedAt:integer('voided_at').notNull(),voidedBy:text('voided_by').notNull(),voidReason:text('void_reason').notNull(),attachmentIds:text('attachment_ids').notNull().default('[]'),occurredAt:integer('occurred_at').notNull().default(0),paymentTimezone:text('payment_timezone').notNull().default('Asia/Seoul'),journalId:text('journal_id').notNull().default('')
},t=>[index('settlement_booking_active').on(t.bookingId,t.voidedAt),index('settlement_occurred').on(t.occurredOn)]);
export const productTranslations=sqliteTable('product_translations',{
 productId:text('product_id').notNull(),locale:text('locale').notNull(),sourceHash:text('source_hash').notNull(),fields:text('fields').notNull(),status:text('status').notNull(),revision:integer('revision').notNull(),createdAt:integer('created_at').notNull(),updatedAt:integer('updated_at').notNull(),updatedBy:text('updated_by').notNull(),model:text('model').notNull()
},t=>[uniqueIndex('product_translation_locale').on(t.productId,t.locale)]);
export const migrationJobs=sqliteTable('migration_jobs',{
 id:text('id').primaryKey(),fingerprint:text('fingerprint').notNull().unique(),status:text('status').notNull(),sourceKey:text('source_key').notNull(),planKey:text('plan_key').notNull(),planHash:text('plan_hash').notNull(),sourceBytes:integer('source_bytes').notNull(),summary:text('summary').notNull(),report:text('report').notNull(),actor:text('actor').notNull(),createdAt:integer('created_at').notNull(),expectedRevision:integer('expected_revision').notNull(),appliedRevision:integer('applied_revision').notNull(),appliedAt:integer('applied_at').notNull(),rolledBackAt:integer('rolled_back_at').notNull(),assetsFinalizedAt:integer('assets_finalized_at').notNull().default(0)
});
export const migrationReferences=sqliteTable('migration_references',{
 source:text('source').notNull(),entity:text('entity').notNull(),externalKey:text('external_key').notNull(),targetId:text('target_id').notNull(),batchId:text('batch_id').notNull()
},t=>[uniqueIndex('migration_source_entity_key').on(t.source,t.entity,t.externalKey),index('migration_reference_target').on(t.targetId),index('migration_reference_batch').on(t.batchId)]);
export const migrationAssets=sqliteTable('migration_assets',{
 id:text('id').primaryKey(),productId:text('product_id').notNull(),batchId:text('batch_id').notNull(),sourceUrl:text('source_url').notNull(),placement:text('placement').notNull().default('GALLERY'),kind:text('kind').notNull(),name:text('name').notNull(),alt:text('alt').notNull(),sort:integer('sort').notNull(),status:text('status').notNull(),mediaId:text('media_id').notNull(),revision:integer('revision').notNull().default(1),leaseToken:text('lease_token').notNull().default(''),leaseUntil:integer('lease_until').notNull().default(0),error:text('error').notNull().default(''),sha256:text('sha256').notNull().default(''),bytes:integer('bytes').notNull().default(0),mime:text('mime').notNull().default(''),method:text('method').notNull().default(''),verifiedAt:integer('verified_at').notNull().default(0),linkedRevision:integer('linked_revision').notNull().default(0),createdAt:integer('created_at').notNull()
},t=>[index('migration_asset_batch').on(t.batchId,t.status)]);
export const staffRoles=sqliteTable('staff_roles',{
 id:text('id').primaryKey(),name:text('name').notNull(),description:text('description').notNull(),permissions:text('permissions').notNull(),status:text('status').notNull(),revision:integer('revision').notNull(),createdAt:integer('created_at').notNull(),updatedAt:integer('updated_at').notNull()
});
export const staffAccounts=sqliteTable('staff_accounts',{
 id:text('id').primaryKey(),userId:text('user_id').unique(),email:text('email').notNull().unique(),name:text('name').notNull(),roleId:text('role_id').notNull(),status:text('status').notNull(),inviteHash:text('invite_hash').notNull(),inviteExpiresAt:integer('invite_expires_at').notNull(),revision:integer('revision').notNull(),requestKey:text('request_key').notNull().unique(),requestFingerprint:text('request_fingerprint').notNull(),createdAt:integer('created_at').notNull(),updatedAt:integer('updated_at').notNull()
},t=>[index('staff_subject_status').on(t.userId,t.status)]);
export const staffEvents=sqliteTable('staff_events',{
 id:text('id').primaryKey(),targetId:text('target_id').notNull(),operation:text('operation').notNull(),actor:text('actor').notNull(),detail:text('detail').notNull(),createdAt:integer('created_at').notNull()
},t=>[index('staff_event_target').on(t.targetId,t.createdAt)]);
export const mutationGuards=sqliteTable('mutation_guards',{
 id:text('id').primaryKey(),valid:integer('valid').notNull()
},t=>[check('mutation_guard_valid',sql`${t.valid}=1`)]);

export const cancellationRequests=sqliteTable('cancellation_requests',{
 id:text('id').primaryKey(),bookingId:text('booking_id').notNull(),creatorId:text('creator_id').notNull(),requestKey:text('request_key').notNull(),fingerprint:text('fingerprint').notNull(),reason:text('reason').notNull(),status:text('status').notNull(),baseVersion:integer('base_version').notNull(),revision:integer('revision').notNull(),fee:integer('fee'),supplierResult:text('supplier_result').notNull(),reviewReason:text('review_reason').notNull(),createdAt:integer('created_at').notNull(),updatedAt:integer('updated_at').notNull()
},t=>[uniqueIndex('cancellation_create_request').on(t.creatorId,t.requestKey),uniqueIndex('cancellation_one_open').on(t.bookingId).where(sql`status IN ('PENDING','AWAITING_CONSENT','CONSENTED')`),index('cancellation_status_updated').on(t.status,t.updatedAt)]);
export const cancellationEvents=sqliteTable('cancellation_events',{
 id:text('id').primaryKey(),requestId:text('request_id').notNull(),requestKey:text('request_key').notNull(),fingerprint:text('fingerprint').notNull(),operation:text('operation').notNull(),fromStatus:text('from_status').notNull(),toStatus:text('to_status').notNull(),revision:integer('revision').notNull(),fee:integer('fee'),reason:text('reason').notNull(),supplierResult:text('supplier_result').notNull(),actor:text('actor').notNull(),actorKind:text('actor_kind').notNull(),createdAt:integer('created_at').notNull()
},t=>[uniqueIndex('cancellation_event_request').on(t.requestId,t.requestKey),uniqueIndex('cancellation_event_revision').on(t.requestId,t.revision)]);

export const suppliers=sqliteTable('suppliers',{
 id:text('id').primaryKey(),code:text('code').notNull().unique(),name:text('name').notNull(),contractName:text('contract_name').notNull(),currency:text('currency').notNull(),country:text('country').notNull(),city:text('city').notNull(),contacts:text('contacts').notNull(),note:text('note').notNull(),status:text('status').notNull(),revision:integer('revision').notNull(),createdAt:integer('created_at').notNull(),updatedAt:integer('updated_at').notNull()
},t=>[index('supplier_status_name').on(t.status,t.name)]);
export const supplierResources=sqliteTable('supplier_resources',{
 id:text('id').primaryKey(),supplierId:text('supplier_id').notNull(),name:text('name').notNull(),category:text('category').notNull(),city:text('city').notNull(),supplierSku:text('supplier_sku').notNull(),productCode:text('product_code').notNull(),status:text('status').notNull(),revision:integer('revision').notNull(),createdAt:integer('created_at').notNull(),updatedAt:integer('updated_at').notNull()
},t=>[index('supplier_resource_parent').on(t.supplierId,t.updatedAt),uniqueIndex('supplier_sku_unique').on(t.supplierId,t.supplierSku).where(sql`supplier_sku<>''`)]);
export const supplierResourceLinks=sqliteTable('supplier_resource_links',{
 resourceId:text('resource_id').notNull(),productId:text('product_id').notNull(),optionId:text('option_id').notNull()
},t=>[uniqueIndex('supplier_resource_target').on(t.resourceId,t.productId,t.optionId),index('supplier_link_product').on(t.productId,t.optionId)]);
export const supplierEvents=sqliteTable('supplier_events',{
 id:text('id').primaryKey(),targetId:text('target_id').notNull(),supplierId:text('supplier_id').notNull(),operation:text('operation').notNull(),actor:text('actor').notNull(),requestKey:text('request_key').notNull(),fingerprint:text('fingerprint').notNull(),reason:text('reason').notNull(),beforeJson:text('before_json').notNull(),afterJson:text('after_json').notNull(),createdAt:integer('created_at').notNull()
},t=>[uniqueIndex('supplier_event_request').on(t.actor,t.requestKey),index('supplier_event_parent').on(t.supplierId,t.createdAt)]);

export const bookingAssignments=sqliteTable('booking_assignments',{
 bookingId:text('booking_id').primaryKey(),status:text('status').notNull(),revision:integer('revision').notNull(),details:text('details').notNull(),supplierId:text('supplier_id').notNull(),resourceId:text('resource_id').notNull(),updatedAt:integer('updated_at').notNull()
},t=>[index('assignment_supplier_status').on(t.supplierId,t.status)]);
export const dispatchOperations=sqliteTable('dispatch_operations',{
 id:text('id').primaryKey(),actor:text('actor').notNull(),requestKey:text('request_key').notNull(),fingerprint:text('fingerprint').notNull(),result:text('result').notNull(),createdAt:integer('created_at').notNull()
},t=>[uniqueIndex('dispatch_operation_request').on(t.actor,t.requestKey)]);
export const dispatchEvents=sqliteTable('dispatch_events',{
 id:text('id').primaryKey(),kind:text('kind').notNull(),targetId:text('target_id').notNull(),operationId:text('operation_id').notNull(),operation:text('operation').notNull(),actor:text('actor').notNull(),reason:text('reason').notNull(),beforeJson:text('before_json').notNull(),afterJson:text('after_json').notNull(),revision:integer('revision').notNull(),createdAt:integer('created_at').notNull()
},t=>[uniqueIndex('dispatch_event_revision').on(t.kind,t.targetId,t.revision),index('dispatch_event_operation').on(t.operationId)]);
export const dispatchDaynotes=sqliteTable('dispatch_daynotes',{
 date:text('date').primaryKey(),note:text('note').notNull(),revision:integer('revision').notNull(),updatedAt:integer('updated_at').notNull()
});

export const bookingOriginals=sqliteTable('booking_originals',{
 bookingId:text('booking_id').primaryKey(),document:text('document').notNull(),createdAt:integer('created_at').notNull()
});
export const amendmentQuotes=sqliteTable('amendment_quotes',{
 id:text('id').primaryKey(),bookingId:text('booking_id').notNull(),actor:text('actor').notNull(),baseVersion:integer('base_version').notNull(),commerceRevision:integer('commerce_revision').notNull(),dispatchRevision:integer('dispatch_revision').notNull(),fulfillmentRevision:integer('fulfillment_revision').notNull().default(0),ticketRevision:integer('ticket_revision').notNull().default(0),snapshot:text('snapshot').notNull(),contact:text('contact').notNull(),expiresAt:integer('expires_at').notNull(),createdAt:integer('created_at').notNull()
},t=>[index('amendment_quote_booking').on(t.bookingId,t.createdAt)]);
export const bookingAmendments=sqliteTable('booking_amendments',{
 id:text('id').primaryKey(),bookingId:text('booking_id').notNull(),quoteId:text('quote_id').notNull().unique(),actor:text('actor').notNull(),requestKey:text('request_key').notNull(),fingerprint:text('fingerprint').notNull(),version:integer('version').notNull(),reason:text('reason').notNull(),beforeJson:text('before_json').notNull(),afterJson:text('after_json').notNull(),delta:integer('delta').notNull(),createdAt:integer('created_at').notNull()
},t=>[uniqueIndex('amendment_actor_request').on(t.actor,t.requestKey),uniqueIndex('amendment_booking_version').on(t.bookingId,t.version)]);
export const documentArchives=sqliteTable('document_archives',{
 id:text('id').primaryKey(),bookingId:text('booking_id').notNull(),edition:integer('edition').notNull(),record:text('record').notNull(),supersededAt:integer('superseded_at').notNull(),amendmentId:text('amendment_id').notNull()
},t=>[uniqueIndex('document_archive_edition').on(t.bookingId,t.edition)]);

export const changeRequests=sqliteTable('change_requests',{
 id:text('id').primaryKey(),bookingId:text('booking_id').notNull(),creatorId:text('creator_id').notNull(),requestKey:text('request_key').notNull(),fingerprint:text('fingerprint').notNull(),reason:text('reason').notNull(),desired:text('desired').notNull(),status:text('status').notNull(),baseVersion:integer('base_version').notNull(),revision:integer('revision').notNull(),proposal:text('proposal').notNull(),termsHash:text('terms_hash').notNull(),expiresAt:integer('expires_at').notNull(),consentAnswers:text('consent_answers').notNull(),reviewReason:text('review_reason').notNull(),createdAt:integer('created_at').notNull(),updatedAt:integer('updated_at').notNull()
},t=>[uniqueIndex('change_create_key').on(t.creatorId,t.requestKey),uniqueIndex('change_one_open').on(t.bookingId).where(sql`status IN ('PENDING','AWAITING_CONSENT','CONSENTED')`),index('change_status_updated').on(t.status,t.updatedAt)]);
export const changeEvents=sqliteTable('change_events',{
 id:text('id').primaryKey(),requestId:text('request_id').notNull(),requestKey:text('request_key').notNull(),fingerprint:text('fingerprint').notNull(),operation:text('operation').notNull(),fromStatus:text('from_status').notNull(),toStatus:text('to_status').notNull(),revision:integer('revision').notNull(),reason:text('reason').notNull(),data:text('data').notNull(),actor:text('actor').notNull(),actorKind:text('actor_kind').notNull(),createdAt:integer('created_at').notNull()
},t=>[uniqueIndex('change_event_key').on(t.requestId,t.requestKey),uniqueIndex('change_event_revision').on(t.requestId,t.revision)]);

export const orderQuotes=sqliteTable('order_quotes',{
 id:text('id').primaryKey(),ownerId:text('owner_id').notNull(),agencyId:text('agency_id'),agentAccountId:text('agent_account_id'),document:text('document').notNull(),commerceRevision:integer('commerce_revision').notNull(),expiresAt:integer('expires_at').notNull(),createdAt:integer('created_at').notNull()
});
export const orders=sqliteTable('orders',{
 id:text('id').primaryKey(),reference:text('reference').notNull().unique(),ownerId:text('owner_id').notNull(),agencyId:text('agency_id'),agentAccountId:text('agent_account_id'),quoteId:text('quote_id').notNull().unique(),requestKey:text('request_key').notNull(),fingerprint:text('fingerprint').notNull(),originalTotal:integer('original_total').notNull(),contact:text('contact').notNull(),createdAt:integer('created_at').notNull()
},t=>[uniqueIndex('order_owner_request').on(t.ownerId,t.requestKey),index('order_agency_created').on(t.agencyId,t.createdAt)]);
export const orderItems=sqliteTable('order_items',{
 orderId:text('order_id').notNull(),bookingId:text('booking_id').notNull().unique(),position:integer('position').notNull(),lineKey:text('line_key').notNull()
},t=>[uniqueIndex('order_item_position').on(t.orderId,t.position),uniqueIndex('order_item_key').on(t.orderId,t.lineKey)]);

export const orderOperations=sqliteTable('order_operations',{
 id:text('id').primaryKey(),orderId:text('order_id').notNull(),actor:text('actor').notNull(),requestKey:text('request_key').notNull(),fingerprint:text('fingerprint').notNull(),operation:text('operation').notNull(),reason:text('reason').notNull(),beforeVersions:text('before_versions').notNull(),result:text('result').notNull(),createdAt:integer('created_at').notNull()
},t=>[uniqueIndex('order_operation_request').on(t.actor,t.requestKey),index('order_operation_parent').on(t.orderId,t.createdAt)]);
export const orderDocuments=sqliteTable('order_documents',{
 orderId:text('order_id').primaryKey(),id:text('id').notNull().unique(),fingerprint:text('fingerprint').notNull(),edition:integer('edition').notNull(),status:text('status').notNull(),revision:integer('revision').notNull(),allowConfirmation:integer('allow_confirmation').notNull(),allowInvoice:integer('allow_invoice').notNull(),issuedAt:integer('issued_at').notNull(),updatedAt:integer('updated_at').notNull(),issuerSnapshot:text('issuer_snapshot').notNull(),orderSnapshot:text('order_snapshot').notNull(),confirmationKey:text('confirmation_key').notNull(),invoiceKey:text('invoice_key').notNull(),confirmationHash:text('confirmation_hash').notNull(),invoiceHash:text('invoice_hash').notNull(),confirmationSize:integer('confirmation_size').notNull(),invoiceSize:integer('invoice_size').notNull(),leaseToken:text('lease_token').notNull(),leaseUntil:integer('lease_until').notNull(),attempts:integer('attempts').notNull(),error:text('error').notNull()
});
export const orderDocumentArchives=sqliteTable('order_document_archives',{
 id:text('id').primaryKey(),orderId:text('order_id').notNull(),edition:integer('edition').notNull(),record:text('record').notNull(),supersededAt:integer('superseded_at').notNull()
},t=>[uniqueIndex('order_archive_edition').on(t.orderId,t.edition)]);

export const carts=sqliteTable('carts',{
 ownerId:text('owner_id').primaryKey(),document:text('document').notNull(),revision:integer('revision').notNull(),expiresAt:integer('expires_at').notNull(),updatedAt:integer('updated_at').notNull(),clearedReason:text('cleared_reason').notNull(),lastCheckout:text('last_checkout').notNull()
});
export const cartMutations=sqliteTable('cart_mutations',{
 id:text('id').primaryKey(),ownerId:text('owner_id').notNull(),requestKey:text('request_key').notNull(),fingerprint:text('fingerprint').notNull(),operation:text('operation').notNull(),result:text('result').notNull(),createdAt:integer('created_at').notNull()
},t=>[uniqueIndex('cart_owner_request').on(t.ownerId,t.requestKey),index('cart_owner_created').on(t.ownerId,t.createdAt)]);


export const purchaseOrders=sqliteTable('purchase_orders',{
 id:text('id').primaryKey(),code:text('code').notNull().unique(),bookingId:text('booking_id').notNull(),supplierId:text('supplier_id').notNull(),resourceId:text('resource_id').notNull(),status:text('status').notNull(),revision:integer('revision').notNull(),bookingVersion:integer('booking_version').notNull(),currency:text('currency').notNull(),costMinor:integer('cost_minor').notNull(),chargeMinor:integer('charge_minor').notNull(),costKrw:integer('cost_krw').notNull(),chargeKrw:integer('charge_krw').notNull(),dueOn:text('due_on').notNull(),document:text('document').notNull(),createdAt:integer('created_at').notNull(),updatedAt:integer('updated_at').notNull()
},t=>[index('purchase_booking').on(t.bookingId,t.createdAt),index('purchase_supplier_status').on(t.supplierId,t.status,t.dueOn)]);
export const purchaseEvents=sqliteTable('purchase_events',{
 id:text('id').primaryKey(),targetKind:text('target_kind').notNull(),targetId:text('target_id').notNull(),operation:text('operation').notNull(),actor:text('actor').notNull(),requestKey:text('request_key').notNull(),fingerprint:text('fingerprint').notNull(),reason:text('reason').notNull(),beforeJson:text('before_json').notNull(),afterJson:text('after_json').notNull(),result:text('result').notNull(),revision:integer('revision').notNull(),createdAt:integer('created_at').notNull()
},t=>[uniqueIndex('purchase_actor_request').on(t.actor,t.requestKey),uniqueIndex('purchase_target_revision').on(t.targetKind,t.targetId,t.revision)]);
export const supplierPayments=sqliteTable('supplier_payments',{
 id:text('id').primaryKey(),orderId:text('order_id').notNull(),type:text('type').notNull(),category:text('category').notNull(),channel:text('channel').notNull(),amountMinor:integer('amount_minor').notNull(),actualKrw:integer('actual_krw').notNull(),method:text('method').notNull(),reference:text('reference').notNull(),occurredOn:text('occurred_on').notNull(),note:text('note').notNull(),actor:text('actor').notNull(),createdAt:integer('created_at').notNull(),voidedAt:integer('voided_at').notNull(),voidReason:text('void_reason').notNull(),voidedBy:text('voided_by').notNull(),attachmentIds:text('attachment_ids').notNull().default('[]'),occurredAt:integer('occurred_at').notNull().default(0),paymentTimezone:text('payment_timezone').notNull().default('Asia/Seoul')
},t=>[index('supplier_payment_order').on(t.orderId,t.createdAt)]);
export const bookingCostReviews=sqliteTable('booking_cost_reviews',{
 bookingId:text('booking_id').primaryKey(),revision:integer('revision').notNull(),bookingVersion:integer('booking_version').notNull(),costVector:text('cost_vector').notNull(),reason:text('reason').notNull(),actor:text('actor').notNull(),reviewedAt:integer('reviewed_at').notNull()
});


export const financialFiles=sqliteTable('financial_files',{
 id:text('id').primaryKey(),targetKind:text('target_kind').notNull(),targetId:text('target_id').notNull(),bookingId:text('booking_id').notNull(),objectKey:text('object_key').notNull().unique(),mime:text('mime').notNull(),name:text('name').notNull(),bytes:integer('bytes').notNull(),sha256:text('sha256').notNull(),status:text('status').notNull(),revision:integer('revision').notNull(),uploader:text('uploader').notNull(),requestKey:text('request_key').notNull(),fingerprint:text('fingerprint').notNull(),createdAt:integer('created_at').notNull(),retiredAt:integer('retired_at').notNull(),retireReason:text('retire_reason').notNull()
},t=>[uniqueIndex('financial_file_request').on(t.uploader,t.requestKey),index('financial_file_target').on(t.targetKind,t.targetId,t.status)]);
export const financialFileLinks=sqliteTable('financial_file_links',{
 fileId:text('file_id').notNull(),kind:text('kind').notNull(),referenceId:text('reference_id').notNull(),createdAt:integer('created_at').notNull()
},t=>[uniqueIndex('financial_file_reference').on(t.fileId,t.kind,t.referenceId)]);
export const billingRecords=sqliteTable('billing_records',{
 targetKind:text('target_kind').notNull(),targetId:text('target_id').notNull(),bookingId:text('booking_id').notNull(),revision:integer('revision').notNull(),status:text('status').notNull(),billingOn:text('billing_on').notNull(),financialSnapshot:text('financial_snapshot').notNull(),document:text('document').notNull(),updatedAt:integer('updated_at').notNull(),actor:text('actor').notNull()
},t=>[uniqueIndex('billing_target').on(t.targetKind,t.targetId)]);
export const financialEvents=sqliteTable('financial_events',{
 id:text('id').primaryKey(),targetKind:text('target_kind').notNull(),targetId:text('target_id').notNull(),operation:text('operation').notNull(),actor:text('actor').notNull(),requestKey:text('request_key').notNull(),fingerprint:text('fingerprint').notNull(),reason:text('reason').notNull(),beforeJson:text('before_json').notNull(),afterJson:text('after_json').notNull(),result:text('result').notNull(),createdAt:integer('created_at').notNull()
},t=>[uniqueIndex('financial_event_request').on(t.actor,t.requestKey),index('financial_event_target').on(t.targetKind,t.targetId,t.createdAt)]);
export const supplierVouchers=sqliteTable('supplier_vouchers',{
 id:text('id').primaryKey(),orderId:text('order_id').notNull(),fingerprint:text('fingerprint').notNull(),variantKey:text('variant_key').notNull(),sourceSnapshot:text('source_snapshot').notNull(),edition:integer('edition').notNull(),locale:text('locale').notNull(),document:text('document').notNull(),issuer:text('issuer').notNull(),status:text('status').notNull(),revision:integer('revision').notNull(),objectKey:text('object_key').notNull(),sha256:text('sha256').notNull(),bytes:integer('bytes').notNull(),leaseToken:text('lease_token').notNull(),leaseUntil:integer('lease_until').notNull(),error:text('error').notNull(),createdAt:integer('created_at').notNull(),updatedAt:integer('updated_at').notNull()
},t=>[uniqueIndex('supplier_voucher_content').on(t.orderId,t.fingerprint),uniqueIndex('supplier_voucher_edition').on(t.orderId,t.edition)]);

export const agentVouchers=sqliteTable('agent_vouchers',{
 id:text('id').primaryKey(),bookingId:text('booking_id').notNull(),fingerprint:text('fingerprint').notNull(),variantKey:text('variant_key').notNull(),sourceSnapshot:text('source_snapshot').notNull(),edition:integer('edition').notNull(),locale:text('locale').notNull(),document:text('document').notNull(),status:text('status').notNull(),revision:integer('revision').notNull(),objectKey:text('object_key').notNull(),sha256:text('sha256').notNull(),bytes:integer('bytes').notNull(),leaseToken:text('lease_token').notNull(),leaseUntil:integer('lease_until').notNull(),error:text('error').notNull(),createdAt:integer('created_at').notNull(),updatedAt:integer('updated_at').notNull()
},t=>[uniqueIndex('agent_voucher_content').on(t.bookingId,t.fingerprint),uniqueIndex('agent_voucher_edition').on(t.bookingId,t.edition)]);

export const agentFinancialEntries=sqliteTable('agent_financial_entries',{
 id:text('id').primaryKey(),batchId:text('batch_id').notNull().default(''),sourceCurrency:text('source_currency').notNull().default('KRW'),sourceMinor:integer('source_minor').notNull().default(0),fxMicros:integer('fx_micros').notNull().default(1000000),convertedKrw:integer('converted_krw').notNull().default(0),bookingId:text('booking_id').notNull(),bookingVersion:integer('booking_version').notNull(),category:text('category').notNull(),effect:text('effect').notNull(),amount:integer('amount').notNull(),currency:text('currency').notNull(),publicReason:text('public_reason').notNull(),internalMemo:text('internal_memo').notNull(),counterparty:text('counterparty').notNull(),reference:text('reference').notNull(),method:text('method').notNull(),occurredOn:text('occurred_on').notNull(),occurredAt:integer('occurred_at').notNull(),paymentTimezone:text('payment_timezone').notNull(),attachmentIds:text('attachment_ids').notNull(),settlementId:text('settlement_id').notNull(),actor:text('actor').notNull(),eventId:text('event_id').notNull().unique(),createdAt:integer('created_at').notNull(),voidedAt:integer('voided_at').notNull(),voidedBy:text('voided_by').notNull(),voidReason:text('void_reason').notNull()
},t=>[index('agent_journal_booking').on(t.bookingId,t.voidedAt,t.createdAt),index('agent_journal_batch').on(t.batchId,t.voidedAt)]);
export const agentFinancialReviews=sqliteTable('agent_financial_reviews',{bookingId:text('booking_id').primaryKey(),bookingVersion:integer('booking_version').notNull(),eventId:text('event_id').notNull(),actor:text('actor').notNull(),reason:text('reason').notNull(),reviewedAt:integer('reviewed_at').notNull()});

export const agentFinancialBatches=sqliteTable('agent_financial_batches',{id:text('id').primaryKey(),orderId:text('order_id').notNull(),category:text('category').notNull(),effect:text('effect').notNull(),sourceCurrency:text('source_currency').notNull(),sourceMinor:integer('source_minor').notNull(),fxMicros:integer('fx_micros').notNull(),convertedKrw:integer('converted_krw').notNull(),appliedKrw:integer('applied_krw').notNull(),allocationMode:text('allocation_mode').notNull(),allocationVector:text('allocation_vector').notNull(),document:text('document').notNull(),eventId:text('event_id').notNull().unique(),actor:text('actor').notNull(),createdAt:integer('created_at').notNull()},t=>[index('agent_batch_order').on(t.orderId,t.createdAt)]);

export const financialNotes=sqliteTable('financial_notes',{id:text('id').primaryKey(),scopeKind:text('scope_kind').notNull(),scopeId:text('scope_id').notNull(),sequence:integer('sequence').notNull(),number:text('number').notNull().unique(),eventKey:text('event_key').notNull().unique(),cause:text('cause').notNull(),signedAmount:integer('signed_amount').notNull(),document:text('document').notNull(),issuerSnapshot:text('issuer_snapshot').notNull(),status:text('status').notNull(),revision:integer('revision').notNull(),objectKey:text('object_key').notNull(),sha256:text('sha256').notNull(),bytes:integer('bytes').notNull(),leaseToken:text('lease_token').notNull(),leaseUntil:integer('lease_until').notNull(),error:text('error').notNull(),createdAt:integer('created_at').notNull(),issuedAt:integer('issued_at').notNull()},t=>[uniqueIndex('financial_note_sequence').on(t.scopeKind,t.scopeId,t.sequence)]);
export const financialNoteItems=sqliteTable('financial_note_items',{noteId:text('note_id').notNull(),bookingId:text('booking_id').notNull(),entryId:text('entry_id').notNull(),originEntryKey:text('origin_entry_key').unique(),signedAmount:integer('signed_amount').notNull(),bookingVersion:integer('booking_version').notNull()},t=>[primaryKey({columns:[t.noteId,t.bookingId]}),index('financial_note_booking').on(t.bookingId)]);
export const financialNoteInvoiceLinks=sqliteTable('financial_note_invoice_links',{noteId:text('note_id').notNull(),bookingId:text('booking_id').notNull(),documentId:text('document_id').notNull(),edition:integer('edition').notNull(),bookingVersion:integer('booking_version').notNull(),number:text('number').notNull(),objectKey:text('object_key').notNull(),sha256:text('sha256').notNull(),bytes:integer('bytes').notNull()},t=>[primaryKey({columns:[t.noteId,t.bookingId]}),index('financial_note_original_file').on(t.objectKey)]);

export const catalogTaxonomy=sqliteTable('catalog_taxonomy',{id:text('id').primaryKey(),document:text('document').notNull(),revision:integer('revision').notNull()});
export const catalogTagLinks=sqliteTable('catalog_tag_links',{productId:text('product_id').notNull(),packageId:text('package_id').notNull(),tagId:text('tag_id').notNull(),createdAt:integer('created_at').notNull()},t=>[primaryKey({columns:[t.productId,t.packageId,t.tagId]}),index('catalog_tag_link_tag').on(t.tagId,t.productId)]);
export const bookingClassifications=sqliteTable('booking_classifications',{bookingId:text('booking_id').notNull(),bookingVersion:integer('booking_version').notNull(),document:text('document').notNull(),createdAt:integer('created_at').notNull()},t=>[primaryKey({columns:[t.bookingId,t.bookingVersion]})]);

export const bookingFulfillments=sqliteTable('booking_fulfillments',{
 bookingId:text('booking_id').primaryKey(),revision:integer('revision').notNull(),bookingVersion:integer('booking_version').notNull(),state:text('state').notNull(),occurredAt:integer('occurred_at'),document:text('document').notNull(),updatedAt:integer('updated_at').notNull(),updatedBy:text('updated_by').notNull()
},t=>[index('fulfillment_state_time').on(t.state,t.occurredAt),check('fulfillment_current_valid',sql`${t.revision}>0 AND ${t.bookingVersion}>=0 AND ${t.state} IN ('UNRECORDED','COMPLETED','NO_SHOW') AND ((${t.state}='UNRECORDED' AND ${t.occurredAt} IS NULL) OR (${t.state}<>'UNRECORDED' AND ${t.occurredAt} IS NOT NULL AND ${t.occurredAt}>0)) AND json_valid(${t.document}) AND COALESCE(json_extract(${t.document},'$.state'),'')=${t.state} AND json_extract(${t.document},'$.occurredAt') IS ${t.occurredAt}`)]);
export const bookingFulfillmentEvents=sqliteTable('booking_fulfillment_events',{
 id:text('id').primaryKey(),bookingId:text('booking_id').notNull(),revision:integer('revision').notNull(),bookingVersion:integer('booking_version').notNull(),operation:text('operation').notNull(),actor:text('actor').notNull(),actorName:text('actor_name').notNull(),requestKey:text('request_key').notNull(),fingerprint:text('fingerprint').notNull(),reason:text('reason').notNull(),beforeJson:text('before_json').notNull(),afterJson:text('after_json').notNull(),createdAt:integer('created_at').notNull()
},t=>[uniqueIndex('fulfillment_actor_request').on(t.actor,t.requestKey),uniqueIndex('fulfillment_booking_revision').on(t.bookingId,t.revision),check('fulfillment_event_valid',sql`${t.revision}>0 AND ${t.bookingVersion}>=0 AND ${t.operation} IN ('record','correct','reset') AND json_valid(${t.beforeJson}) AND json_valid(${t.afterJson})`)]);
