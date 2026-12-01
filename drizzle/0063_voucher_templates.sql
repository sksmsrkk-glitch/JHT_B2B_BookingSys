CREATE TABLE `voucher_template_asset_refs` (
	`template_id` text NOT NULL,
	`version` integer NOT NULL,
	`asset_id` text NOT NULL,
	PRIMARY KEY(`template_id`, `version`, `asset_id`),
	FOREIGN KEY (`asset_id`) REFERENCES `voucher_template_assets`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`template_id`,`version`) REFERENCES `voucher_template_versions`(`template_id`,`version`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `voucher_template_assets` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`kind` text NOT NULL,
	`name` text NOT NULL,
	`mime` text NOT NULL,
	`bytes` integer NOT NULL,
	`sha256` text NOT NULL,
	`object_key` text NOT NULL,
	`status` text NOT NULL,
	`revision` integer NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "voucher_template_asset_valid" CHECK("voucher_template_assets"."kind" IN ('LOGO','IMAGE','ATTACHMENT') AND "voucher_template_assets"."status" IN ('PENDING','READY','RETIRED') AND "voucher_template_assets"."bytes" BETWEEN 12 AND 1048576 AND length("voucher_template_assets"."sha256")=64 AND length("voucher_template_assets"."fingerprint")=64 AND "voucher_template_assets"."revision">0 AND "voucher_template_assets"."created_at">0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `voucher_template_asset_request` ON `voucher_template_assets` (`actor`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `voucher_template_asset_key` ON `voucher_template_assets` (`object_key`);--> statement-breakpoint
CREATE TABLE `voucher_template_events` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`template_id` text NOT NULL,
	`version` integer NOT NULL,
	`request` text NOT NULL,
	`result` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`template_id`) REFERENCES `voucher_templates`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "voucher_template_event_valid" CHECK(length("voucher_template_events"."fingerprint")=64 AND json_valid("voucher_template_events"."request") AND json_valid("voucher_template_events"."result") AND "voucher_template_events"."version">0 AND "voucher_template_events"."created_at">0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `voucher_template_event_request` ON `voucher_template_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `voucher_template_event_version` ON `voucher_template_events` (`template_id`,`version`);--> statement-breakpoint
CREATE TABLE `voucher_template_versions` (
	`template_id` text NOT NULL,
	`version` integer NOT NULL,
	`document` text NOT NULL,
	`actor` text NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`template_id`, `version`),
	FOREIGN KEY (`template_id`) REFERENCES `voucher_templates`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "voucher_template_version_valid" CHECK("voucher_template_versions"."version">0 AND json_valid("voucher_template_versions"."document") AND json_type("voucher_template_versions"."document")='object' AND length(CAST("voucher_template_versions"."document" AS BLOB))<=400000 AND "voucher_template_versions"."created_at">0)
);
--> statement-breakpoint
CREATE TABLE `voucher_templates` (
	`id` text PRIMARY KEY NOT NULL,
	`recipient` text NOT NULL,
	`scope_id` text NOT NULL,
	`enabled` integer NOT NULL,
	`version` integer NOT NULL,
	`revision` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "voucher_template_head_valid" CHECK("voucher_templates"."recipient" IN ('AGENT','SUPPLIER','FINANCE') AND "voucher_templates"."enabled" IN (0,1) AND "voucher_templates"."version">0 AND "voucher_templates"."revision">0 AND ("voucher_templates"."recipient"<>'FINANCE' OR "voucher_templates"."scope_id"=''))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `voucher_template_scope` ON `voucher_templates` (`recipient`,`scope_id`);
--> statement-breakpoint
CREATE TRIGGER voucher_template_versions_update_immutable BEFORE UPDATE ON voucher_template_versions BEGIN SELECT RAISE(ABORT, 'voucher template history is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER voucher_template_versions_delete_immutable BEFORE DELETE ON voucher_template_versions BEGIN SELECT RAISE(ABORT, 'voucher template history is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER voucher_template_events_update_immutable BEFORE UPDATE ON voucher_template_events BEGIN SELECT RAISE(ABORT, 'voucher template history is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER voucher_template_events_delete_immutable BEFORE DELETE ON voucher_template_events BEGIN SELECT RAISE(ABORT, 'voucher template history is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER voucher_template_refs_delete_immutable BEFORE DELETE ON voucher_template_asset_refs BEGIN SELECT RAISE(ABORT, 'voucher template reference is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER voucher_template_refs_update_immutable BEFORE UPDATE ON voucher_template_asset_refs BEGIN SELECT RAISE(ABORT, 'voucher template reference is immutable'); END;
