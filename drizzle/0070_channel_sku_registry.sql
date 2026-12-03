CREATE TABLE `channel_mapping_events` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`kind` text NOT NULL,
	`entity_id` text NOT NULL,
	`revision` integer NOT NULL,
	`reason` text NOT NULL,
	`before_json` text NOT NULL,
	`after_json` text NOT NULL,
	`result_json` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "channel_mapping_event_valid" CHECK("channel_mapping_events"."kind" IN ('CHANNEL','MAPPING') AND "channel_mapping_events"."revision">0 AND "channel_mapping_events"."created_at">0 AND length("channel_mapping_events"."actor") BETWEEN 1 AND 100 AND length("channel_mapping_events"."request_key") BETWEEN 8 AND 100 AND length("channel_mapping_events"."fingerprint")=64 AND "channel_mapping_events"."fingerprint" NOT GLOB '*[^a-f0-9]*' AND length("channel_mapping_events"."reason") BETWEEN 2 AND 500 AND json_valid("channel_mapping_events"."before_json") AND json_valid("channel_mapping_events"."after_json") AND json_valid("channel_mapping_events"."result_json") AND length(CAST("channel_mapping_events"."before_json" AS BLOB))<=65536 AND length(CAST("channel_mapping_events"."after_json" AS BLOB))<=65536 AND length(CAST("channel_mapping_events"."result_json" AS BLOB))<=65536)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `channel_mapping_event_request` ON `channel_mapping_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `channel_mapping_event_revision` ON `channel_mapping_events` (`kind`,`entity_id`,`revision`);--> statement-breakpoint
CREATE INDEX `channel_mapping_event_entity` ON `channel_mapping_events` (`kind`,`entity_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `channel_sku_mappings` (
	`id` text PRIMARY KEY NOT NULL,
	`channel_id` text NOT NULL,
	`external_product_id` text NOT NULL,
	`external_sku_id` text NOT NULL,
	`label` text NOT NULL,
	`product_id` text NOT NULL,
	`package_id` text NOT NULL,
	`option_id` text NOT NULL,
	`slot_id` text NOT NULL,
	`fare_id` text NOT NULL,
	`status` text NOT NULL,
	`revision` integer NOT NULL,
	`created_by` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`channel_id`) REFERENCES `sales_channels`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "channel_sku_valid" CHECK(length("channel_sku_mappings"."id") BETWEEN 1 AND 80 AND length("channel_sku_mappings"."external_product_id")<=128 AND length("channel_sku_mappings"."external_sku_id") BETWEEN 1 AND 128 AND length("channel_sku_mappings"."label") BETWEEN 1 AND 160 AND length("channel_sku_mappings"."product_id") BETWEEN 1 AND 80 AND length("channel_sku_mappings"."package_id")<=80 AND length("channel_sku_mappings"."option_id")<=80 AND length("channel_sku_mappings"."slot_id")<=80 AND length("channel_sku_mappings"."fare_id")<=80 AND (("channel_sku_mappings"."package_id"='' AND "channel_sku_mappings"."option_id"='' AND "channel_sku_mappings"."slot_id"='' AND "channel_sku_mappings"."fare_id"='') OR ("channel_sku_mappings"."package_id"<>'' AND "channel_sku_mappings"."option_id"<>'' AND "channel_sku_mappings"."slot_id"<>'')) AND "channel_sku_mappings"."status" IN ('ACTIVE','INACTIVE') AND "channel_sku_mappings"."revision">0 AND "channel_sku_mappings"."created_at">0 AND "channel_sku_mappings"."updated_at">="channel_sku_mappings"."created_at")
);
--> statement-breakpoint
CREATE UNIQUE INDEX `channel_sku_external_identity` ON `channel_sku_mappings` (`channel_id`,`external_product_id`,`external_sku_id`);--> statement-breakpoint
CREATE INDEX `channel_sku_lookup` ON `channel_sku_mappings` (`channel_id`,`external_sku_id`);--> statement-breakpoint
CREATE INDEX `channel_sku_product` ON `channel_sku_mappings` (`product_id`,`status`);--> statement-breakpoint
CREATE TABLE `sales_channels` (
	`id` text PRIMARY KEY NOT NULL,
	`agency_id` text NOT NULL,
	`code` text NOT NULL,
	`name` text NOT NULL,
	`protocol` text NOT NULL,
	`status` text NOT NULL,
	`revision` integer NOT NULL,
	`created_by` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`agency_id`) REFERENCES `partner_agencies`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "sales_channel_valid" CHECK(length("sales_channels"."id") BETWEEN 1 AND 80 AND length("sales_channels"."code") BETWEEN 1 AND 60 AND length("sales_channels"."name") BETWEEN 1 AND 160 AND "sales_channels"."protocol" IN ('UNVERIFIED','BOOKINGMETA_V23') AND "sales_channels"."status" IN ('ACTIVE','INACTIVE') AND "sales_channels"."revision">0 AND "sales_channels"."created_at">0 AND "sales_channels"."updated_at">="sales_channels"."created_at")
);
--> statement-breakpoint
CREATE UNIQUE INDEX `sales_channel_agency_code` ON `sales_channels` (`agency_id`,`code`);--> statement-breakpoint
CREATE INDEX `sales_channel_status_id` ON `sales_channels` (`status`,`id`);
--> statement-breakpoint
CREATE TRIGGER channel_event_no_update BEFORE UPDATE ON channel_mapping_events BEGIN SELECT RAISE(ABORT,'channel_mapping_event_immutable'); END;
--> statement-breakpoint
CREATE TRIGGER channel_event_no_delete BEFORE DELETE ON channel_mapping_events BEGIN SELECT RAISE(ABORT,'channel_mapping_event_immutable'); END;
--> statement-breakpoint
CREATE TRIGGER sales_channel_no_delete BEFORE DELETE ON sales_channels BEGIN SELECT RAISE(ABORT,'channel_disable_instead'); END;
--> statement-breakpoint
CREATE TRIGGER sales_channel_identity BEFORE UPDATE ON sales_channels WHEN NEW.id<>OLD.id OR NEW.agency_id<>OLD.agency_id OR NEW.code<>OLD.code BEGIN SELECT RAISE(ABORT,'channel_identity_immutable'); END;
--> statement-breakpoint
CREATE TRIGGER channel_sku_no_delete BEFORE DELETE ON channel_sku_mappings BEGIN SELECT RAISE(ABORT,'channel_mapping_disable_instead'); END;
--> statement-breakpoint
CREATE TRIGGER channel_sku_identity BEFORE UPDATE ON channel_sku_mappings WHEN NEW.id<>OLD.id OR NEW.channel_id<>OLD.channel_id OR NEW.external_product_id<>OLD.external_product_id OR NEW.external_sku_id<>OLD.external_sku_id BEGIN SELECT RAISE(ABORT,'channel_mapping_identity_immutable'); END;
