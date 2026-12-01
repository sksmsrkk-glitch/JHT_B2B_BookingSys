CREATE TABLE `voucher_deliveries` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`kind` text NOT NULL,
	`voucher_id` text NOT NULL,
	`booking_id` text NOT NULL,
	`source_snapshot` text NOT NULL,
	`document` text NOT NULL,
	`status` text NOT NULL,
	`revision` integer NOT NULL,
	`lease_token` text NOT NULL,
	`lease_until` integer NOT NULL,
	`provider_id` text NOT NULL,
	`error` text NOT NULL,
	`sent_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "voucher_delivery_valid" CHECK("voucher_deliveries"."kind" IN ('AGENT','SUPPLIER') AND "voucher_deliveries"."status" IN ('PENDING','SENDING','SENT','FAILED','UNKNOWN','VOID') AND json_valid("voucher_deliveries"."source_snapshot") AND json_valid("voucher_deliveries"."document") AND "voucher_deliveries"."revision">0 AND "voucher_deliveries"."created_at">0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `voucher_delivery_actor_key` ON `voucher_deliveries` (`actor`,`request_key`);--> statement-breakpoint
CREATE INDEX `voucher_delivery_target` ON `voucher_deliveries` (`kind`,`voucher_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `voucher_finance_prints` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`booking_ids` text NOT NULL,
	`source_snapshot` text NOT NULL,
	`document` text NOT NULL,
	`status` text NOT NULL,
	`revision` integer NOT NULL,
	`object_key` text NOT NULL,
	`sha256` text NOT NULL,
	`bytes` integer NOT NULL,
	`lease_token` text NOT NULL,
	`lease_until` integer NOT NULL,
	`error` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "voucher_finance_print_valid" CHECK("voucher_finance_prints"."status" IN ('PENDING','GENERATING','READY','FAILED') AND json_valid("voucher_finance_prints"."booking_ids") AND json_array_length("voucher_finance_prints"."booking_ids") BETWEEN 1 AND 20 AND json_valid("voucher_finance_prints"."source_snapshot") AND json_valid("voucher_finance_prints"."document") AND "voucher_finance_prints"."revision">0 AND "voucher_finance_prints"."bytes" BETWEEN 0 AND 16000000 AND "voucher_finance_prints"."created_at">0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `voucher_finance_print_request` ON `voucher_finance_prints` (`actor`,`request_key`);--> statement-breakpoint
ALTER TABLE `booking_emails` ADD `template_envelope` text DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE `voucher_template_assets` ADD `retired_by` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `voucher_template_assets` ADD `retired_at` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `voucher_template_assets` ADD `retire_key` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `voucher_template_assets` ADD `retire_reason` text DEFAULT '' NOT NULL;
--> statement-breakpoint
CREATE TRIGGER voucher_template_asset_metadata_immutable BEFORE UPDATE ON voucher_template_assets WHEN OLD.id IS NOT NEW.id OR OLD.actor IS NOT NEW.actor OR OLD.request_key IS NOT NEW.request_key OR OLD.fingerprint IS NOT NEW.fingerprint OR OLD.kind IS NOT NEW.kind OR OLD.name IS NOT NEW.name OR OLD.mime IS NOT NEW.mime OR OLD.bytes IS NOT NEW.bytes OR OLD.sha256 IS NOT NEW.sha256 OR OLD.object_key IS NOT NEW.object_key OR OLD.created_at IS NOT NEW.created_at BEGIN SELECT RAISE(ABORT, 'voucher asset identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER voucher_delivery_booking_closed AFTER UPDATE OF status ON bookings WHEN NEW.status IN ('CANCELLED','REJECTED') BEGIN UPDATE voucher_deliveries SET status='VOID',revision=revision+1,lease_token='',lease_until=0,error='',updated_at=CAST(strftime('%s','now') AS INTEGER)*1000 WHERE booking_id=NEW.id AND status IN ('PENDING','FAILED'); END;
