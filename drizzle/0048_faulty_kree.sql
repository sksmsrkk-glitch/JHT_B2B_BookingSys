CREATE TABLE `transfer_rule_events` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`revision` integer NOT NULL,
	`operation` text NOT NULL,
	`reason` text NOT NULL,
	`before_json` text NOT NULL,
	`after_json` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "transfer_rule_event_valid" CHECK("transfer_rule_events"."revision">0 AND "transfer_rule_events"."operation" IN('RULE','BINDINGS') AND json_valid("transfer_rule_events"."before_json") AND json_valid("transfer_rule_events"."after_json"))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `transfer_rule_actor_request` ON `transfer_rule_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `transfer_rule_revision` ON `transfer_rule_events` (`revision`);--> statement-breakpoint
CREATE TABLE `transfer_rule_state` (
	`id` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`document` text NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "transfer_rule_state_valid" CHECK("transfer_rule_state"."id"='global' AND "transfer_rule_state"."revision">0 AND json_valid("transfer_rule_state"."document"))
);
