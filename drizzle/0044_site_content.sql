CREATE TABLE `site_assets` (
	`id` text PRIMARY KEY NOT NULL,
	`purpose` text NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`name` text NOT NULL,
	`mime` text NOT NULL,
	`bytes` integer NOT NULL,
	`sha256` text NOT NULL,
	`object_key` text NOT NULL,
	`status` text NOT NULL,
	`revision` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "site_asset_valid" CHECK("site_assets"."purpose" IN('LOGO','FAVICON','IMAGE') AND "site_assets"."status" IN('UPLOADING','READY','RETIRED') AND "site_assets"."mime" IN('image/png','image/jpeg') AND "site_assets"."bytes">0 AND "site_assets"."bytes"<=1048576 AND ("site_assets"."purpose"<>'LOGO' OR ("site_assets"."mime"='image/png' AND "site_assets"."bytes"<=204800)) AND "site_assets"."revision">0 AND length("site_assets"."sha256")=64 AND length("site_assets"."fingerprint")=64)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `site_asset_actor_key` ON `site_assets` (`actor`,`request_key`);--> statement-breakpoint
CREATE TABLE `site_content_events` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`document_id` text NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`operation` text NOT NULL,
	`revision` integer NOT NULL,
	`reason` text NOT NULL,
	`before_json` text NOT NULL,
	`after_json` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "site_event_valid" CHECK("site_content_events"."kind" IN('PORTAL','PAGE','NOTICE') AND "site_content_events"."operation" IN('SAVE','PUBLISH','UNPUBLISH','RESTORE_DRAFT') AND "site_content_events"."revision">0 AND length("site_content_events"."fingerprint")=64 AND json_valid("site_content_events"."before_json") AND json_valid("site_content_events"."after_json"))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `site_event_actor_key` ON `site_content_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `site_event_revision` ON `site_content_events` (`kind`,`document_id`,`revision`);--> statement-breakpoint
CREATE TABLE `site_content_refs` (
	`document_kind` text NOT NULL,
	`document_id` text NOT NULL,
	`edition` text NOT NULL,
	`revision` integer NOT NULL,
	`ref_key` text NOT NULL,
	`ref_kind` text NOT NULL,
	`ref_id` text NOT NULL,
	`active` integer NOT NULL,
	`product_id` text,
	`page_id` text,
	PRIMARY KEY(`document_kind`, `document_id`, `edition`, `ref_key`),
	CONSTRAINT "site_reference_valid" CHECK("site_content_refs"."edition" IN('DRAFT','PUBLISHED') AND "site_content_refs"."ref_kind" IN('ASSET','PRODUCT','PAGE') AND "site_content_refs"."active" IN(0,1) AND "site_content_refs"."revision">0)
);
--> statement-breakpoint
CREATE INDEX `site_reference_target` ON `site_content_refs` (`ref_kind`,`ref_id`,`edition`);--> statement-breakpoint
CREATE TABLE `site_documents` (
	`kind` text NOT NULL,
	`id` text NOT NULL,
	`slug` text NOT NULL,
	`revision` integer NOT NULL,
	`draft_json` text NOT NULL,
	`published_revision` integer NOT NULL,
	`published_json` text,
	`identity_json` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`published_at` integer NOT NULL,
	PRIMARY KEY(`kind`, `id`),
	CONSTRAINT "site_document_valid" CHECK("site_documents"."kind" IN('PORTAL','PAGE','NOTICE') AND typeof("site_documents"."revision")='integer' AND "site_documents"."revision">0 AND typeof("site_documents"."published_revision")='integer' AND "site_documents"."published_revision">=0 AND "site_documents"."published_revision"<="site_documents"."revision" AND json_valid("site_documents"."draft_json") AND COALESCE(json_extract("site_documents"."draft_json",'$.kind'),'')="site_documents"."kind" AND COALESCE(json_extract("site_documents"."draft_json",'$.id'),'')="site_documents"."id" AND ("site_documents"."published_json" IS NULL OR (json_valid("site_documents"."published_json") AND COALESCE(json_extract("site_documents"."published_json",'$.kind'),'')="site_documents"."kind" AND COALESCE(json_extract("site_documents"."published_json",'$.id'),'')="site_documents"."id" AND "site_documents"."published_revision">0 AND "site_documents"."identity_json" IS NOT NULL)) AND ("site_documents"."published_revision"=0 OR "site_documents"."identity_json" IS NOT NULL) AND ("site_documents"."identity_json" IS NULL OR (json_valid("site_documents"."identity_json") AND COALESCE(json_extract("site_documents"."identity_json",'$.kind'),'')="site_documents"."kind" AND COALESCE(json_extract("site_documents"."identity_json",'$.id'),'')="site_documents"."id")))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `site_page_slug` ON `site_documents` (`slug`) WHERE slug<>'';
--> statement-breakpoint
CREATE TABLE `site_asset_events` (
	`id` text PRIMARY KEY NOT NULL,
	`asset_id` text NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`operation` text NOT NULL,
	`revision` integer NOT NULL,
	`reason` text NOT NULL,
	`before_json` text NOT NULL,
	`after_json` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "site_asset_event_valid" CHECK("site_asset_events"."operation" IN('UPLOAD_READY','RETIRE') AND "site_asset_events"."revision">0 AND length("site_asset_events"."fingerprint")=64 AND json_valid("site_asset_events"."before_json") AND json_valid("site_asset_events"."after_json"))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `site_asset_event_key` ON `site_asset_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `site_asset_event_revision` ON `site_asset_events` (`asset_id`,`revision`);