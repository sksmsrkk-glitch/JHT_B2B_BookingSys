CREATE TABLE `physical_events` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`operation` text NOT NULL,
	`target_id` text NOT NULL,
	`reason` text NOT NULL,
	`before_json` text NOT NULL,
	`after_json` text NOT NULL,
	`result` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "physical_event_json" CHECK(json_valid("physical_events"."before_json") AND json_valid("physical_events"."after_json") AND json_valid("physical_events"."result"))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `physical_actor_key` ON `physical_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE INDEX `physical_event_target` ON `physical_events` (`target_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `physical_holds` (
	`booking_id` text NOT NULL,
	`resource_id` text NOT NULL,
	`busy_start` integer NOT NULL,
	`busy_end` integer NOT NULL,
	PRIMARY KEY(`booking_id`, `resource_id`),
	CONSTRAINT "physical_hold_interval" CHECK("physical_holds"."busy_end">"physical_holds"."busy_start")
);
--> statement-breakpoint
CREATE INDEX `physical_resource_interval` ON `physical_holds` (`resource_id`,`busy_start`,`busy_end`);--> statement-breakpoint
CREATE TABLE `physical_reservations` (
	`booking_id` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`booking_version` integer NOT NULL,
	`status` text NOT NULL,
	`document` text NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "physical_reservation_valid" CHECK("physical_reservations"."revision">0 AND "physical_reservations"."booking_version">=0 AND "physical_reservations"."status" IN('ACTIVE','RELEASED','REVIEW') AND json_valid("physical_reservations"."document"))
);
--> statement-breakpoint
CREATE TABLE `physical_resources` (
	`id` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`document` text NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "physical_resource_valid" CHECK("physical_resources"."revision">0 AND json_valid("physical_resources"."document"))
);
--> statement-breakpoint
-- Covers direct, whole-order and approved amendment/cancellation updates in the
-- same transaction. Resource reservations are operational, not sale inventory.
CREATE TRIGGER physical_booking_changed AFTER UPDATE OF status,snapshot ON bookings
WHEN (NEW.status IN('CANCELLED','REJECTED') OR NEW.snapshot<>OLD.snapshot)
 AND EXISTS(SELECT 1 FROM physical_reservations WHERE booking_id=NEW.id AND status='ACTIVE')
BEGIN
 INSERT INTO physical_events(id,actor,request_key,fingerprint,operation,target_id,reason,before_json,after_json,result,created_at)
 SELECT 'physical-system:'||NEW.id||':'||NEW.status_version,'SYSTEM','booking:'||NEW.id||':'||NEW.status_version,
 '0000000000000000000000000000000000000000000000000000000000000000',
 CASE WHEN NEW.status IN('CANCELLED','REJECTED') THEN 'AUTO_RELEASE' ELSE 'AUTO_REVIEW' END,NEW.id,
 COALESCE(NEW.status_reason,''),json_object('status',status,'revision',revision,'document',json(document)),
 json_object('status',CASE WHEN NEW.status IN('CANCELLED','REJECTED') THEN 'RELEASED' ELSE 'REVIEW' END,'revision',revision+1,'document',json(document)),
 json_object('bookingId',NEW.id,'revision',revision+1),NEW.status_updated_at
 FROM physical_reservations WHERE booking_id=NEW.id;
 UPDATE physical_reservations SET status=CASE WHEN NEW.status IN('CANCELLED','REJECTED') THEN 'RELEASED' ELSE 'REVIEW' END,
 revision=revision+1,booking_version=NEW.status_version,updated_at=NEW.status_updated_at WHERE booking_id=NEW.id;
 DELETE FROM physical_holds WHERE booking_id=NEW.id;
END;
