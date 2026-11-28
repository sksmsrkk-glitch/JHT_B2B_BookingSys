CREATE TABLE `order_items` (
	`order_id` text NOT NULL,
	`booking_id` text NOT NULL,
	`position` integer NOT NULL,
	`line_key` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `order_items_booking_id_unique` ON `order_items` (`booking_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `order_item_position` ON `order_items` (`order_id`,`position`);--> statement-breakpoint
CREATE UNIQUE INDEX `order_item_key` ON `order_items` (`order_id`,`line_key`);--> statement-breakpoint
CREATE TABLE `order_quotes` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`agency_id` text,
	`agent_account_id` text,
	`document` text NOT NULL,
	`commerce_revision` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `orders` (
	`id` text PRIMARY KEY NOT NULL,
	`reference` text NOT NULL,
	`owner_id` text NOT NULL,
	`agency_id` text,
	`agent_account_id` text,
	`quote_id` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`original_total` integer NOT NULL,
	`contact` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `orders_reference_unique` ON `orders` (`reference`);--> statement-breakpoint
CREATE UNIQUE INDEX `orders_quote_id_unique` ON `orders` (`quote_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `order_owner_request` ON `orders` (`owner_id`,`request_key`);--> statement-breakpoint
CREATE INDEX `order_agency_created` ON `orders` (`agency_id`,`created_at`);