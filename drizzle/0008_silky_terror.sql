CREATE TABLE `migration_assets` (
	`id` text PRIMARY KEY NOT NULL,
	`product_id` text NOT NULL,
	`batch_id` text NOT NULL,
	`source_url` text NOT NULL,
	`kind` text NOT NULL,
	`name` text NOT NULL,
	`alt` text NOT NULL,
	`sort` integer NOT NULL,
	`status` text NOT NULL,
	`media_id` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `migration_asset_batch` ON `migration_assets` (`batch_id`,`status`);--> statement-breakpoint
CREATE TABLE `migration_jobs` (
	`id` text PRIMARY KEY NOT NULL,
	`fingerprint` text NOT NULL,
	`status` text NOT NULL,
	`source_key` text NOT NULL,
	`plan_key` text NOT NULL,
	`plan_hash` text NOT NULL,
	`source_bytes` integer NOT NULL,
	`summary` text NOT NULL,
	`report` text NOT NULL,
	`actor` text NOT NULL,
	`created_at` integer NOT NULL,
	`expected_revision` integer NOT NULL,
	`applied_revision` integer NOT NULL,
	`applied_at` integer NOT NULL,
	`rolled_back_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `migration_jobs_fingerprint_unique` ON `migration_jobs` (`fingerprint`);--> statement-breakpoint
CREATE TABLE `migration_references` (
	`source` text NOT NULL,
	`entity` text NOT NULL,
	`external_key` text NOT NULL,
	`target_id` text NOT NULL,
	`batch_id` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `migration_source_entity_key` ON `migration_references` (`source`,`entity`,`external_key`);--> statement-breakpoint
CREATE INDEX `migration_reference_target` ON `migration_references` (`target_id`);--> statement-breakpoint
CREATE INDEX `migration_reference_batch` ON `migration_references` (`batch_id`);