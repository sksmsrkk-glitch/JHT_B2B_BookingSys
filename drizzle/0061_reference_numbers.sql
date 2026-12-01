CREATE TABLE `reference_assignments` (
	`entity_id` text PRIMARY KEY NOT NULL,
	`operation_id` text NOT NULL,
	`position` integer NOT NULL,
	`kind` text NOT NULL,
	`line_key` text NOT NULL,
	`reference` text NOT NULL,
	`base` text NOT NULL,
	`sequence` integer NOT NULL,
	`width` integer NOT NULL,
	`rule_revision` integer NOT NULL,
	`policy` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`operation_id`) REFERENCES `reference_operations`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`base`) REFERENCES `reference_counters`(`base`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "reference_assignment_valid" CHECK("reference_assignments"."position" BETWEEN 0 AND 20 AND "reference_assignments"."kind" IN ('BOOKING','ORDER') AND length("reference_assignments"."reference") BETWEEN 10 AND 40 AND typeof("reference_assignments"."sequence")='integer' AND "reference_assignments"."sequence" BETWEEN 1 AND 999999999999 AND "reference_assignments"."width" IN (3,12) AND "reference_assignments"."rule_revision">=0 AND json_valid("reference_assignments"."policy") AND length("reference_assignments"."policy")<=1000 AND "reference_assignments"."created_at">0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `reference_assignment_reference` ON `reference_assignments` (`reference`);--> statement-breakpoint
CREATE UNIQUE INDEX `reference_assignment_sequence` ON `reference_assignments` (`base`,`sequence`);--> statement-breakpoint
CREATE UNIQUE INDEX `reference_assignment_position` ON `reference_assignments` (`operation_id`,`position`);--> statement-breakpoint
CREATE INDEX `reference_assignment_operation` ON `reference_assignments` (`operation_id`);--> statement-breakpoint
CREATE TABLE `reference_counters` (
	`base` text PRIMARY KEY NOT NULL,
	`last_value` integer NOT NULL,
	CONSTRAINT "reference_counter_valid" CHECK(length("reference_counters"."base") BETWEEN 9 AND 16 AND typeof("reference_counters"."last_value")='integer' AND "reference_counters"."last_value" BETWEEN 1 AND 999999999999)
);
--> statement-breakpoint
CREATE TABLE `reference_operations` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`kind` text NOT NULL,
	`request_key` text NOT NULL,
	`quote_id` text NOT NULL,
	`fingerprint` text NOT NULL,
	`request` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "reference_operation_valid" CHECK("reference_operations"."kind" IN ('SINGLE','ORDER') AND length("reference_operations"."request_key") BETWEEN 1 AND 100 AND length("reference_operations"."quote_id") BETWEEN 1 AND 80 AND length("reference_operations"."fingerprint")=64 AND json_valid("reference_operations"."request") AND length(CAST("reference_operations"."request" AS BLOB))<=20000 AND "reference_operations"."created_at">0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `reference_operation_actor_key` ON `reference_operations` (`actor`,`kind`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `reference_operation_actor_quote` ON `reference_operations` (`actor`,`kind`,`quote_id`);--> statement-breakpoint
CREATE TABLE `reference_rule_events` (
	`id` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`request` text NOT NULL,
	`before_json` text NOT NULL,
	`result` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "reference_rule_event_valid" CHECK("reference_rule_events"."revision">0 AND length("reference_rule_events"."fingerprint")=64 AND length("reference_rule_events"."request_key") BETWEEN 8 AND 100 AND json_valid("reference_rule_events"."request") AND json_valid("reference_rule_events"."before_json") AND json_valid("reference_rule_events"."result") AND length(CAST("reference_rule_events"."result" AS BLOB))<=3000 AND "reference_rule_events"."created_at">0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `reference_rule_revision` ON `reference_rule_events` (`revision`);--> statement-breakpoint
CREATE UNIQUE INDEX `reference_rule_actor_key` ON `reference_rule_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE TABLE `reference_rules` (
	`id` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`document` text NOT NULL,
	`updated_by` text NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "reference_rules_valid" CHECK("reference_rules"."id"='global' AND typeof("reference_rules"."revision")='integer' AND "reference_rules"."revision">0 AND json_valid("reference_rules"."document") AND json_type("reference_rules"."document")='object' AND length(CAST("reference_rules"."document" AS BLOB))<=1000 AND "reference_rules"."updated_at">0)
);

--> statement-breakpoint
CREATE TRIGGER reference_rule_events_update_immutable BEFORE UPDATE ON reference_rule_events BEGIN SELECT RAISE(ABORT, 'reference history is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER reference_rule_events_delete_immutable BEFORE DELETE ON reference_rule_events BEGIN SELECT RAISE(ABORT, 'reference history is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER reference_operations_update_immutable BEFORE UPDATE ON reference_operations BEGIN SELECT RAISE(ABORT, 'reference history is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER reference_operations_delete_immutable BEFORE DELETE ON reference_operations BEGIN SELECT RAISE(ABORT, 'reference history is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER reference_assignments_update_immutable BEFORE UPDATE ON reference_assignments BEGIN SELECT RAISE(ABORT, 'reference history is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER reference_assignments_delete_immutable BEFORE DELETE ON reference_assignments BEGIN SELECT RAISE(ABORT, 'reference history is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER reference_counter_monotonic BEFORE UPDATE ON reference_counters WHEN NEW.base<>OLD.base OR NEW.last_value<=OLD.last_value BEGIN SELECT RAISE(ABORT, 'reference counter cannot rewind'); END;
--> statement-breakpoint
CREATE TRIGGER reference_counter_delete_forbidden BEFORE DELETE ON reference_counters BEGIN SELECT RAISE(ABORT, 'reference counter cannot reset'); END;
--> statement-breakpoint
CREATE TRIGGER reference_rules_monotonic BEFORE UPDATE ON reference_rules WHEN NEW.id<>OLD.id OR NEW.revision<=OLD.revision BEGIN SELECT RAISE(ABORT, 'reference rule revision cannot rewind'); END;
--> statement-breakpoint
CREATE TRIGGER reference_rules_delete_forbidden BEFORE DELETE ON reference_rules BEGIN SELECT RAISE(ABORT, 'reference rules cannot be deleted'); END;

--> statement-breakpoint
CREATE TRIGGER reference_booking_identity_immutable BEFORE UPDATE OF id,reference ON bookings WHEN NEW.id<>OLD.id OR NEW.reference<>OLD.reference BEGIN SELECT RAISE(ABORT, 'issued booking identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER reference_order_identity_immutable BEFORE UPDATE OF id,reference ON orders WHEN NEW.id<>OLD.id OR NEW.reference<>OLD.reference BEGIN SELECT RAISE(ABORT, 'issued order identity is immutable'); END;
