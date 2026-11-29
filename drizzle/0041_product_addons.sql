CREATE TABLE `addon_allocations` (
	`booking_id` text NOT NULL,
	`addon_id` text NOT NULL,
	`product_id` text NOT NULL,
	`pool_id` text NOT NULL,
	`option_id` text NOT NULL,
	`slot_id` text NOT NULL,
	`date` text NOT NULL,
	`start_minute` integer NOT NULL,
	`end_minute` integer NOT NULL,
	`quantity` integer NOT NULL,
	`kind` text NOT NULL,
	PRIMARY KEY(`booking_id`, `addon_id`),
	CONSTRAINT "addon_allocation_valid" CHECK("addon_allocations"."quantity">0 AND "addon_allocations"."start_minute">=0 AND "addon_allocations"."start_minute"<"addon_allocations"."end_minute" AND "addon_allocations"."end_minute"<=1440 AND "addon_allocations"."kind" IN ('DAILY','SHARED'))
);
--> statement-breakpoint
CREATE INDEX `addon_allocation_pool_time` ON `addon_allocations` (`product_id`,`pool_id`,`date`,`start_minute`,`end_minute`);--> statement-breakpoint
CREATE TABLE `addon_calendar` (
	`product_id` text NOT NULL,
	`addon_id` text NOT NULL,
	`date` text NOT NULL,
	`price` integer,
	`blackout` integer NOT NULL,
	`revision` integer NOT NULL,
	PRIMARY KEY(`product_id`, `addon_id`, `date`),
	CONSTRAINT "addon_calendar_valid" CHECK("addon_calendar"."revision">0 AND ("addon_calendar"."price" IS NULL OR "addon_calendar"."price">=0) AND "addon_calendar"."blackout" IN (0,1))
);
--> statement-breakpoint
CREATE TABLE `addon_events` (
	`id` text PRIMARY KEY NOT NULL,
	`product_id` text NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`operation` text NOT NULL,
	`reason` text NOT NULL,
	`revision` integer NOT NULL,
	`before_json` text NOT NULL,
	`after_json` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "addon_event_valid" CHECK("addon_events"."revision">0 AND "addon_events"."operation" IN ('MODEL','CALENDAR','IMPORT') AND json_valid("addon_events"."before_json") AND json_valid("addon_events"."after_json"))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `addon_actor_request` ON `addon_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `addon_product_revision` ON `addon_events` (`product_id`,`revision`);--> statement-breakpoint
CREATE TABLE `addon_pool_calendar` (
	`product_id` text NOT NULL,
	`addon_id` text NOT NULL,
	`date` text NOT NULL,
	`capacity` integer NOT NULL,
	`blackout` integer NOT NULL,
	`revision` integer NOT NULL,
	PRIMARY KEY(`product_id`, `addon_id`, `date`),
	CONSTRAINT "addon_pool_calendar_valid" CHECK("addon_pool_calendar"."revision">0 AND "addon_pool_calendar"."capacity">=0 AND "addon_pool_calendar"."blackout" IN (0,1))
);
--> statement-breakpoint
CREATE TABLE `product_addon_models` (
	`product_id` text PRIMARY KEY NOT NULL,
	`document` text NOT NULL,
	`revision` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "addon_model_valid" CHECK("product_addon_models"."revision">0 AND json_valid("product_addon_models"."document"))
);
--> statement-breakpoint
CREATE VIEW `all_stock_allocations` AS SELECT booking_id,product_id,pool_id,option_id,slot_id,date,start_minute,end_minute,quantity FROM stock_allocations UNION ALL SELECT booking_id,product_id,pool_id,option_id,slot_id,date,start_minute,end_minute,quantity FROM addon_allocations;