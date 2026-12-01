CREATE TABLE `cancellation_policy_quotes` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`booking_id` text NOT NULL,
	`booking_version` integer NOT NULL,
	`source_snapshot` text NOT NULL,
	`document` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "cancellation_policy_quote_valid" CHECK("cancellation_policy_quotes"."booking_version">=0 AND "cancellation_policy_quotes"."created_at">0 AND "cancellation_policy_quotes"."expires_at">"cancellation_policy_quotes"."created_at" AND json_valid("cancellation_policy_quotes"."source_snapshot") AND json_valid("cancellation_policy_quotes"."document") AND length(CAST("cancellation_policy_quotes"."source_snapshot" AS BLOB))<=32768 AND length(CAST("cancellation_policy_quotes"."document" AS BLOB))<=32768 AND COALESCE(json_extract("cancellation_policy_quotes"."document",'$.version')=1 AND json_extract("cancellation_policy_quotes"."document",'$.bookingId')="cancellation_policy_quotes"."booking_id" AND json_extract("cancellation_policy_quotes"."document",'$.bookingVersion')="cancellation_policy_quotes"."booking_version" AND json_extract("cancellation_policy_quotes"."document",'$.asOf')="cancellation_policy_quotes"."created_at" AND json_extract("cancellation_policy_quotes"."document",'$.expiresAt')="cancellation_policy_quotes"."expires_at",0))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cancellation_policy_quote_key` ON `cancellation_policy_quotes` (`actor`,`request_key`);--> statement-breakpoint
CREATE INDEX `cancellation_policy_quote_actor_booking` ON `cancellation_policy_quotes` (`actor`,`booking_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `cancellation_policy_reviews` (
	`id` text PRIMARY KEY NOT NULL,
	`event_id` text NOT NULL,
	`request_id` text NOT NULL,
	`document` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`event_id`) REFERENCES `cancellation_events`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`request_id`) REFERENCES `cancellation_requests`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "cancellation_policy_review_valid" CHECK(json_valid("cancellation_policy_reviews"."document") AND "cancellation_policy_reviews"."created_at">0 AND length(CAST("cancellation_policy_reviews"."document" AS BLOB))<=32768)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cancellation_policy_review_event` ON `cancellation_policy_reviews` (`event_id`);--> statement-breakpoint
CREATE INDEX `cancellation_policy_review_request` ON `cancellation_policy_reviews` (`request_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `cancellation_request_estimates` (
	`request_id` text PRIMARY KEY NOT NULL,
	`quote_id` text DEFAULT '' NOT NULL,
	`source_snapshot` text NOT NULL,
	`document` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`request_id`) REFERENCES `cancellation_requests`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "cancellation_request_estimate_valid" CHECK(json_valid("cancellation_request_estimates"."source_snapshot") AND json_valid("cancellation_request_estimates"."document") AND "cancellation_request_estimates"."created_at">0 AND length(CAST("cancellation_request_estimates"."document" AS BLOB))<=32768)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cancellation_request_estimate_quote` ON `cancellation_request_estimates` (`quote_id`) WHERE quote_id<>'';
--> statement-breakpoint
CREATE TRIGGER cancellation_policy_quote_no_update BEFORE UPDATE ON cancellation_policy_quotes BEGIN SELECT RAISE(ABORT,'CPE_IMMUTABLE'); END;
--> statement-breakpoint
CREATE TRIGGER cancellation_policy_quote_referenced_no_delete BEFORE DELETE ON cancellation_policy_quotes WHEN EXISTS(SELECT 1 FROM cancellation_request_estimates e WHERE e.quote_id=OLD.id) BEGIN SELECT RAISE(ABORT,'CPE_IMMUTABLE'); END;
--> statement-breakpoint
CREATE TRIGGER cancellation_request_estimate_no_update BEFORE UPDATE ON cancellation_request_estimates BEGIN SELECT RAISE(ABORT,'CPE_IMMUTABLE'); END;
--> statement-breakpoint
CREATE TRIGGER cancellation_request_estimate_no_delete BEFORE DELETE ON cancellation_request_estimates BEGIN SELECT RAISE(ABORT,'CPE_IMMUTABLE'); END;
--> statement-breakpoint
CREATE TRIGGER cancellation_request_estimate_parent BEFORE INSERT ON cancellation_request_estimates WHEN NOT EXISTS(
 SELECT 1 FROM cancellation_requests r WHERE r.id=NEW.request_id AND r.created_at=NEW.created_at
 AND json_extract(NEW.document,'$.version')=1 AND json_extract(NEW.document,'$.bookingId')=r.booking_id AND json_extract(NEW.document,'$.bookingVersion')=r.base_version
 AND json_extract(NEW.source_snapshot,'$.bookingId')=r.booking_id AND json_extract(NEW.source_snapshot,'$.bookingVersion')=r.base_version
 AND ((NEW.quote_id='' AND json_extract(NEW.document,'$.mode') IN ('MANUAL','UNAVAILABLE') AND json_extract(NEW.document,'$.asOf')=r.created_at)
 OR EXISTS(SELECT 1 FROM cancellation_policy_quotes q WHERE q.id=NEW.quote_id AND q.actor=r.creator_id AND q.booking_id=r.booking_id AND q.booking_version=r.base_version AND q.created_at<=r.created_at AND q.expires_at>r.created_at AND q.source_snapshot=NEW.source_snapshot AND q.document=NEW.document))
) BEGIN SELECT RAISE(ABORT,'CPE_ESTIMATE_PARENT'); END;
--> statement-breakpoint
CREATE TRIGGER cancellation_policy_review_no_update BEFORE UPDATE ON cancellation_policy_reviews BEGIN SELECT RAISE(ABORT,'CPE_IMMUTABLE'); END;
--> statement-breakpoint
CREATE TRIGGER cancellation_policy_review_no_delete BEFORE DELETE ON cancellation_policy_reviews BEGIN SELECT RAISE(ABORT,'CPE_IMMUTABLE'); END;
--> statement-breakpoint
CREATE TRIGGER cancellation_policy_review_parent BEFORE INSERT ON cancellation_policy_reviews WHEN NOT EXISTS(
 SELECT 1 FROM cancellation_events e JOIN cancellation_request_estimates ce ON ce.request_id=e.request_id WHERE e.id=NEW.event_id AND e.request_id=NEW.request_id AND e.operation='PROPOSE' AND e.created_at=NEW.created_at
 AND json_extract(NEW.document,'$.version')=1 AND json_extract(NEW.document,'$.proposedFee')=e.fee
 AND json_extract(NEW.document,'$.estimatedAmount') IS json_extract(ce.document,'$.amount')
 AND json_extract(NEW.document,'$.overridden')=CASE WHEN json_extract(ce.document,'$.amount') IS NOT NULL AND e.fee<>json_extract(ce.document,'$.amount') THEN 1 ELSE 0 END
 AND (json_extract(ce.document,'$.amount') IS NULL OR e.fee=json_extract(ce.document,'$.amount') OR (json_type(NEW.document,'$.overrideReason')='text' AND length(trim(json_extract(NEW.document,'$.overrideReason'))) BETWEEN 2 AND 1000))
) BEGIN SELECT RAISE(ABORT,'CPE_REVIEW_PARENT'); END;
