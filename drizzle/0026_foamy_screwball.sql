CREATE TABLE `agent_financial_batches` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`category` text NOT NULL,
	`effect` text NOT NULL,
	`source_currency` text NOT NULL,
	`source_minor` integer NOT NULL,
	`fx_micros` integer NOT NULL,
	`converted_krw` integer NOT NULL,
	`applied_krw` integer NOT NULL,
	`allocation_mode` text NOT NULL,
	`allocation_vector` text NOT NULL,
	`document` text NOT NULL,
	`event_id` text NOT NULL,
	`actor` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `agent_financial_batches_event_id_unique` ON `agent_financial_batches` (`event_id`);--> statement-breakpoint
CREATE INDEX `agent_batch_order` ON `agent_financial_batches` (`order_id`,`created_at`);--> statement-breakpoint
ALTER TABLE `agent_financial_entries` ADD `batch_id` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `agent_financial_entries` ADD `source_currency` text DEFAULT 'KRW' NOT NULL;--> statement-breakpoint
ALTER TABLE `agent_financial_entries` ADD `source_minor` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `agent_financial_entries` ADD `fx_micros` integer DEFAULT 1000000 NOT NULL;--> statement-breakpoint
ALTER TABLE `agent_financial_entries` ADD `converted_krw` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE INDEX `agent_journal_batch` ON `agent_financial_entries` (`batch_id`,`voided_at`);
--> statement-breakpoint
UPDATE agent_financial_entries SET source_minor=amount,converted_krw=amount;
