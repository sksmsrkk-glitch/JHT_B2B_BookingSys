CREATE TABLE `agency_pricing_events` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`operation` text NOT NULL,
	`reason` text NOT NULL,
	`revision` integer NOT NULL,
	`before_json` text NOT NULL,
	`after_json` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "agency_pricing_event_valid" CHECK("agency_pricing_events"."revision">0 AND json_valid("agency_pricing_events"."before_json") AND json_valid("agency_pricing_events"."after_json"))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `agency_pricing_actor_request` ON `agency_pricing_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `agency_pricing_revision` ON `agency_pricing_events` (`revision`);--> statement-breakpoint
CREATE TABLE `agency_pricing_state` (
	`id` text PRIMARY KEY NOT NULL,
	`document` text NOT NULL,
	`revision` integer NOT NULL,
	CONSTRAINT "agency_pricing_state_valid" CHECK("agency_pricing_state"."id"='global' AND "agency_pricing_state"."revision">=0 AND json_valid("agency_pricing_state"."document"))
);
