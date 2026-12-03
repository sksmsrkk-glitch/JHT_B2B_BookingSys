CREATE TABLE `product_lifecycle_events` (
	`id` text PRIMARY KEY NOT NULL,
	`product_id` text NOT NULL,
	`product_revision` integer NOT NULL,
	`commerce_revision` integer NOT NULL,
	`operation` text NOT NULL,
	`from_status` text NOT NULL,
	`to_status` text NOT NULL,
	`reason` text NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`before_json` text NOT NULL,
	`after_json` text NOT NULL,
	`result_json` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "product_lifecycle_valid" CHECK("product_lifecycle_events"."product_revision">0 AND "product_lifecycle_events"."commerce_revision">0 AND length("product_lifecycle_events"."reason") BETWEEN 2 AND 500 AND length("product_lifecycle_events"."fingerprint")=64 AND json_valid("product_lifecycle_events"."before_json") AND json_valid("product_lifecycle_events"."after_json") AND json_valid("product_lifecycle_events"."result_json") AND (("product_lifecycle_events"."operation"='DELETE' AND "product_lifecycle_events"."from_status" IN ('DRAFT','PUBLISHED','ARCHIVED') AND "product_lifecycle_events"."to_status"='DELETED') OR ("product_lifecycle_events"."operation"='RESTORE' AND "product_lifecycle_events"."from_status"='DELETED' AND "product_lifecycle_events"."to_status"='DRAFT')))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `product_lifecycle_actor_request` ON `product_lifecycle_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `product_lifecycle_revision` ON `product_lifecycle_events` (`product_id`,`product_revision`);
--> statement-breakpoint
CREATE TRIGGER product_lifecycle_events_no_update BEFORE UPDATE ON product_lifecycle_events BEGIN SELECT RAISE(ABORT,'product lifecycle events immutable'); END;
--> statement-breakpoint
CREATE TRIGGER product_lifecycle_events_no_delete BEFORE DELETE ON product_lifecycle_events BEGIN SELECT RAISE(ABORT,'product lifecycle events immutable'); END;
--> statement-breakpoint
CREATE TRIGGER product_deleted_insert_guard BEFORE INSERT ON products
WHEN json_extract(NEW.document,'$.status')='DELETED' AND NOT EXISTS(SELECT 1 FROM product_lifecycle_events e WHERE e.product_id=NEW.id AND e.product_revision=NEW.revision AND e.operation='DELETE' AND json_extract(e.after_json,'$.id')=NEW.id AND json_extract(e.after_json,'$.status')='DELETED' AND json_extract(e.after_json,'$.revision')=NEW.revision AND length(json_extract(e.after_json,'$.documentHash'))=64)
BEGIN SELECT RAISE(ABORT,'product lifecycle review required'); END;
--> statement-breakpoint
CREATE TRIGGER product_deleted_update_guard BEFORE UPDATE ON products
WHEN (json_extract(OLD.document,'$.status')='DELETED' OR json_extract(NEW.document,'$.status')='DELETED') AND NOT EXISTS(SELECT 1 FROM product_lifecycle_events e WHERE e.product_id=OLD.id AND NEW.id=OLD.id AND e.product_revision=NEW.revision AND NEW.revision=OLD.revision+1 AND e.from_status=json_extract(OLD.document,'$.status') AND e.to_status=json_extract(NEW.document,'$.status') AND json_extract(e.before_json,'$.id')=OLD.id AND json_extract(e.before_json,'$.revision')=OLD.revision AND json_extract(e.after_json,'$.id')=NEW.id AND json_extract(e.after_json,'$.revision')=NEW.revision AND length(json_extract(e.before_json,'$.documentHash'))=64 AND length(json_extract(e.after_json,'$.documentHash'))=64 AND json_remove(OLD.document,'$.status','$.revision')=json_remove(NEW.document,'$.status','$.revision'))
BEGIN SELECT RAISE(ABORT,'product lifecycle review required'); END;
--> statement-breakpoint
CREATE TRIGGER product_deleted_remove_guard BEFORE DELETE ON products
WHEN json_extract(OLD.document,'$.status')='DELETED'
BEGIN SELECT RAISE(ABORT,'product lifecycle tombstone retained'); END;
