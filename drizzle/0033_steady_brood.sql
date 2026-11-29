CREATE TABLE `booking_export_events` (
	`id` text PRIMARY KEY NOT NULL,
	`job_id` text NOT NULL,
	`operation` text NOT NULL,
	`actor` text NOT NULL,
	`revision` integer NOT NULL,
	`document` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `booking_export_history` ON `booking_export_events` (`job_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `booking_exports` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`template_id` text NOT NULL,
	`template_revision` integer NOT NULL,
	`document` text NOT NULL,
	`status` text NOT NULL,
	`revision` integer NOT NULL,
	`row_count` integer NOT NULL,
	`snapshot_key` text NOT NULL,
	`snapshot_hash` text NOT NULL,
	`snapshot_bytes` integer NOT NULL,
	`object_key` text NOT NULL,
	`sha256` text NOT NULL,
	`bytes` integer NOT NULL,
	`lease_token` text NOT NULL,
	`lease_until` integer NOT NULL,
	`attempts` integer NOT NULL,
	`error` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	CONSTRAINT "booking_export_valid" CHECK("booking_exports"."status" IN ('QUEUED','RUNNING','READY','FAILED') AND "booking_exports"."revision">0 AND "booking_exports"."row_count">=0 AND "booking_exports"."row_count"<=2000 AND json_valid("booking_exports"."document"))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `booking_export_request` ON `booking_exports` (`owner_id`,`request_key`);--> statement-breakpoint
CREATE INDEX `booking_export_owner_time` ON `booking_exports` (`owner_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `export_template_versions` (
	`id` text PRIMARY KEY NOT NULL,
	`template_id` text NOT NULL,
	`revision` integer NOT NULL,
	`document` text NOT NULL,
	`actor` text NOT NULL,
	`reason` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `export_template_revision` ON `export_template_versions` (`template_id`,`revision`);--> statement-breakpoint
CREATE UNIQUE INDEX `export_template_request` ON `export_template_versions` (`actor`,`request_key`);--> statement-breakpoint
CREATE TABLE `export_templates` (
	`id` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`status` text NOT NULL,
	`document` text NOT NULL,
	`updated_at` integer NOT NULL,
	`updated_by` text NOT NULL,
	CONSTRAINT "export_template_valid" CHECK("export_templates"."revision">0 AND "export_templates"."status" IN ('ACTIVE','DISABLED') AND json_valid("export_templates"."document"))
);
