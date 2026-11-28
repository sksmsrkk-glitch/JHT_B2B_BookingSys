CREATE TABLE `amendment_quotes` (
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`actor` text NOT NULL,
	`base_version` integer NOT NULL,
	`commerce_revision` integer NOT NULL,
	`dispatch_revision` integer NOT NULL,
	`snapshot` text NOT NULL,
	`contact` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `amendment_quote_booking` ON `amendment_quotes` (`booking_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `booking_amendments` (
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`quote_id` text NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`version` integer NOT NULL,
	`reason` text NOT NULL,
	`before_json` text NOT NULL,
	`after_json` text NOT NULL,
	`delta` integer NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `booking_amendments_quote_id_unique` ON `booking_amendments` (`quote_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `amendment_actor_request` ON `booking_amendments` (`actor`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `amendment_booking_version` ON `booking_amendments` (`booking_id`,`version`);--> statement-breakpoint
CREATE TABLE `booking_originals` (
	`booking_id` text PRIMARY KEY NOT NULL,
	`document` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `document_archives` (
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`edition` integer NOT NULL,
	`record` text NOT NULL,
	`superseded_at` integer NOT NULL,
	`amendment_id` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `document_archive_edition` ON `document_archives` (`booking_id`,`edition`);--> statement-breakpoint
ALTER TABLE `booking_documents` ADD `edition` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `booking_status_events` ADD `operation` text DEFAULT 'STATUS' NOT NULL;--> statement-breakpoint
ALTER TABLE `booking_status_events` ADD `amendment_id` text DEFAULT '' NOT NULL;