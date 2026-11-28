CREATE TABLE `supplier_events` (
	`id` text PRIMARY KEY NOT NULL,
	`target_id` text NOT NULL,
	`supplier_id` text NOT NULL,
	`operation` text NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`reason` text NOT NULL,
	`before_json` text NOT NULL,
	`after_json` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `supplier_event_request` ON `supplier_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE INDEX `supplier_event_parent` ON `supplier_events` (`supplier_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `supplier_resource_links` (
	`resource_id` text NOT NULL,
	`product_id` text NOT NULL,
	`option_id` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `supplier_resource_target` ON `supplier_resource_links` (`resource_id`,`product_id`,`option_id`);--> statement-breakpoint
CREATE INDEX `supplier_link_product` ON `supplier_resource_links` (`product_id`,`option_id`);--> statement-breakpoint
CREATE TABLE `supplier_resources` (
	`id` text PRIMARY KEY NOT NULL,
	`supplier_id` text NOT NULL,
	`name` text NOT NULL,
	`category` text NOT NULL,
	`city` text NOT NULL,
	`supplier_sku` text NOT NULL,
	`product_code` text NOT NULL,
	`status` text NOT NULL,
	`revision` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `supplier_resource_parent` ON `supplier_resources` (`supplier_id`,`updated_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `supplier_sku_unique` ON `supplier_resources` (`supplier_id`,`supplier_sku`) WHERE supplier_sku<>'';--> statement-breakpoint
CREATE TABLE `suppliers` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`name` text NOT NULL,
	`contract_name` text NOT NULL,
	`currency` text NOT NULL,
	`country` text NOT NULL,
	`city` text NOT NULL,
	`contacts` text NOT NULL,
	`note` text NOT NULL,
	`status` text NOT NULL,
	`revision` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `suppliers_code_unique` ON `suppliers` (`code`);--> statement-breakpoint
CREATE INDEX `supplier_status_name` ON `suppliers` (`status`,`name`);