CREATE TABLE `change_events` (
	`id` text PRIMARY KEY NOT NULL,
	`request_id` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`operation` text NOT NULL,
	`from_status` text NOT NULL,
	`to_status` text NOT NULL,
	`revision` integer NOT NULL,
	`reason` text NOT NULL,
	`data` text NOT NULL,
	`actor` text NOT NULL,
	`actor_kind` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `change_event_key` ON `change_events` (`request_id`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `change_event_revision` ON `change_events` (`request_id`,`revision`);--> statement-breakpoint
CREATE TABLE `change_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`creator_id` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`reason` text NOT NULL,
	`desired` text NOT NULL,
	`status` text NOT NULL,
	`base_version` integer NOT NULL,
	`revision` integer NOT NULL,
	`proposal` text NOT NULL,
	`terms_hash` text NOT NULL,
	`expires_at` integer NOT NULL,
	`consent_answers` text NOT NULL,
	`review_reason` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `change_create_key` ON `change_requests` (`creator_id`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `change_one_open` ON `change_requests` (`booking_id`) WHERE status IN ('PENDING','AWAITING_CONSENT','CONSENTED');--> statement-breakpoint
CREATE INDEX `change_status_updated` ON `change_requests` (`status`,`updated_at`);