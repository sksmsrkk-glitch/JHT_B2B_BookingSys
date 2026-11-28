CREATE TABLE `booking_cost_reviews` (
	`booking_id` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`booking_version` integer NOT NULL,
	`cost_vector` text NOT NULL,
	`reason` text NOT NULL,
	`actor` text NOT NULL,
	`reviewed_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `purchase_events` (
	`id` text PRIMARY KEY NOT NULL,
	`target_kind` text NOT NULL,
	`target_id` text NOT NULL,
	`operation` text NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`reason` text NOT NULL,
	`before_json` text NOT NULL,
	`after_json` text NOT NULL,
	`result` text NOT NULL,
	`revision` integer NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `purchase_actor_request` ON `purchase_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `purchase_target_revision` ON `purchase_events` (`target_kind`,`target_id`,`revision`);--> statement-breakpoint
CREATE TABLE `purchase_orders` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`booking_id` text NOT NULL,
	`supplier_id` text NOT NULL,
	`resource_id` text NOT NULL,
	`status` text NOT NULL,
	`revision` integer NOT NULL,
	`booking_version` integer NOT NULL,
	`currency` text NOT NULL,
	`cost_minor` integer NOT NULL,
	`charge_minor` integer NOT NULL,
	`cost_krw` integer NOT NULL,
	`charge_krw` integer NOT NULL,
	`due_on` text NOT NULL,
	`document` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `purchase_orders_code_unique` ON `purchase_orders` (`code`);--> statement-breakpoint
CREATE INDEX `purchase_booking` ON `purchase_orders` (`booking_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `purchase_supplier_status` ON `purchase_orders` (`supplier_id`,`status`,`due_on`);--> statement-breakpoint
CREATE TABLE `supplier_payments` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`type` text NOT NULL,
	`category` text NOT NULL,
	`channel` text NOT NULL,
	`amount_minor` integer NOT NULL,
	`actual_krw` integer NOT NULL,
	`method` text NOT NULL,
	`reference` text NOT NULL,
	`occurred_on` text NOT NULL,
	`note` text NOT NULL,
	`actor` text NOT NULL,
	`created_at` integer NOT NULL,
	`voided_at` integer NOT NULL,
	`void_reason` text NOT NULL,
	`voided_by` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `supplier_payment_order` ON `supplier_payments` (`order_id`,`created_at`);