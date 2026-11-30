CREATE TABLE `external_access_events` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`target_id` text NOT NULL,
	`supplier_id` text,
	`operation` text NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`detail` text NOT NULL,
	`result` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "external_access_event_valid" CHECK("external_access_events"."kind" IN ('SUPPLIER','SUPPORT') AND length("external_access_events"."operation") BETWEEN 1 AND 40 AND json_valid("external_access_events"."detail") AND json_type("external_access_events"."detail")='object' AND length("external_access_events"."detail")<=100000 AND json_valid("external_access_events"."result") AND json_type("external_access_events"."result")='object' AND length("external_access_events"."result")<=5000)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `external_access_actor_key` ON `external_access_events` (`kind`,`actor`,`request_key`);--> statement-breakpoint
CREATE INDEX `external_access_target_time` ON `external_access_events` (`kind`,`target_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `external_access_supplier_time` ON `external_access_events` (`supplier_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `support_grants` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`name` text NOT NULL,
	`permissions` text NOT NULL,
	`scopes` text NOT NULL,
	`starts_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`status` text NOT NULL,
	`user_id` text,
	`invite_hash` text NOT NULL,
	`revision` integer NOT NULL,
	`reason` text NOT NULL,
	`requested_by` text NOT NULL,
	`approved_by` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "support_grant_valid" CHECK("support_grants"."status" IN ('PENDING','INVITED','ACTIVE','REJECTED','REVOKED') AND "support_grants"."revision">0 AND "support_grants"."starts_at">0 AND "support_grants"."expires_at">"support_grants"."starts_at" AND "support_grants"."expires_at"-"support_grants"."starts_at"<=7200000 AND "support_grants"."email"=lower("support_grants"."email") AND json_valid("support_grants"."permissions") AND json_type("support_grants"."permissions")='array' AND json_array_length("support_grants"."permissions")>0 AND json_valid("support_grants"."scopes") AND json_type("support_grants"."scopes")='array' AND json_array_length("support_grants"."scopes") BETWEEN 1 AND 3 AND ("support_grants"."status"<>'ACTIVE' OR ("support_grants"."user_id" IS NOT NULL AND "support_grants"."approved_by"<>'')))
);
--> statement-breakpoint
CREATE INDEX `support_subject_time` ON `support_grants` (`user_id`,`status`,`expires_at`);--> statement-breakpoint
CREATE INDEX `support_email_window` ON `support_grants` (`email`,`status`,`starts_at`,`expires_at`);--> statement-breakpoint
CREATE TABLE `vendor_accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`supplier_id` text NOT NULL,
	`role_id` text NOT NULL,
	`email` text NOT NULL,
	`name` text NOT NULL,
	`user_id` text,
	`status` text NOT NULL,
	`resource_scope` text NOT NULL,
	`resource_ids` text NOT NULL,
	`access_until` integer NOT NULL,
	`invite_hash` text NOT NULL,
	`invite_until` integer NOT NULL,
	`revision` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "vendor_account_valid" CHECK("vendor_accounts"."status" IN ('INVITED','ACTIVE','SUSPENDED','REVOKED') AND "vendor_accounts"."resource_scope" IN ('ALL','SELECTED') AND "vendor_accounts"."revision">0 AND "vendor_accounts"."access_until">=0 AND "vendor_accounts"."invite_until">=0 AND "vendor_accounts"."email"=lower("vendor_accounts"."email") AND json_valid("vendor_accounts"."resource_ids") AND json_type("vendor_accounts"."resource_ids")='array' AND json_array_length("vendor_accounts"."resource_ids")<=100 AND (("vendor_accounts"."resource_scope"='ALL' AND json_array_length("vendor_accounts"."resource_ids")=0) OR ("vendor_accounts"."resource_scope"='SELECTED' AND json_array_length("vendor_accounts"."resource_ids")>0)) AND ("vendor_accounts"."status"<>'ACTIVE' OR "vendor_accounts"."user_id" IS NOT NULL))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `vendor_supplier_email` ON `vendor_accounts` (`supplier_id`,`email`);--> statement-breakpoint
CREATE UNIQUE INDEX `vendor_supplier_subject` ON `vendor_accounts` (`supplier_id`,`user_id`);--> statement-breakpoint
CREATE INDEX `vendor_subject_status` ON `vendor_accounts` (`user_id`,`status`);--> statement-breakpoint
CREATE INDEX `vendor_supplier_status` ON `vendor_accounts` (`supplier_id`,`status`,`updated_at`);--> statement-breakpoint
CREATE TABLE `vendor_roles` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text NOT NULL,
	`permissions` text NOT NULL,
	`status` text NOT NULL,
	`revision` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "vendor_role_valid" CHECK("vendor_roles"."status" IN ('ACTIVE','INACTIVE') AND "vendor_roles"."revision">0 AND json_valid("vendor_roles"."permissions") AND json_type("vendor_roles"."permissions")='array' AND json_array_length("vendor_roles"."permissions")<=4)
);
--> statement-breakpoint
CREATE TABLE `vendor_shares` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`supplier_id` text NOT NULL,
	`status` text NOT NULL,
	`revision` integer NOT NULL,
	`source_vector` text NOT NULL,
	`document` text NOT NULL,
	`message` text NOT NULL,
	`response` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "vendor_share_valid" CHECK("vendor_shares"."status" IN ('SHARED','REVOKED') AND "vendor_shares"."revision">0 AND json_valid("vendor_shares"."document") AND json_type("vendor_shares"."document")='object' AND length("vendor_shares"."document")<=25000 AND json_valid("vendor_shares"."response") AND json_type("vendor_shares"."response")='object' AND length("vendor_shares"."response")<=2500 AND length("vendor_shares"."message")<=1000)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `vendor_shares_order_id_unique` ON `vendor_shares` (`order_id`);--> statement-breakpoint
CREATE INDEX `vendor_share_supplier_time` ON `vendor_shares` (`supplier_id`,`updated_at`,`id`);