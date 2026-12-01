CREATE TABLE `transfer_vehicle_events` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`revision` integer NOT NULL,
	`operation` text NOT NULL,
	`entity_kind` text NOT NULL,
	`entity_id` text NOT NULL,
	`reason` text NOT NULL,
	`before_json` text NOT NULL,
	`after_json` text NOT NULL,
	`result_json` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "transfer_vehicle_event_valid" CHECK("transfer_vehicle_events"."revision">0 AND "transfer_vehicle_events"."created_at">0 AND "transfer_vehicle_events"."operation" IN ('CHANNEL','MAPPING','STATUS') AND "transfer_vehicle_events"."entity_kind" IN ('CHANNEL','MAPPING') AND length("transfer_vehicle_events"."actor") BETWEEN 1 AND 100 AND length("transfer_vehicle_events"."request_key") BETWEEN 8 AND 100 AND length("transfer_vehicle_events"."fingerprint")=64 AND "transfer_vehicle_events"."fingerprint" NOT GLOB '*[^a-f0-9]*' AND length("transfer_vehicle_events"."reason") BETWEEN 2 AND 500 AND json_valid("transfer_vehicle_events"."before_json") AND json_valid("transfer_vehicle_events"."after_json") AND json_valid("transfer_vehicle_events"."result_json") AND length(CAST("transfer_vehicle_events"."before_json" AS BLOB))<=65536 AND length(CAST("transfer_vehicle_events"."after_json" AS BLOB))<=65536 AND length(CAST("transfer_vehicle_events"."result_json" AS BLOB))<=65536)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `transfer_vehicle_event_request` ON `transfer_vehicle_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE INDEX `transfer_vehicle_event_entity` ON `transfer_vehicle_events` (`entity_kind`,`entity_id`,`revision`);--> statement-breakpoint
CREATE TABLE `transfer_vehicle_state` (
	`id` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`document` text NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "transfer_vehicle_state_valid" CHECK("transfer_vehicle_state"."id"='global' AND "transfer_vehicle_state"."revision">0 AND "transfer_vehicle_state"."updated_at">0 AND json_valid("transfer_vehicle_state"."document") AND COALESCE(json_type("transfer_vehicle_state"."document",'$.channels')='array' AND json_type("transfer_vehicle_state"."document",'$.mappings')='array',0) AND json_array_length("transfer_vehicle_state"."document",'$.channels')<=500 AND json_array_length("transfer_vehicle_state"."document",'$.mappings')<=5000 AND length(CAST("transfer_vehicle_state"."document" AS BLOB))<=2000000)
);
