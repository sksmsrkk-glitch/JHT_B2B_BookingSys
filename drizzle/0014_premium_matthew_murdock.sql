ALTER TABLE `migration_assets` ADD `verified_at` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `migration_assets` ADD `linked_revision` integer DEFAULT 0 NOT NULL;