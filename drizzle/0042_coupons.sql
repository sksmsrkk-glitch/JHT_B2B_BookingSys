CREATE TABLE `coupon_events` (
	`id` text PRIMARY KEY NOT NULL,
	`coupon_id` text NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`operation` text NOT NULL,
	`reason` text NOT NULL,
	`revision` integer NOT NULL,
	`before_json` text NOT NULL,
	`after_json` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "coupon_event_valid" CHECK("coupon_events"."revision">0 AND "coupon_events"."operation" IN('DEFINITION','SETTINGS') AND json_valid("coupon_events"."before_json") AND json_valid("coupon_events"."after_json"))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `coupon_actor_request` ON `coupon_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE INDEX `coupon_event_history` ON `coupon_events` (`coupon_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `coupon_redemptions` (
	`id` text PRIMARY KEY NOT NULL,
	`coupon_id` text NOT NULL,
	`consumption_key` text NOT NULL,
	`owner_id` text NOT NULL,
	`agency_id` text,
	`code` text NOT NULL,
	`coupon_revision` integer NOT NULL,
	`discount_krw` integer NOT NULL,
	`document` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "coupon_redemption_valid" CHECK("coupon_redemptions"."coupon_revision">0 AND "coupon_redemptions"."discount_krw">0 AND json_valid("coupon_redemptions"."document"))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `coupon_redemptions_consumption_key_unique` ON `coupon_redemptions` (`consumption_key`);--> statement-breakpoint
CREATE INDEX `coupon_redemption_usage` ON `coupon_redemptions` (`coupon_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `coupon_redemption_owner` ON `coupon_redemptions` (`owner_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `coupon_redemption_time` ON `coupon_redemptions` (`created_at`,`id`);--> statement-breakpoint
CREATE TABLE `coupon_settings` (
	`id` text PRIMARY KEY NOT NULL,
	`enabled` integer NOT NULL,
	`revision` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "coupon_settings_valid" CHECK("coupon_settings"."id"='global' AND "coupon_settings"."enabled" IN(0,1) AND "coupon_settings"."revision">0)
);
--> statement-breakpoint
CREATE TABLE `coupons` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`document` text NOT NULL,
	`revision` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "coupon_definition_valid" CHECK("coupons"."revision">0 AND json_valid("coupons"."document") AND COALESCE(json_extract("coupons"."document",'$.id'),'')="coupons"."id" AND COALESCE(json_extract("coupons"."document",'$.code'),'')="coupons"."code")
);
--> statement-breakpoint
CREATE UNIQUE INDEX `coupons_code_unique` ON `coupons` (`code`);
