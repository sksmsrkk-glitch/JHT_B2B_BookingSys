CREATE TABLE `option_calendar` (
	`product_id` text NOT NULL,
	`option_id` text NOT NULL,
	`date` text NOT NULL,
	`slot_id` text NOT NULL,
	`adult_price` integer,
	`child_price` integer,
	`infant_price` integer,
	`unit_price` integer,
	`quota` integer,
	`blackout` integer NOT NULL,
	`note` text NOT NULL,
	`revision` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `option_date_slot` ON `option_calendar` (`product_id`,`option_id`,`date`,`slot_id`);--> statement-breakpoint
CREATE TABLE `pool_calendar` (
	`product_id` text NOT NULL,
	`pool_id` text NOT NULL,
	`date` text NOT NULL,
	`capacity` integer NOT NULL,
	`blackout` integer NOT NULL,
	`note` text NOT NULL,
	`revision` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `pool_date` ON `pool_calendar` (`product_id`,`pool_id`,`date`);--> statement-breakpoint
CREATE TABLE `selling_models` (
	`product_id` text PRIMARY KEY NOT NULL,
	`document` text NOT NULL,
	`revision` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `stock_allocations` (
	`booking_id` text PRIMARY KEY NOT NULL,
	`product_id` text NOT NULL,
	`pool_id` text NOT NULL,
	`option_id` text NOT NULL,
	`slot_id` text NOT NULL,
	`date` text NOT NULL,
	`start_minute` integer NOT NULL,
	`end_minute` integer NOT NULL,
	`quantity` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `allocation_pool_time` ON `stock_allocations` (`product_id`,`pool_id`,`date`,`start_minute`,`end_minute`);--> statement-breakpoint
CREATE INDEX `allocation_option_slot` ON `stock_allocations` (`product_id`,`option_id`,`date`,`slot_id`);