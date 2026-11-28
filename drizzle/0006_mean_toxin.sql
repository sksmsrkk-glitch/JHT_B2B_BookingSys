CREATE TABLE `partner_accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`agency_id` text NOT NULL,
	`user_id` text,
	`email` text NOT NULL,
	`name` text NOT NULL,
	`role` text NOT NULL,
	`code` text NOT NULL,
	`slot` integer NOT NULL,
	`status` text NOT NULL,
	`invite_hash` text NOT NULL,
	`invite_expires_at` integer NOT NULL,
	`request_key` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `partner_accounts_user_id_unique` ON `partner_accounts` (`user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `partner_accounts_email_unique` ON `partner_accounts` (`email`);--> statement-breakpoint
CREATE UNIQUE INDEX `partner_accounts_code_unique` ON `partner_accounts` (`code`);--> statement-breakpoint
CREATE UNIQUE INDEX `partner_agency_slot` ON `partner_accounts` (`agency_id`,`slot`);--> statement-breakpoint
CREATE UNIQUE INDEX `partner_account_request` ON `partner_accounts` (`agency_id`,`request_key`);--> statement-breakpoint
CREATE INDEX `partner_subject` ON `partner_accounts` (`user_id`,`status`);--> statement-breakpoint
CREATE TABLE `partner_agencies` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`name` text NOT NULL,
	`country` text NOT NULL,
	`business_number` text NOT NULL,
	`website` text NOT NULL,
	`phone` text NOT NULL,
	`applicant_id` text NOT NULL,
	`status` text NOT NULL,
	`reason` text NOT NULL,
	`revision` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`reviewed_by` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `partner_agencies_code_unique` ON `partner_agencies` (`code`);--> statement-breakpoint
CREATE UNIQUE INDEX `partner_agencies_applicant_id_unique` ON `partner_agencies` (`applicant_id`);--> statement-breakpoint
CREATE TABLE `partner_events` (
	`id` text PRIMARY KEY NOT NULL,
	`agency_id` text NOT NULL,
	`account_id` text NOT NULL,
	`operation` text NOT NULL,
	`actor` text NOT NULL,
	`reason` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `partner_event_agency` ON `partner_events` (`agency_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `product_translations` (
	`product_id` text NOT NULL,
	`locale` text NOT NULL,
	`source_hash` text NOT NULL,
	`fields` text NOT NULL,
	`status` text NOT NULL,
	`revision` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`updated_by` text NOT NULL,
	`model` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `product_translation_locale` ON `product_translations` (`product_id`,`locale`);--> statement-breakpoint
CREATE TABLE `settlement_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`type` text NOT NULL,
	`amount` integer NOT NULL,
	`currency` text NOT NULL,
	`method` text NOT NULL,
	`reference` text NOT NULL,
	`note` text NOT NULL,
	`occurred_on` text NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`created_at` integer NOT NULL,
	`voided_at` integer NOT NULL,
	`voided_by` text NOT NULL,
	`void_reason` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `settlement_entries_request_key_unique` ON `settlement_entries` (`request_key`);--> statement-breakpoint
CREATE INDEX `settlement_booking_active` ON `settlement_entries` (`booking_id`,`voided_at`);--> statement-breakpoint
CREATE INDEX `settlement_occurred` ON `settlement_entries` (`occurred_on`);--> statement-breakpoint
ALTER TABLE `bookings` ADD `agency_id` text;--> statement-breakpoint
ALTER TABLE `bookings` ADD `agent_account_id` text;--> statement-breakpoint
ALTER TABLE `quotes` ADD `agency_id` text;--> statement-breakpoint
ALTER TABLE `quotes` ADD `agent_account_id` text;