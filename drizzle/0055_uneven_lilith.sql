CREATE TABLE `__new_service_area_events` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`revision` integer NOT NULL,
	`commerce_revision` integer NOT NULL,
	`operation` text NOT NULL,
	`target` text NOT NULL,
	`reason` text NOT NULL,
	`before_json` text NOT NULL,
	`after_json` text NOT NULL,
	`result` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "service_area_event_valid" CHECK("__new_service_area_events"."revision">0 AND typeof("__new_service_area_events"."revision")='integer' AND "__new_service_area_events"."commerce_revision">0 AND "__new_service_area_events"."operation" IN ('CITY','AREA','AIRPORT','ROUTE','BINDING','IMPORT','ROLLBACK') AND json_valid("__new_service_area_events"."target") AND json_valid("__new_service_area_events"."before_json") AND json_valid("__new_service_area_events"."after_json") AND json_valid("__new_service_area_events"."result") AND length("__new_service_area_events"."fingerprint")=64 AND length("__new_service_area_events"."reason") BETWEEN 2 AND 500 AND "__new_service_area_events"."created_at">0)
);
--> statement-breakpoint
INSERT INTO `__new_service_area_events`("id", "actor", "request_key", "fingerprint", "revision", "commerce_revision", "operation", "target", "reason", "before_json", "after_json", "result", "created_at") SELECT "id", "actor", "request_key", "fingerprint", "revision", "commerce_revision", "operation", "target", "reason", "before_json", "after_json", "result", "created_at" FROM `service_area_events`;--> statement-breakpoint
DROP TABLE `service_area_events`;--> statement-breakpoint
ALTER TABLE `__new_service_area_events` RENAME TO `service_area_events`;--> statement-breakpoint
CREATE UNIQUE INDEX `service_area_actor_request` ON `service_area_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `service_area_revision` ON `service_area_events` (`revision`);
--> statement-breakpoint
CREATE TRIGGER service_area_event_no_update BEFORE UPDATE ON service_area_events BEGIN SELECT RAISE(ABORT,'service_area_event_immutable'); END;
--> statement-breakpoint
CREATE TRIGGER service_area_event_no_delete BEFORE DELETE ON service_area_events BEGIN SELECT RAISE(ABORT,'service_area_event_immutable'); END;
