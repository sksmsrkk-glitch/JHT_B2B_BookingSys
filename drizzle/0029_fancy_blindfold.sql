CREATE TABLE `booking_workflow_events` (
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`revision` integer NOT NULL,
	`booking_version` integer NOT NULL,
	`actor` text NOT NULL,
	`actor_name` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`reason` text NOT NULL,
	`before_json` text NOT NULL,
	`after_json` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `workflow_actor_request` ON `booking_workflow_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `workflow_booking_revision` ON `booking_workflow_events` (`booking_id`,`revision`);--> statement-breakpoint
CREATE TABLE `booking_workflows` (
	`booking_id` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`operator_id` text NOT NULL,
	`state` text NOT NULL,
	`due_at` integer,
	`reviewed_booking_version` integer,
	`document` text NOT NULL,
	`updated_at` integer NOT NULL,
	`updated_by` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `workflow_owner_state_due` ON `booking_workflows` (`operator_id`,`state`,`due_at`);--> statement-breakpoint
CREATE INDEX `workflow_due` ON `booking_workflows` (`due_at`);