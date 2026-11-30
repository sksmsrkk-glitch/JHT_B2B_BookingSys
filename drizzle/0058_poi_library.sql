CREATE TABLE `poi_library` (
	`id` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`document` text NOT NULL,
	`updated_at` integer NOT NULL,
	`updated_by` text NOT NULL,
	CONSTRAINT "poi_library_valid" CHECK("poi_library"."revision">0 AND json_valid("poi_library"."document") AND json_extract("poi_library"."document",'$.status') IN ('ACTIVE','ARCHIVED'))
);
--> statement-breakpoint
CREATE TABLE `poi_library_events` (
	`id` text PRIMARY KEY NOT NULL,
	`poi_id` text NOT NULL,
	`revision` integer NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`reason` text NOT NULL,
	`result_json` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `poi_actor_request` ON `poi_library_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `poi_event_revision` ON `poi_library_events` (`poi_id`,`revision`);--> statement-breakpoint
CREATE TABLE `poi_library_versions` (
	`poi_id` text NOT NULL,
	`revision` integer NOT NULL,
	`document` text NOT NULL,
	`created_at` integer NOT NULL,
	`created_by` text NOT NULL,
	PRIMARY KEY(`poi_id`, `revision`),
	CONSTRAINT "poi_version_valid" CHECK("poi_library_versions"."revision">0 AND json_valid("poi_library_versions"."document"))
);
--> statement-breakpoint
CREATE TRIGGER poi_version_no_update BEFORE UPDATE ON poi_library_versions BEGIN SELECT RAISE(ABORT,'poi_version_immutable'); END;
--> statement-breakpoint
CREATE TRIGGER poi_version_no_delete BEFORE DELETE ON poi_library_versions BEGIN SELECT RAISE(ABORT,'poi_version_immutable'); END;
--> statement-breakpoint
CREATE TRIGGER poi_event_no_update BEFORE UPDATE ON poi_library_events BEGIN SELECT RAISE(ABORT,'poi_event_immutable'); END;
--> statement-breakpoint
CREATE TRIGGER poi_event_no_delete BEFORE DELETE ON poi_library_events BEGIN SELECT RAISE(ABORT,'poi_event_immutable'); END;
