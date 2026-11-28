CREATE TABLE `order_document_archives` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`edition` integer NOT NULL,
	`record` text NOT NULL,
	`superseded_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `order_archive_edition` ON `order_document_archives` (`order_id`,`edition`);--> statement-breakpoint
CREATE TABLE `order_documents` (
	`order_id` text PRIMARY KEY NOT NULL,
	`id` text NOT NULL,
	`fingerprint` text NOT NULL,
	`edition` integer NOT NULL,
	`status` text NOT NULL,
	`revision` integer NOT NULL,
	`allow_confirmation` integer NOT NULL,
	`allow_invoice` integer NOT NULL,
	`issued_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`issuer_snapshot` text NOT NULL,
	`order_snapshot` text NOT NULL,
	`confirmation_key` text NOT NULL,
	`invoice_key` text NOT NULL,
	`confirmation_hash` text NOT NULL,
	`invoice_hash` text NOT NULL,
	`confirmation_size` integer NOT NULL,
	`invoice_size` integer NOT NULL,
	`lease_token` text NOT NULL,
	`lease_until` integer NOT NULL,
	`attempts` integer NOT NULL,
	`error` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `order_documents_id_unique` ON `order_documents` (`id`);--> statement-breakpoint
CREATE TABLE `order_operations` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`operation` text NOT NULL,
	`reason` text NOT NULL,
	`before_versions` text NOT NULL,
	`result` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `order_operation_request` ON `order_operations` (`actor`,`request_key`);--> statement-breakpoint
CREATE INDEX `order_operation_parent` ON `order_operations` (`order_id`,`created_at`);