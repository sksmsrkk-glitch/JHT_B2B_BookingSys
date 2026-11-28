CREATE TABLE `staff_accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`email` text NOT NULL,
	`name` text NOT NULL,
	`role_id` text NOT NULL,
	`status` text NOT NULL,
	`invite_hash` text NOT NULL,
	`invite_expires_at` integer NOT NULL,
	`revision` integer NOT NULL,
	`request_key` text NOT NULL,
	`request_fingerprint` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `staff_accounts_user_id_unique` ON `staff_accounts` (`user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `staff_accounts_email_unique` ON `staff_accounts` (`email`);--> statement-breakpoint
CREATE UNIQUE INDEX `staff_accounts_request_key_unique` ON `staff_accounts` (`request_key`);--> statement-breakpoint
CREATE INDEX `staff_subject_status` ON `staff_accounts` (`user_id`,`status`);--> statement-breakpoint
CREATE TABLE `staff_events` (
	`id` text PRIMARY KEY NOT NULL,
	`target_id` text NOT NULL,
	`operation` text NOT NULL,
	`actor` text NOT NULL,
	`detail` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `staff_event_target` ON `staff_events` (`target_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `staff_roles` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text NOT NULL,
	`permissions` text NOT NULL,
	`status` text NOT NULL,
	`revision` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
