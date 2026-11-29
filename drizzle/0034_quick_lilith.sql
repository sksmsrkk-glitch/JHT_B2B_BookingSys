CREATE TABLE `booking_ticket_states` (
	`booking_id` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`booking_version` integer NOT NULL,
	`current_set_id` text NOT NULL,
	`total_count` integer NOT NULL,
	`used_count` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "ticket_state_valid" CHECK("booking_ticket_states"."revision">0 AND "booking_ticket_states"."booking_version">=0 AND "booking_ticket_states"."used_count">=0 AND "booking_ticket_states"."total_count">="booking_ticket_states"."used_count" AND "booking_ticket_states"."total_count"<=100 AND ("booking_ticket_states"."current_set_id"<>'' OR "booking_ticket_states"."used_count"=0))
);
--> statement-breakpoint
CREATE TABLE `ticket_codes` (
	`id` text PRIMARY KEY NOT NULL,
	`set_id` text NOT NULL,
	`booking_id` text NOT NULL,
	`code_hash` text NOT NULL,
	`code_value` text NOT NULL,
	`ordinal` integer NOT NULL,
	`counts` text NOT NULL,
	`used` text NOT NULL,
	`revision` integer NOT NULL,
	`valid_from` integer NOT NULL,
	`valid_until` integer NOT NULL,
	`status` text NOT NULL,
	`seats` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "ticket_code_valid" CHECK("ticket_codes"."revision">0 AND "ticket_codes"."ordinal">0 AND "ticket_codes"."valid_until">"ticket_codes"."valid_from" AND "ticket_codes"."status" IN ('ACTIVE','VOID') AND json_valid("ticket_codes"."counts") AND json_valid("ticket_codes"."used") AND json_valid("ticket_codes"."seats") AND COALESCE(json_type("ticket_codes"."counts",'$.ADULT'),'')='integer' AND COALESCE(json_type("ticket_codes"."counts",'$.CHILD'),'')='integer' AND COALESCE(json_type("ticket_codes"."counts",'$.INFANT'),'')='integer' AND COALESCE(json_type("ticket_codes"."used",'$.ADULT'),'')='integer' AND COALESCE(json_type("ticket_codes"."used",'$.CHILD'),'')='integer' AND COALESCE(json_type("ticket_codes"."used",'$.INFANT'),'')='integer' AND json_extract("ticket_codes"."used",'$.ADULT') BETWEEN 0 AND json_extract("ticket_codes"."counts",'$.ADULT') AND json_extract("ticket_codes"."used",'$.CHILD') BETWEEN 0 AND json_extract("ticket_codes"."counts",'$.CHILD') AND json_extract("ticket_codes"."used",'$.INFANT') BETWEEN 0 AND json_extract("ticket_codes"."counts",'$.INFANT') AND (json_extract("ticket_codes"."counts",'$.ADULT')+json_extract("ticket_codes"."counts",'$.CHILD')+json_extract("ticket_codes"."counts",'$.INFANT')) BETWEEN 1 AND 100)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ticket_codes_code_hash_unique` ON `ticket_codes` (`code_hash`);--> statement-breakpoint
CREATE UNIQUE INDEX `ticket_code_ordinal` ON `ticket_codes` (`set_id`,`ordinal`);--> statement-breakpoint
CREATE INDEX `ticket_code_booking` ON `ticket_codes` (`booking_id`,`status`);--> statement-breakpoint
CREATE TABLE `ticket_documents` (
	`id` text PRIMARY KEY NOT NULL,
	`set_id` text NOT NULL,
	`locale` text NOT NULL,
	`status` text NOT NULL,
	`revision` integer NOT NULL,
	`object_key` text NOT NULL,
	`sha256` text NOT NULL,
	`bytes` integer NOT NULL,
	`lease_token` text NOT NULL,
	`lease_until` integer NOT NULL,
	`attempts` integer NOT NULL,
	`error` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ticket_document_variant` ON `ticket_documents` (`set_id`,`locale`);--> statement-breakpoint
CREATE TABLE `ticket_events` (
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`set_id` text NOT NULL,
	`code_id` text NOT NULL,
	`revision` integer NOT NULL,
	`operation` text NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`reason` text NOT NULL,
	`document` text NOT NULL,
	`reverses_id` text,
	`created_at` integer NOT NULL,
	CONSTRAINT "ticket_event_valid" CHECK("ticket_events"."revision">0 AND "ticket_events"."operation" IN ('ISSUE','REISSUE','VOID','REDEEM','REVERSE') AND json_valid("ticket_events"."document") AND ("ticket_events"."operation"='REVERSE')=("ticket_events"."reverses_id" IS NOT NULL))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ticket_event_request` ON `ticket_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `ticket_event_revision` ON `ticket_events` (`booking_id`,`revision`);--> statement-breakpoint
CREATE UNIQUE INDEX `ticket_event_reverse` ON `ticket_events` (`reverses_id`);--> statement-breakpoint
CREATE TABLE `ticket_lookups` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`code_hash` text NOT NULL,
	`code_id` text,
	`booking_id` text,
	`method` text NOT NULL,
	`result` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ticket_lookup_request` ON `ticket_lookups` (`actor`,`request_key`);--> statement-breakpoint
CREATE INDEX `ticket_lookup_booking` ON `ticket_lookups` (`booking_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `ticket_lookup_actor_time` ON `ticket_lookups` (`actor`,`created_at`);--> statement-breakpoint
CREATE TABLE `ticket_sets` (
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`booking_version` integer NOT NULL,
	`edition` integer NOT NULL,
	`status` text NOT NULL,
	`document` text NOT NULL,
	`fingerprint` text NOT NULL,
	`created_at` integer NOT NULL,
	`voided_at` integer NOT NULL,
	`void_reason` text NOT NULL,
	CONSTRAINT "ticket_set_valid" CHECK("ticket_sets"."edition">0 AND "ticket_sets"."booking_version">=0 AND "ticket_sets"."status" IN ('ACTIVE','VOID') AND json_valid("ticket_sets"."document"))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ticket_set_edition` ON `ticket_sets` (`booking_id`,`edition`);--> statement-breakpoint
CREATE INDEX `ticket_set_booking` ON `ticket_sets` (`booking_id`,`status`);--> statement-breakpoint
ALTER TABLE `amendment_quotes` ADD `ticket_revision` integer DEFAULT 0 NOT NULL;