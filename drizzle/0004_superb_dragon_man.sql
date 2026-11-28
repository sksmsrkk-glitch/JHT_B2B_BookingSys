CREATE TABLE `booking_status_events` (
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`request_key` text NOT NULL,
	`from_status` text NOT NULL,
	`to_status` text NOT NULL,
	`reason` text NOT NULL,
	`actor` text NOT NULL,
	`created_at` integer NOT NULL,
	`version` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `booking_status_version` ON `booking_status_events` (`booking_id`,`version`);--> statement-breakpoint
CREATE UNIQUE INDEX `booking_status_request` ON `booking_status_events` (`booking_id`,`request_key`);--> statement-breakpoint
ALTER TABLE `bookings` ADD `status_version` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `bookings` ADD `status_updated_at` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `bookings` ADD `status_reason` text DEFAULT '' NOT NULL;