CREATE TABLE `booking_assignments` (
	`booking_id` text PRIMARY KEY NOT NULL,
	`status` text NOT NULL,
	`revision` integer NOT NULL,
	`details` text NOT NULL,
	`supplier_id` text NOT NULL,
	`resource_id` text NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `assignment_supplier_status` ON `booking_assignments` (`supplier_id`,`status`);--> statement-breakpoint
CREATE TABLE `dispatch_daynotes` (
	`date` text PRIMARY KEY NOT NULL,
	`note` text NOT NULL,
	`revision` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `dispatch_events` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`target_id` text NOT NULL,
	`operation_id` text NOT NULL,
	`operation` text NOT NULL,
	`actor` text NOT NULL,
	`reason` text NOT NULL,
	`before_json` text NOT NULL,
	`after_json` text NOT NULL,
	`revision` integer NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dispatch_event_revision` ON `dispatch_events` (`kind`,`target_id`,`revision`);--> statement-breakpoint
CREATE INDEX `dispatch_event_operation` ON `dispatch_events` (`operation_id`);--> statement-breakpoint
CREATE TABLE `dispatch_operations` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`result` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dispatch_operation_request` ON `dispatch_operations` (`actor`,`request_key`);