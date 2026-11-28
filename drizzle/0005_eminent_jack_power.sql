CREATE TABLE `booking_documents` (
	`booking_id` text PRIMARY KEY NOT NULL,
	`id` text NOT NULL,
	`confirmation_version` integer NOT NULL,
	`status` text NOT NULL,
	`revision` integer NOT NULL,
	`issued_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`issuer_snapshot` text NOT NULL,
	`booking_snapshot` text NOT NULL,
	`confirmation_key` text NOT NULL,
	`invoice_key` text NOT NULL,
	`confirmation_hash` text NOT NULL,
	`invoice_hash` text NOT NULL,
	`confirmation_size` integer NOT NULL,
	`invoice_size` integer NOT NULL,
	`lease_token` text NOT NULL,
	`lease_until` integer NOT NULL,
	`attempts` integer NOT NULL,
	`error` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `booking_documents_id_unique` ON `booking_documents` (`id`);--> statement-breakpoint
CREATE TABLE `booking_emails` (
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`document_id` text NOT NULL,
	`request_key` text NOT NULL,
	`sequence` integer NOT NULL,
	`status` text NOT NULL,
	`recipient` text NOT NULL,
	`subject` text NOT NULL,
	`body` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`sent_at` integer NOT NULL,
	`lease_token` text NOT NULL,
	`lease_until` integer NOT NULL,
	`provider_id` text NOT NULL,
	`error` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `email_booking_request` ON `booking_emails` (`booking_id`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `email_booking_sequence` ON `booking_emails` (`booking_id`,`sequence`);--> statement-breakpoint
CREATE TABLE `document_settings` (
	`id` text PRIMARY KEY NOT NULL,
	`document` text NOT NULL,
	`revision` integer NOT NULL,
	`updated_at` integer NOT NULL
);
