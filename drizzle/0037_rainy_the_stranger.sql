CREATE TABLE `booking_supplier_ticket_states` (
	`booking_id` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`booking_version` integer NOT NULL,
	`template_id` text NOT NULL,
	`phase` text NOT NULL,
	`document` text NOT NULL,
	`allocation_id` text NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "supplier_package_state_valid" CHECK("booking_supplier_ticket_states"."revision">0 AND "booking_supplier_ticket_states"."booking_version">=0 AND "booking_supplier_ticket_states"."phase" IN ('HELD','ISSUED','REVIEW','NONE') AND json_valid("booking_supplier_ticket_states"."document") AND ("booking_supplier_ticket_states"."phase"='ISSUED')=("booking_supplier_ticket_states"."allocation_id"<>''))
);
--> statement-breakpoint
CREATE INDEX `supplier_package_template_phase` ON `booking_supplier_ticket_states` (`template_id`,`phase`);--> statement-breakpoint
CREATE TABLE `supplier_ticket_holds` (
	`item_id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`template_id` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `supplier_hold_booking` ON `supplier_ticket_holds` (`booking_id`);--> statement-breakpoint
CREATE INDEX `supplier_hold_template` ON `supplier_ticket_holds` (`template_id`);