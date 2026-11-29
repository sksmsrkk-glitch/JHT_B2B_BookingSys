CREATE TABLE `supplier_order_file_events` (
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`revision` integer NOT NULL,
	`operation` text NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`reason` text NOT NULL,
	`document` text NOT NULL,
	`result` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "supplier_original_event_valid" CHECK("supplier_order_file_events"."revision">0 AND "supplier_order_file_events"."operation" IN ('UPLOAD','ISSUE','RETIRE','DISCARD') AND json_valid("supplier_order_file_events"."document") AND json_valid("supplier_order_file_events"."result"))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `supplier_original_event_revision` ON `supplier_order_file_events` (`booking_id`,`revision`);--> statement-breakpoint
CREATE UNIQUE INDEX `supplier_original_request` ON `supplier_order_file_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE TABLE `supplier_order_file_sets` (
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`booking_version` integer NOT NULL,
	`edition` integer NOT NULL,
	`status` text NOT NULL,
	`document` text NOT NULL,
	`created_at` integer NOT NULL,
	`retired_at` integer NOT NULL,
	CONSTRAINT "supplier_original_set_valid" CHECK("supplier_order_file_sets"."booking_version">=0 AND "supplier_order_file_sets"."edition">0 AND "supplier_order_file_sets"."status" IN ('ACTIVE','RETIRED') AND json_valid("supplier_order_file_sets"."document"))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `supplier_original_edition` ON `supplier_order_file_sets` (`booking_id`,`edition`);--> statement-breakpoint
CREATE UNIQUE INDEX `supplier_original_current` ON `supplier_order_file_sets` (`booking_id`) WHERE "supplier_order_file_sets"."status"='ACTIVE';--> statement-breakpoint
CREATE TABLE `supplier_order_files` (
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`booking_version` integer NOT NULL,
	`binding` text NOT NULL,
	`object_key` text NOT NULL,
	`mime` text NOT NULL,
	`name` text NOT NULL,
	`bytes` integer NOT NULL,
	`sha256` text NOT NULL,
	`uploader` text NOT NULL,
	`created_at` integer NOT NULL,
	`retired_at` integer NOT NULL,
	CONSTRAINT "supplier_original_valid" CHECK("supplier_order_files"."booking_version">=0 AND "supplier_order_files"."bytes" BETWEEN 12 AND 10485760 AND json_valid("supplier_order_files"."binding") AND length("supplier_order_files"."sha256")=64 AND "supplier_order_files"."mime" IN ('application/pdf','image/png','image/jpeg'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `supplier_order_files_object_key_unique` ON `supplier_order_files` (`object_key`);--> statement-breakpoint
CREATE INDEX `supplier_original_booking` ON `supplier_order_files` (`booking_id`,`retired_at`);