CREATE TABLE `bookings` (
	`id` text PRIMARY KEY NOT NULL,
	`reference` text NOT NULL,
	`owner_id` text NOT NULL,
	`quote_id` text NOT NULL,
	`idempotency_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`status` text NOT NULL,
	`product_id` text NOT NULL,
	`product_title` text NOT NULL,
	`service_date` text NOT NULL,
	`travelers` integer NOT NULL,
	`currency` text NOT NULL,
	`total` integer NOT NULL,
	`contact_name` text NOT NULL,
	`contact_email` text NOT NULL,
	`partner_reference` text NOT NULL,
	`note` text NOT NULL,
	`snapshot` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `bookings_reference_unique` ON `bookings` (`reference`);--> statement-breakpoint
CREATE UNIQUE INDEX `bookings_quote_id_unique` ON `bookings` (`quote_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `booking_idempotency` ON `bookings` (`owner_id`,`idempotency_key`);--> statement-breakpoint
CREATE INDEX `booking_owner_date` ON `bookings` (`owner_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `chat_limits` (
	`id` text PRIMARY KEY NOT NULL,
	`count` integer NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `inquiries` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`contact_email` text NOT NULL,
	`message` text NOT NULL,
	`status` text NOT NULL,
	`created_at` integer NOT NULL,
	`request_key` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `inquiry_request` ON `inquiries` (`owner_id`,`request_key`);--> statement-breakpoint
CREATE TABLE `quotes` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`product_id` text NOT NULL,
	`snapshot` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL
);
