CREATE TABLE `__new_transfer_rule_events` (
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
	CONSTRAINT "transfer_rule_event_valid" CHECK("__new_transfer_rule_events"."revision">0 AND "__new_transfer_rule_events"."operation" IN('RULE','BINDINGS','IMPORT','ROLLBACK') AND json_valid("__new_transfer_rule_events"."before_json") AND json_valid("__new_transfer_rule_events"."after_json"))
);
--> statement-breakpoint
INSERT INTO `__new_transfer_rule_events`("id", "actor", "request_key", "fingerprint", "revision", "operation", "reason", "before_json", "after_json", "created_at") SELECT "id", "actor", "request_key", "fingerprint", "revision", "operation", "reason", "before_json", "after_json", "created_at" FROM `transfer_rule_events`;--> statement-breakpoint
DROP TABLE `transfer_rule_events`;--> statement-breakpoint
ALTER TABLE `__new_transfer_rule_events` RENAME TO `transfer_rule_events`;--> statement-breakpoint
CREATE UNIQUE INDEX `transfer_rule_actor_request` ON `transfer_rule_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `transfer_rule_revision` ON `transfer_rule_events` (`revision`);