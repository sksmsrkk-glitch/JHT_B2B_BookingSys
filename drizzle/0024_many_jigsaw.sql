CREATE TABLE `agent_vouchers` (
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`fingerprint` text NOT NULL,
	`variant_key` text NOT NULL,
	`source_snapshot` text NOT NULL,
	`edition` integer NOT NULL,
	`locale` text NOT NULL,
	`document` text NOT NULL,
	`status` text NOT NULL,
	`revision` integer NOT NULL,
	`object_key` text NOT NULL,
	`sha256` text NOT NULL,
	`bytes` integer NOT NULL,
	`lease_token` text NOT NULL,
	`lease_until` integer NOT NULL,
	`error` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `agent_voucher_content` ON `agent_vouchers` (`booking_id`,`fingerprint`);--> statement-breakpoint
CREATE UNIQUE INDEX `agent_voucher_edition` ON `agent_vouchers` (`booking_id`,`edition`);