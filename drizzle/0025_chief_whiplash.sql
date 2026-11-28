CREATE TABLE `agent_financial_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`booking_version` integer NOT NULL,
	`category` text NOT NULL,
	`effect` text NOT NULL,
	`amount` integer NOT NULL,
	`currency` text NOT NULL,
	`public_reason` text NOT NULL,
	`internal_memo` text NOT NULL,
	`counterparty` text NOT NULL,
	`reference` text NOT NULL,
	`method` text NOT NULL,
	`occurred_on` text NOT NULL,
	`occurred_at` integer NOT NULL,
	`payment_timezone` text NOT NULL,
	`attachment_ids` text NOT NULL,
	`settlement_id` text NOT NULL,
	`actor` text NOT NULL,
	`event_id` text NOT NULL,
	`created_at` integer NOT NULL,
	`voided_at` integer NOT NULL,
	`voided_by` text NOT NULL,
	`void_reason` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `agent_financial_entries_event_id_unique` ON `agent_financial_entries` (`event_id`);--> statement-breakpoint
CREATE INDEX `agent_journal_booking` ON `agent_financial_entries` (`booking_id`,`voided_at`,`created_at`);--> statement-breakpoint
CREATE TABLE `agent_financial_reviews` (
	`booking_id` text PRIMARY KEY NOT NULL,
	`booking_version` integer NOT NULL,
	`event_id` text NOT NULL,
	`actor` text NOT NULL,
	`reason` text NOT NULL,
	`reviewed_at` integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE `settlement_entries` ADD `journal_id` text DEFAULT '' NOT NULL;