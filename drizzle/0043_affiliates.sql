CREATE TABLE `affiliate_accounts` (
	`affiliate_id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`email` text NOT NULL,
	`status` text NOT NULL,
	`invite_hash` text,
	`invite_expires_at` integer NOT NULL,
	`revision` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "affiliate_account_valid" CHECK("affiliate_accounts"."revision">0 AND "affiliate_accounts"."status" IN('INVITED','CLAIMED','REVOKED') AND ("affiliate_accounts"."status"<>'CLAIMED' OR "affiliate_accounts"."user_id" IS NOT NULL) AND ("affiliate_accounts"."invite_hash" IS NULL OR length("affiliate_accounts"."invite_hash")=64))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `affiliate_accounts_user_id_unique` ON `affiliate_accounts` (`user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `affiliate_accounts_invite_hash_unique` ON `affiliate_accounts` (`invite_hash`);--> statement-breakpoint
CREATE TABLE `affiliate_attributions` (
	`booking_id` text PRIMARY KEY NOT NULL,
	`affiliate_id` text NOT NULL,
	`owner_id` text NOT NULL,
	`agency_id` text,
	`order_id` text,
	`currency` text NOT NULL,
	`config_revision` integer NOT NULL,
	`binding_revision` integer NOT NULL,
	`document` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "affiliate_attribution_valid" CHECK("affiliate_attributions"."config_revision">0 AND "affiliate_attributions"."binding_revision">0 AND json_valid("affiliate_attributions"."document") AND COALESCE(json_extract("affiliate_attributions"."document",'$.offer.affiliateId'),'')="affiliate_attributions"."affiliate_id" AND COALESCE(json_extract("affiliate_attributions"."document",'$.offer.currency'),'')="affiliate_attributions"."currency" AND COALESCE(json_extract("affiliate_attributions"."document",'$.offer.contract'),'')='JHT_AFFILIATE_V1')
);
--> statement-breakpoint
CREATE INDEX `affiliate_attribution_profile` ON `affiliate_attributions` (`affiliate_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `affiliate_attribution_order` ON `affiliate_attributions` (`order_id`);--> statement-breakpoint
CREATE TABLE `affiliate_bindings` (
	`owner_id` text PRIMARY KEY NOT NULL,
	`affiliate_id` text NOT NULL,
	`revision` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`bound_at` integer NOT NULL,
	`capture_seq` integer DEFAULT 0 NOT NULL,
	CONSTRAINT "affiliate_binding_valid" CHECK("affiliate_bindings"."revision">0 AND "affiliate_bindings"."capture_seq">=0 AND "affiliate_bindings"."expires_at">"affiliate_bindings"."bound_at")
);
--> statement-breakpoint
CREATE INDEX `affiliate_binding_profile` ON `affiliate_bindings` (`affiliate_id`,`expires_at`);--> statement-breakpoint
CREATE TABLE `affiliate_events` (
	`id` text PRIMARY KEY NOT NULL,
	`entity_id` text NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`operation` text NOT NULL,
	`reason` text NOT NULL,
	`revision` integer NOT NULL,
	`before_json` text NOT NULL,
	`after_json` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "affiliate_event_valid" CHECK("affiliate_events"."revision">0 AND "affiliate_events"."operation" IN('SETTINGS','PROFILE','GROUP','MEMBERS','INVITE','ACCEPT','REVOKE','REINSTATE','CLAIM','REVIEW','PAYMENT','RETURN','VOID') AND json_valid("affiliate_events"."before_json") AND json_valid("affiliate_events"."after_json"))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `affiliate_actor_request` ON `affiliate_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE INDEX `affiliate_event_history` ON `affiliate_events` (`entity_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `affiliate_payments` (
	`id` text PRIMARY KEY NOT NULL,
	`affiliate_id` text NOT NULL,
	`booking_id` text NOT NULL,
	`review_id` text NOT NULL,
	`type` text NOT NULL,
	`currency` text NOT NULL,
	`amount_minor` integer NOT NULL,
	`document` text NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`occurred_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	`voided_at` integer DEFAULT 0 NOT NULL,
	`voided_by` text,
	`void_key` text,
	CONSTRAINT "affiliate_payment_valid" CHECK("affiliate_payments"."type" IN('PAYMENT','RETURN') AND "affiliate_payments"."amount_minor">0 AND "affiliate_payments"."amount_minor"<=1000000000000 AND typeof("affiliate_payments"."amount_minor")='integer' AND json_valid("affiliate_payments"."document") AND "affiliate_payments"."voided_at">=0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `affiliate_payment_request` ON `affiliate_payments` (`actor`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `affiliate_payment_void_request` ON `affiliate_payments` (`voided_by`,`void_key`);--> statement-breakpoint
CREATE INDEX `affiliate_payment_booking` ON `affiliate_payments` (`booking_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `affiliate_payment_profile` ON `affiliate_payments` (`affiliate_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `affiliate_reviews` (
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`revision` integer NOT NULL,
	`currency` text NOT NULL,
	`approved_minor` integer NOT NULL,
	`booking_source` text NOT NULL,
	`document` text NOT NULL,
	`actor` text NOT NULL,
	`reason` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "affiliate_review_valid" CHECK("affiliate_reviews"."revision">0 AND "affiliate_reviews"."approved_minor">=0 AND typeof("affiliate_reviews"."approved_minor")='integer' AND json_valid("affiliate_reviews"."booking_source") AND json_valid("affiliate_reviews"."document"))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `affiliate_booking_review` ON `affiliate_reviews` (`booking_id`,`revision`);--> statement-breakpoint
CREATE TABLE `affiliate_state` (
	`id` text PRIMARY KEY NOT NULL,
	`document` text NOT NULL,
	`revision` integer NOT NULL,
	`capture_seq` integer DEFAULT 0 NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "affiliate_state_valid" CHECK("affiliate_state"."id"='global' AND "affiliate_state"."revision">=0 AND "affiliate_state"."capture_seq">=0 AND typeof("affiliate_state"."capture_seq")='integer' AND json_valid("affiliate_state"."document"))
);
--> statement-breakpoint
CREATE TABLE `affiliate_visits` (
	`visitor_hash` text PRIMARY KEY NOT NULL,
	`affiliate_id` text NOT NULL,
	`capture_seq` integer NOT NULL,
	`revision` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`claimed_by` text,
	`claimed_at` integer DEFAULT 0 NOT NULL,
	CONSTRAINT "affiliate_visit_valid" CHECK(length("affiliate_visits"."visitor_hash")=64 AND "affiliate_visits"."visitor_hash" NOT GLOB '*[^0-9a-f]*' AND "affiliate_visits"."capture_seq">0 AND "affiliate_visits"."revision">0 AND "affiliate_visits"."expires_at">"affiliate_visits"."updated_at" AND (("affiliate_visits"."claimed_by" IS NULL AND "affiliate_visits"."claimed_at"=0) OR ("affiliate_visits"."claimed_by" IS NOT NULL AND "affiliate_visits"."claimed_at">="affiliate_visits"."created_at")))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `affiliate_visits_capture_seq_unique` ON `affiliate_visits` (`capture_seq`);--> statement-breakpoint
CREATE INDEX `affiliate_visit_expiry` ON `affiliate_visits` (`expires_at`);--> statement-breakpoint
CREATE INDEX `affiliate_visit_profile` ON `affiliate_visits` (`affiliate_id`);