CREATE TABLE `cancellation_events` (
	`id` text PRIMARY KEY NOT NULL,
	`request_id` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`operation` text NOT NULL,
	`from_status` text NOT NULL,
	`to_status` text NOT NULL,
	`revision` integer NOT NULL,
	`fee` integer,
	`reason` text NOT NULL,
	`supplier_result` text NOT NULL,
	`actor` text NOT NULL,
	`actor_kind` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cancellation_event_request` ON `cancellation_events` (`request_id`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `cancellation_event_revision` ON `cancellation_events` (`request_id`,`revision`);--> statement-breakpoint
CREATE TABLE `cancellation_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`creator_id` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`reason` text NOT NULL,
	`status` text NOT NULL,
	`base_version` integer NOT NULL,
	`revision` integer NOT NULL,
	`fee` integer,
	`supplier_result` text NOT NULL,
	`review_reason` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cancellation_create_request` ON `cancellation_requests` (`creator_id`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `cancellation_one_open` ON `cancellation_requests` (`booking_id`) WHERE status IN ('PENDING','AWAITING_CONSENT','CONSENTED');--> statement-breakpoint
CREATE INDEX `cancellation_status_updated` ON `cancellation_requests` (`status`,`updated_at`);--> statement-breakpoint
ALTER TABLE `bookings` ADD `cancellation_fee` integer DEFAULT 0 NOT NULL;