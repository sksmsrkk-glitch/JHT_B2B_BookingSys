CREATE TABLE `cart_mutations` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`operation` text NOT NULL,
	`result` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cart_owner_request` ON `cart_mutations` (`owner_id`,`request_key`);--> statement-breakpoint
CREATE INDEX `cart_owner_created` ON `cart_mutations` (`owner_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `carts` (
	`owner_id` text PRIMARY KEY NOT NULL,
	`document` text NOT NULL,
	`revision` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`cleared_reason` text NOT NULL,
	`last_checkout` text NOT NULL
);
