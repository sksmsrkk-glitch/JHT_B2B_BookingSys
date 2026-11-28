CREATE TABLE `billing_records` (
	`target_kind` text NOT NULL,
	`target_id` text NOT NULL,
	`booking_id` text NOT NULL,
	`revision` integer NOT NULL,
	`status` text NOT NULL,
	`billing_on` text NOT NULL,
	`financial_snapshot` text NOT NULL,
	`document` text NOT NULL,
	`updated_at` integer NOT NULL,
	`actor` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `billing_target` ON `billing_records` (`target_kind`,`target_id`);--> statement-breakpoint
CREATE TABLE `financial_events` (
	`id` text PRIMARY KEY NOT NULL,
	`target_kind` text NOT NULL,
	`target_id` text NOT NULL,
	`operation` text NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`reason` text NOT NULL,
	`before_json` text NOT NULL,
	`after_json` text NOT NULL,
	`result` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `financial_event_request` ON `financial_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE INDEX `financial_event_target` ON `financial_events` (`target_kind`,`target_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `financial_file_links` (
	`file_id` text NOT NULL,
	`kind` text NOT NULL,
	`reference_id` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `financial_file_reference` ON `financial_file_links` (`file_id`,`kind`,`reference_id`);--> statement-breakpoint
CREATE TABLE `financial_files` (
	`id` text PRIMARY KEY NOT NULL,
	`target_kind` text NOT NULL,
	`target_id` text NOT NULL,
	`booking_id` text NOT NULL,
	`object_key` text NOT NULL,
	`mime` text NOT NULL,
	`name` text NOT NULL,
	`bytes` integer NOT NULL,
	`sha256` text NOT NULL,
	`status` text NOT NULL,
	`revision` integer NOT NULL,
	`uploader` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`created_at` integer NOT NULL,
	`retired_at` integer NOT NULL,
	`retire_reason` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `financial_files_object_key_unique` ON `financial_files` (`object_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `financial_file_request` ON `financial_files` (`uploader`,`request_key`);--> statement-breakpoint
CREATE INDEX `financial_file_target` ON `financial_files` (`target_kind`,`target_id`,`status`);--> statement-breakpoint
CREATE TABLE `supplier_vouchers` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`fingerprint` text NOT NULL,
	`variant_key` text NOT NULL,
	`source_snapshot` text NOT NULL,
	`edition` integer NOT NULL,
	`locale` text NOT NULL,
	`document` text NOT NULL,
	`issuer` text NOT NULL,
	`status` text NOT NULL,
	`revision` integer NOT NULL,
	`object_key` text NOT NULL,
	`sha256` text NOT NULL,
	`bytes` integer NOT NULL,
	`lease_token` text NOT NULL,
	`lease_until` integer NOT NULL,
	`error` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `supplier_voucher_content` ON `supplier_vouchers` (`order_id`,`fingerprint`);--> statement-breakpoint
CREATE UNIQUE INDEX `supplier_voucher_edition` ON `supplier_vouchers` (`order_id`,`edition`);--> statement-breakpoint
ALTER TABLE `settlement_entries` ADD `attachment_ids` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `settlement_entries` ADD `occurred_at` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `settlement_entries` ADD `payment_timezone` text DEFAULT 'Asia/Seoul' NOT NULL;--> statement-breakpoint
ALTER TABLE `supplier_payments` ADD `attachment_ids` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `supplier_payments` ADD `occurred_at` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `supplier_payments` ADD `payment_timezone` text DEFAULT 'Asia/Seoul' NOT NULL;