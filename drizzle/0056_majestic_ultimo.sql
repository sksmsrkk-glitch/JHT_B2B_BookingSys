CREATE TABLE `product_operator_events` (
	`id` text PRIMARY KEY NOT NULL,
	`product_id` text NOT NULL,
	`revision` integer NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`reason` text NOT NULL,
	`before_json` text NOT NULL,
	`after_json` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "product_operator_event_valid" CHECK("product_operator_events"."revision">0 AND json_valid("product_operator_events"."before_json") AND json_valid("product_operator_events"."after_json"))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `product_operator_request` ON `product_operator_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `product_operator_revision` ON `product_operator_events` (`product_id`,`revision`);--> statement-breakpoint
CREATE TABLE `product_operators` (
	`product_id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`revision` integer NOT NULL,
	`updated_by` text NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "product_operator_valid" CHECK("product_operators"."revision">0 AND (("product_operators"."user_id"='' AND "product_operators"."name"='') OR ("product_operators"."user_id"<>'' AND "product_operators"."name"<>'')))
);
--> statement-breakpoint
CREATE INDEX `product_operator_user` ON `product_operators` (`user_id`,`product_id`);