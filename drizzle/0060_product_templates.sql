CREATE TABLE `product_template_events` (
	`id` text PRIMARY KEY NOT NULL,
	`template_id` text NOT NULL,
	`revision` integer NOT NULL,
	`operation` text NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`request` text NOT NULL,
	`before_json` text NOT NULL,
	`after_json` text NOT NULL,
	`result_json` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`template_id`) REFERENCES `product_templates`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "template_event_valid" CHECK("product_template_events"."revision">0 AND "product_template_events"."operation" IN ('CAPTURE','UPDATE','REFRESH','STATUS') AND json_valid("product_template_events"."request") AND json_valid("product_template_events"."result_json") AND json_valid("product_template_events"."before_json") AND json_valid("product_template_events"."after_json"))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `template_actor_request` ON `product_template_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `template_event_revision` ON `product_template_events` (`template_id`,`revision`);--> statement-breakpoint
CREATE TABLE `product_template_media_refs` (
	`template_id` text NOT NULL,
	`version` integer NOT NULL,
	`media_id` text NOT NULL,
	`object_key` text NOT NULL,
	`placement` text NOT NULL,
	`kind` text NOT NULL,
	`mime` text NOT NULL,
	`name` text NOT NULL,
	`alt` text NOT NULL,
	`sort` integer NOT NULL,
	PRIMARY KEY(`template_id`, `version`, `media_id`),
	FOREIGN KEY (`template_id`,`version`) REFERENCES `product_template_versions`(`template_id`,`version`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "template_media_valid" CHECK("product_template_media_refs"."version">0 AND "product_template_media_refs"."kind" IN ('image','video') AND "product_template_media_refs"."placement" IN ('GALLERY','RICH_TEXT'))
);
--> statement-breakpoint
CREATE INDEX `template_retained_object` ON `product_template_media_refs` (`object_key`);--> statement-breakpoint
CREATE TABLE `product_template_versions` (
	`template_id` text NOT NULL,
	`version` integer NOT NULL,
	`metadata` text NOT NULL,
	`snapshot_key` text NOT NULL,
	`snapshot_hash` text NOT NULL,
	`snapshot_bytes` integer NOT NULL,
	`source_id` text NOT NULL,
	`source_revision` integer NOT NULL,
	`source_hash` text NOT NULL,
	`source_locale` text NOT NULL,
	`created_at` integer NOT NULL,
	`created_by` text NOT NULL,
	PRIMARY KEY(`template_id`, `version`),
	FOREIGN KEY (`template_id`) REFERENCES `product_templates`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "template_version_valid" CHECK("product_template_versions"."version">0 AND "product_template_versions"."source_revision">=0 AND length("product_template_versions"."snapshot_hash")=64 AND length("product_template_versions"."source_hash")=64 AND "product_template_versions"."snapshot_bytes">0 AND "product_template_versions"."snapshot_bytes"<=8388608 AND json_valid("product_template_versions"."metadata"))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `product_template_versions_snapshot_key_unique` ON `product_template_versions` (`snapshot_key`);--> statement-breakpoint
CREATE TABLE `product_templates` (
	`id` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`current_version` integer NOT NULL,
	`status` text NOT NULL,
	`source_id` text NOT NULL,
	`source_locale` text NOT NULL,
	`product_type` text NOT NULL,
	`country_key` text NOT NULL,
	`city_key` text NOT NULL,
	`search_key` text NOT NULL,
	`metadata` text NOT NULL,
	`demo` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "product_template_valid" CHECK("product_templates"."revision">0 AND "product_templates"."current_version">0 AND "product_templates"."status" IN ('ACTIVE','ARCHIVED') AND "product_templates"."demo" IN (0,1) AND json_valid("product_templates"."metadata") AND length(CAST("product_templates"."metadata" AS BLOB))<=10000)
);
--> statement-breakpoint
CREATE INDEX `template_list` ON `product_templates` (`status`,`created_at`,`id`);--> statement-breakpoint
CREATE INDEX `template_place` ON `product_templates` (`country_key`,`city_key`,`product_type`,`source_locale`);
--> statement-breakpoint
CREATE TRIGGER product_template_versions_update_immutable BEFORE UPDATE ON product_template_versions BEGIN SELECT RAISE(ABORT, 'product_template_versions are immutable'); END;

--> statement-breakpoint
CREATE TRIGGER product_template_versions_delete_immutable BEFORE DELETE ON product_template_versions BEGIN SELECT RAISE(ABORT, 'product_template_versions are immutable'); END;

--> statement-breakpoint
CREATE TRIGGER product_template_media_refs_update_immutable BEFORE UPDATE ON product_template_media_refs BEGIN SELECT RAISE(ABORT, 'product_template_media_refs are immutable'); END;

--> statement-breakpoint
CREATE TRIGGER product_template_media_refs_delete_immutable BEFORE DELETE ON product_template_media_refs BEGIN SELECT RAISE(ABORT, 'product_template_media_refs are immutable'); END;

--> statement-breakpoint
CREATE TRIGGER product_template_events_update_immutable BEFORE UPDATE ON product_template_events BEGIN SELECT RAISE(ABORT, 'product_template_events are immutable'); END;

--> statement-breakpoint
CREATE TRIGGER product_template_events_delete_immutable BEFORE DELETE ON product_template_events BEGIN SELECT RAISE(ABORT, 'product_template_events are immutable'); END;

--> statement-breakpoint
CREATE TRIGGER template_identity_immutable BEFORE UPDATE OF id,source_id,created_at ON product_templates BEGIN SELECT RAISE(ABORT, 'template identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER template_delete_forbidden BEFORE DELETE ON product_templates BEGIN SELECT RAISE(ABORT, 'archive templates instead'); END;
