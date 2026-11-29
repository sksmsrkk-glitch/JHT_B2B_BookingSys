CREATE TABLE `supplier_ticket_allocations` (
	`id` text PRIMARY KEY NOT NULL,
	`template_id` text NOT NULL,
	`booking_id` text NOT NULL,
	`booking_version` integer NOT NULL,
	`status` text NOT NULL,
	`document` text NOT NULL,
	`created_at` integer NOT NULL,
	`retired_at` integer NOT NULL,
	CONSTRAINT "supplier_ticket_allocation_valid" CHECK("supplier_ticket_allocations"."booking_version">=0 AND "supplier_ticket_allocations"."status" IN ('ACTIVE','RETIRED') AND json_valid("supplier_ticket_allocations"."document"))
);
--> statement-breakpoint
CREATE INDEX `supplier_ticket_allocation_booking` ON `supplier_ticket_allocations` (`booking_id`,`status`);--> statement-breakpoint
CREATE INDEX `supplier_ticket_allocation_template` ON `supplier_ticket_allocations` (`template_id`,`created_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `supplier_ticket_one_active_allocation` ON `supplier_ticket_allocations` (`template_id`,`booking_id`) WHERE "supplier_ticket_allocations"."status"='ACTIVE';--> statement-breakpoint
CREATE TABLE `supplier_ticket_batches` (
	`id` text PRIMARY KEY NOT NULL,
	`template_id` text NOT NULL,
	`label` text NOT NULL,
	`purchase_reference` text NOT NULL,
	`valid_from` integer NOT NULL,
	`valid_until` integer NOT NULL,
	`document` text NOT NULL,
	`status` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "supplier_ticket_batch_valid" CHECK("supplier_ticket_batches"."valid_until">"supplier_ticket_batches"."valid_from" AND "supplier_ticket_batches"."status" IN ('ACTIVE','INACTIVE') AND json_valid("supplier_ticket_batches"."document"))
);
--> statement-breakpoint
CREATE INDEX `supplier_ticket_batch_template` ON `supplier_ticket_batches` (`template_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `supplier_ticket_events` (
	`id` text PRIMARY KEY NOT NULL,
	`template_id` text NOT NULL,
	`operation` text NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`reason` text NOT NULL,
	`evidence` text NOT NULL,
	`document` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "supplier_ticket_event_valid" CHECK(json_valid("supplier_ticket_events"."document"))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `supplier_ticket_event_request` ON `supplier_ticket_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE INDEX `supplier_ticket_event_template` ON `supplier_ticket_events` (`template_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `supplier_ticket_items` (
	`id` text PRIMARY KEY NOT NULL,
	`template_id` text NOT NULL,
	`batch_id` text NOT NULL,
	`supplier_id` text NOT NULL,
	`code_hash` text NOT NULL,
	`code_value` text NOT NULL,
	`category` text NOT NULL,
	`status` text NOT NULL,
	`allocation_id` text,
	`created_at` integer NOT NULL,
	CONSTRAINT "supplier_ticket_item_valid" CHECK("supplier_ticket_items"."status" IN ('FREE','ISSUED','QUARANTINED','VOID') AND "supplier_ticket_items"."category" IN ('ORDER','ADULT','CHILD','INFANT') AND ("supplier_ticket_items"."status"='ISSUED')=("supplier_ticket_items"."allocation_id" IS NOT NULL))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `supplier_ticket_external_code` ON `supplier_ticket_items` (`supplier_id`,`code_hash`);--> statement-breakpoint
CREATE INDEX `supplier_ticket_item_stock` ON `supplier_ticket_items` (`template_id`,`status`,`category`,`batch_id`);--> statement-breakpoint
CREATE INDEX `supplier_ticket_item_allocation` ON `supplier_ticket_items` (`allocation_id`);--> statement-breakpoint
CREATE TABLE `supplier_ticket_templates` (
	`id` text PRIMARY KEY NOT NULL,
	`resource_id` text NOT NULL,
	`name` text NOT NULL,
	`unit` text NOT NULL,
	`low_stock` integer NOT NULL,
	`status` text NOT NULL,
	`revision` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "supplier_ticket_template_valid" CHECK("supplier_ticket_templates"."revision">0 AND "supplier_ticket_templates"."low_stock" BETWEEN 0 AND 1000000 AND "supplier_ticket_templates"."status" IN ('ACTIVE','INACTIVE') AND "supplier_ticket_templates"."unit" IN ('ORDER','TRAVELER'))
);
--> statement-breakpoint
CREATE INDEX `supplier_ticket_template_resource` ON `supplier_ticket_templates` (`resource_id`);