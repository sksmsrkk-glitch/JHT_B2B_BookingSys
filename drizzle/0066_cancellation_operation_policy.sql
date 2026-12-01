CREATE TABLE `cancellation_operation_quotes` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`scope_kind` text NOT NULL,
	`scope_id` text NOT NULL,
	`source_snapshot` text NOT NULL,
	`document` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "cancellation_operation_quote_valid" CHECK("cancellation_operation_quotes"."scope_kind" IN ('BOOKING','ORDER') AND "cancellation_operation_quotes"."created_at">0 AND "cancellation_operation_quotes"."expires_at">"cancellation_operation_quotes"."created_at" AND json_valid("cancellation_operation_quotes"."source_snapshot") AND json_type("cancellation_operation_quotes"."source_snapshot")='array' AND json_array_length("cancellation_operation_quotes"."source_snapshot") BETWEEN 1 AND 20 AND length(CAST("cancellation_operation_quotes"."source_snapshot" AS BLOB))<=262144 AND json_valid("cancellation_operation_quotes"."document") AND length(CAST("cancellation_operation_quotes"."document" AS BLOB))<=262144 AND COALESCE(json_extract("cancellation_operation_quotes"."document",'$.version')=1 AND json_extract("cancellation_operation_quotes"."document",'$.scopeKind')="cancellation_operation_quotes"."scope_kind" AND json_extract("cancellation_operation_quotes"."document",'$.scopeId')="cancellation_operation_quotes"."scope_id" AND json_extract("cancellation_operation_quotes"."document",'$.asOf')="cancellation_operation_quotes"."created_at" AND json_extract("cancellation_operation_quotes"."document",'$.expiresAt')="cancellation_operation_quotes"."expires_at" AND json_type("cancellation_operation_quotes"."document",'$.lines')='array' AND json_array_length("cancellation_operation_quotes"."document",'$.lines') BETWEEN 1 AND 20,0))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cancellation_operation_quote_key` ON `cancellation_operation_quotes` (`actor`,`request_key`);--> statement-breakpoint
CREATE INDEX `cancellation_operation_quote_scope` ON `cancellation_operation_quotes` (`scope_kind`,`scope_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `cancellation_operation_reviews` (
	`id` text PRIMARY KEY NOT NULL,
	`quote_id` text NOT NULL,
	`scope_kind` text NOT NULL,
	`scope_id` text NOT NULL,
	`booking_event_id` text,
	`order_operation_id` text,
	`actor` text NOT NULL,
	`request_fingerprint` text NOT NULL,
	`source_snapshot` text NOT NULL,
	`document` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`quote_id`) REFERENCES `cancellation_operation_quotes`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`booking_event_id`) REFERENCES `booking_status_events`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`order_operation_id`) REFERENCES `order_operations`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "cancellation_operation_review_valid" CHECK("cancellation_operation_reviews"."created_at">0 AND "cancellation_operation_reviews"."scope_kind" IN ('BOOKING','ORDER') AND (("cancellation_operation_reviews"."scope_kind"='BOOKING' AND "cancellation_operation_reviews"."booking_event_id" IS NOT NULL AND "cancellation_operation_reviews"."order_operation_id" IS NULL) OR ("cancellation_operation_reviews"."scope_kind"='ORDER' AND "cancellation_operation_reviews"."order_operation_id" IS NOT NULL AND "cancellation_operation_reviews"."booking_event_id" IS NULL)) AND json_valid("cancellation_operation_reviews"."source_snapshot") AND length(CAST("cancellation_operation_reviews"."source_snapshot" AS BLOB))<=262144 AND json_valid("cancellation_operation_reviews"."document") AND length(CAST("cancellation_operation_reviews"."document" AS BLOB))<=262144 AND COALESCE(json_extract("cancellation_operation_reviews"."document",'$.version')=1 AND json_extract("cancellation_operation_reviews"."document",'$.scopeKind')="cancellation_operation_reviews"."scope_kind" AND json_extract("cancellation_operation_reviews"."document",'$.scopeId')="cancellation_operation_reviews"."scope_id" AND json_extract("cancellation_operation_reviews"."document",'$.mode')='REVIEWED' AND json_type("cancellation_operation_reviews"."document",'$.lines')='array' AND json_array_length("cancellation_operation_reviews"."document",'$.lines') BETWEEN 1 AND 20,0))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cancellation_operation_review_quote` ON `cancellation_operation_reviews` (`quote_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `cancellation_operation_review_booking` ON `cancellation_operation_reviews` (`booking_event_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `cancellation_operation_review_order` ON `cancellation_operation_reviews` (`order_operation_id`);--> statement-breakpoint
CREATE INDEX `cancellation_operation_review_scope` ON `cancellation_operation_reviews` (`scope_kind`,`scope_id`,`created_at`);
--> statement-breakpoint
CREATE TRIGGER cancellation_operation_quote_no_update BEFORE UPDATE ON cancellation_operation_quotes BEGIN SELECT RAISE(ABORT,'CPO_IMMUTABLE'); END;
--> statement-breakpoint
CREATE TRIGGER cancellation_operation_quote_referenced_no_delete BEFORE DELETE ON cancellation_operation_quotes WHEN EXISTS(SELECT 1 FROM cancellation_operation_reviews r WHERE r.quote_id=OLD.id) BEGIN SELECT RAISE(ABORT,'CPO_IMMUTABLE'); END;
--> statement-breakpoint
CREATE TRIGGER cancellation_operation_review_no_update BEFORE UPDATE ON cancellation_operation_reviews BEGIN SELECT RAISE(ABORT,'CPO_IMMUTABLE'); END;
--> statement-breakpoint
CREATE TRIGGER cancellation_operation_review_no_delete BEFORE DELETE ON cancellation_operation_reviews BEGIN SELECT RAISE(ABORT,'CPO_IMMUTABLE'); END;
--> statement-breakpoint
CREATE TRIGGER cancellation_operation_review_parent BEFORE INSERT ON cancellation_operation_reviews WHEN NOT (
 json_array_length(NEW.document,'$.lines')=(SELECT COUNT(DISTINCT json_extract(l.value,'$.bookingId')) FROM json_each(NEW.document,'$.lines') l)
 AND NOT EXISTS(SELECT 1 FROM json_each(NEW.document,'$.lines') l WHERE json_type(l.value,'$.estimate')<>'object' OR COALESCE(json_extract(l.value,'$.appliedFee'),-1)<>0 OR json_extract(l.value,'$.bookingId') IS NOT json_extract(l.value,'$.estimate.bookingId') OR (json_extract(l.value,'$.estimate.amount')>0 AND (json_type(l.value,'$.overrideReason')<>'text' OR length(trim(json_extract(l.value,'$.overrideReason'))) NOT BETWEEN 2 AND 1000)))
 AND (EXISTS(SELECT 1 FROM cancellation_operation_quotes q WHERE q.id=NEW.quote_id AND q.actor=NEW.actor AND q.scope_kind=NEW.scope_kind AND q.scope_id=NEW.scope_id AND q.source_snapshot=NEW.source_snapshot AND q.created_at=json_extract(NEW.document,'$.previewAsOf') AND q.created_at<=NEW.created_at AND q.expires_at>NEW.created_at AND json_extract(NEW.document,'$.mode')='REVIEWED'
 AND json_array_length(q.document,'$.lines')=json_array_length(NEW.document,'$.lines')
 AND NOT EXISTS(SELECT 1 FROM json_each(NEW.document,'$.lines') l WHERE NOT EXISTS(SELECT 1 FROM json_each(q.document,'$.lines') ql WHERE json_extract(ql.value,'$.bookingId')=json_extract(l.value,'$.bookingId') AND json(ql.value)=json(json_extract(l.value,'$.estimate'))))))
 AND ((NEW.scope_kind='BOOKING' AND json_array_length(NEW.document,'$.lines')=1 AND EXISTS(SELECT 1 FROM booking_status_events e JOIN bookings b ON b.id=e.booking_id WHERE e.id=NEW.booking_event_id AND e.booking_id=NEW.scope_id AND e.operation='STATUS' AND e.to_status='CANCELLED' AND e.created_at=NEW.created_at AND b.status='CANCELLED' AND b.status_version=e.version AND b.cancellation_fee=0 AND json_extract(NEW.document,'$.lines[0].bookingId')=e.booking_id AND json_extract(NEW.document,'$.lines[0].estimate.bookingVersion')=e.version-1))
 OR (NEW.scope_kind='ORDER' AND EXISTS(SELECT 1 FROM order_operations o WHERE o.id=NEW.order_operation_id AND o.order_id=NEW.scope_id AND o.operation='CANCELLED' AND o.actor=NEW.actor AND o.created_at=NEW.created_at AND json_array_length(o.result,'$.affectedIds')=json_array_length(NEW.document,'$.lines')
 AND NOT EXISTS(SELECT 1 FROM json_each(NEW.document,'$.lines') l WHERE NOT EXISTS(SELECT 1 FROM json_each(o.result,'$.affectedIds') affected JOIN booking_status_events e ON e.booking_id=affected.value JOIN bookings b ON b.id=e.booking_id WHERE affected.value=json_extract(l.value,'$.bookingId') AND e.request_key='order:'||o.id AND e.operation='ORDER_STATUS' AND e.to_status='CANCELLED' AND e.created_at=NEW.created_at AND e.version=json_extract(l.value,'$.estimate.bookingVersion')+1 AND b.status='CANCELLED' AND b.status_version=e.version AND b.cancellation_fee=0)))))
) BEGIN SELECT RAISE(ABORT,'CPO_REVIEW_PARENT'); END;
