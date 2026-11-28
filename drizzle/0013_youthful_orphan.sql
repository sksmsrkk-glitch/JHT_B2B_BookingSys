ALTER TABLE `migration_assets` ADD `revision` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `migration_assets` ADD `lease_token` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `migration_assets` ADD `lease_until` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `migration_assets` ADD `error` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `migration_assets` ADD `sha256` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `migration_assets` ADD `bytes` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `migration_assets` ADD `mime` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `migration_assets` ADD `method` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `migration_jobs` ADD `assets_finalized_at` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `product_media` ADD `placement` text DEFAULT 'GALLERY' NOT NULL;