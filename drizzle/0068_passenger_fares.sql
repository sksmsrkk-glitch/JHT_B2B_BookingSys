CREATE TABLE `fare_calendar` (
	`product_id` text NOT NULL,
	`option_id` text NOT NULL,
	`fare_id` text NOT NULL,
	`date` text NOT NULL,
	`slot_id` text NOT NULL,
	`price_minor` integer,
	`quota` integer,
	`blackout` integer DEFAULT 0 NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	`revision` integer NOT NULL,
	PRIMARY KEY(`product_id`, `option_id`, `fare_id`, `date`, `slot_id`),
	CONSTRAINT "fare_calendar_valid" CHECK(length("fare_calendar"."product_id") BETWEEN 1 AND 80 AND length("fare_calendar"."option_id") BETWEEN 1 AND 80 AND length("fare_calendar"."fare_id") BETWEEN 1 AND 80 AND length("fare_calendar"."slot_id") BETWEEN 1 AND 80 AND length("fare_calendar"."date")=10 AND "fare_calendar"."date" GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]' AND date("fare_calendar"."date",'+0 days') IS NOT NULL AND date("fare_calendar"."date",'+0 days')="fare_calendar"."date" AND ("fare_calendar"."price_minor" IS NULL OR (typeof("fare_calendar"."price_minor")='integer' AND "fare_calendar"."price_minor" BETWEEN 0 AND 10000000000)) AND ("fare_calendar"."quota" IS NULL OR (typeof("fare_calendar"."quota")='integer' AND "fare_calendar"."quota" BETWEEN 0 AND 100000)) AND "fare_calendar"."blackout" IN (0,1) AND length("fare_calendar"."note")<=1000 AND typeof("fare_calendar"."revision")='integer' AND "fare_calendar"."revision">0)
);
--> statement-breakpoint
CREATE INDEX `fare_calendar_lookup` ON `fare_calendar` (`product_id`,`option_id`,`date`,`slot_id`);--> statement-breakpoint
CREATE TABLE `fare_stock_allocations` (
	`booking_id` text NOT NULL,
	`product_id` text NOT NULL,
	`pool_id` text NOT NULL,
	`option_id` text NOT NULL,
	`slot_id` text NOT NULL,
	`date` text NOT NULL,
	`start_minute` integer NOT NULL,
	`end_minute` integer NOT NULL,
	`quantity` integer NOT NULL,
	PRIMARY KEY(`booking_id`, `pool_id`),
	FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "fare_stock_allocation_valid" CHECK(length("fare_stock_allocations"."product_id") BETWEEN 1 AND 80 AND length("fare_stock_allocations"."pool_id") BETWEEN 1 AND 80 AND length("fare_stock_allocations"."option_id") BETWEEN 1 AND 80 AND length("fare_stock_allocations"."slot_id") BETWEEN 1 AND 80 AND length("fare_stock_allocations"."date")=10 AND "fare_stock_allocations"."date" GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]' AND date("fare_stock_allocations"."date",'+0 days') IS NOT NULL AND date("fare_stock_allocations"."date",'+0 days')="fare_stock_allocations"."date" AND typeof("fare_stock_allocations"."start_minute")='integer' AND typeof("fare_stock_allocations"."end_minute")='integer' AND "fare_stock_allocations"."start_minute">=0 AND "fare_stock_allocations"."end_minute"<=1440 AND "fare_stock_allocations"."start_minute"<"fare_stock_allocations"."end_minute" AND typeof("fare_stock_allocations"."quantity")='integer' AND "fare_stock_allocations"."quantity" BETWEEN 0 AND 100000)
);
--> statement-breakpoint
CREATE INDEX `fare_allocation_pool_time` ON `fare_stock_allocations` (`product_id`,`pool_id`,`date`,`start_minute`,`end_minute`);--> statement-breakpoint
CREATE INDEX `fare_allocation_option_slot` ON `fare_stock_allocations` (`product_id`,`option_id`,`date`,`slot_id`);--> statement-breakpoint
DROP VIEW `all_stock_allocations`;--> statement-breakpoint
CREATE VIEW `all_stock_allocations` AS SELECT booking_id,product_id,pool_id,option_id,slot_id,date,start_minute,end_minute,quantity FROM stock_allocations UNION ALL SELECT booking_id,product_id,pool_id,option_id,slot_id,date,start_minute,end_minute,quantity FROM addon_allocations UNION ALL SELECT booking_id,product_id,pool_id,option_id,slot_id,date,start_minute,end_minute,quantity FROM fare_stock_allocations;