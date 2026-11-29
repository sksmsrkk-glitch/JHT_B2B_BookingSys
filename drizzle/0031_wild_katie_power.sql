CREATE TABLE `booking_fulfillment_events` (
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`revision` integer NOT NULL,
	`booking_version` integer NOT NULL,
	`operation` text NOT NULL,
	`actor` text NOT NULL,
	`actor_name` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`reason` text NOT NULL,
	`before_json` text NOT NULL,
	`after_json` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "fulfillment_event_valid" CHECK("booking_fulfillment_events"."revision">0 AND "booking_fulfillment_events"."booking_version">=0 AND "booking_fulfillment_events"."operation" IN ('record','correct','reset') AND json_valid("booking_fulfillment_events"."before_json") AND json_valid("booking_fulfillment_events"."after_json"))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `fulfillment_actor_request` ON `booking_fulfillment_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `fulfillment_booking_revision` ON `booking_fulfillment_events` (`booking_id`,`revision`);--> statement-breakpoint
CREATE TABLE `booking_fulfillments` (
	`booking_id` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`booking_version` integer NOT NULL,
	`state` text NOT NULL,
	`occurred_at` integer,
	`document` text NOT NULL,
	`updated_at` integer NOT NULL,
	`updated_by` text NOT NULL,
	CONSTRAINT "fulfillment_current_valid" CHECK("booking_fulfillments"."revision">0 AND "booking_fulfillments"."booking_version">=0 AND "booking_fulfillments"."state" IN ('UNRECORDED','COMPLETED','NO_SHOW') AND (("booking_fulfillments"."state"='UNRECORDED' AND "booking_fulfillments"."occurred_at" IS NULL) OR ("booking_fulfillments"."state"<>'UNRECORDED' AND "booking_fulfillments"."occurred_at" IS NOT NULL AND "booking_fulfillments"."occurred_at">0)) AND json_valid("booking_fulfillments"."document") AND COALESCE(json_extract("booking_fulfillments"."document",'$.state'),'')="booking_fulfillments"."state" AND json_extract("booking_fulfillments"."document",'$.occurredAt') IS "booking_fulfillments"."occurred_at")
);
--> statement-breakpoint
CREATE INDEX `fulfillment_state_time` ON `booking_fulfillments` (`state`,`occurred_at`);