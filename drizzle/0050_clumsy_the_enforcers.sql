CREATE TABLE `quote_log_items` (
	`trace_id` text NOT NULL,
	`position` integer NOT NULL,
	`product_id` text NOT NULL,
	`option_id` text NOT NULL,
	`slot_id` text NOT NULL,
	`airport_code` text NOT NULL,
	`service_type` text NOT NULL,
	`service_date` text NOT NULL,
	`service_time` text NOT NULL,
	`timezone` text NOT NULL,
	`mapping_revision` integer NOT NULL,
	`selection` text NOT NULL,
	PRIMARY KEY(`trace_id`, `position`),
	CONSTRAINT "quote_log_item_valid" CHECK("quote_log_items"."position">=1 AND "quote_log_items"."position"<=20 AND "quote_log_items"."mapping_revision">=0 AND ("quote_log_items"."airport_code"='' OR (length("quote_log_items"."airport_code")=3 AND "quote_log_items"."airport_code" NOT GLOB '*[^A-Z]*')) AND "quote_log_items"."service_type" IN ('','PICKUP','DROPOFF','SINGLE') AND json_valid("quote_log_items"."selection") AND json_type("quote_log_items"."selection")='object' AND length("quote_log_items"."selection")<=1500)
);
--> statement-breakpoint
CREATE INDEX `quote_log_item_airport_date` ON `quote_log_items` (`airport_code`,`service_date`,`service_type`,`trace_id`);--> statement-breakpoint
CREATE INDEX `quote_log_item_product_date` ON `quote_log_items` (`product_id`,`service_date`,`trace_id`);--> statement-breakpoint
CREATE TABLE `quote_log_mappings` (
	`product_id` text NOT NULL,
	`option_id` text NOT NULL,
	`airport_code` text NOT NULL,
	`service_type` text NOT NULL,
	`revision` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`updated_by` text NOT NULL,
	PRIMARY KEY(`product_id`, `option_id`),
	CONSTRAINT "quote_log_mapping_valid" CHECK("quote_log_mappings"."revision">0 AND ("quote_log_mappings"."airport_code"='' OR (length("quote_log_mappings"."airport_code")=3 AND "quote_log_mappings"."airport_code" NOT GLOB '*[^A-Z]*')) AND "quote_log_mappings"."service_type" IN ('','PICKUP','DROPOFF','SINGLE'))
);
--> statement-breakpoint
CREATE TABLE `quote_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`quote_id` text NOT NULL,
	`kind` text NOT NULL,
	`channel` text NOT NULL,
	`actor_subject` text NOT NULL,
	`agency_id` text,
	`status` text NOT NULL,
	`http_status` integer NOT NULL,
	`failure_code` text NOT NULL,
	`request_summary` text NOT NULL,
	`result_summary` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`finished_at` integer NOT NULL,
	`deadline_at` integer NOT NULL,
	`revision` integer NOT NULL,
	CONSTRAINT "quote_log_valid" CHECK("quote_logs"."kind" IN ('SINGLE','ORDER') AND "quote_logs"."channel"='JHT_B2B' AND "quote_logs"."status" IN ('STARTED','SUCCEEDED','REJECTED','FAILED','UNKNOWN') AND "quote_logs"."http_status">=0 AND "quote_logs"."http_status"<=599 AND "quote_logs"."revision">0 AND "quote_logs"."created_at">0 AND "quote_logs"."updated_at">="quote_logs"."created_at" AND "quote_logs"."deadline_at">"quote_logs"."created_at" AND ("quote_logs"."finished_at"=0 OR "quote_logs"."finished_at">="quote_logs"."created_at") AND json_valid("quote_logs"."request_summary") AND json_type("quote_logs"."request_summary")='object' AND length("quote_logs"."request_summary")<=2000 AND ("quote_logs"."result_summary" IS NULL OR (json_valid("quote_logs"."result_summary") AND json_type("quote_logs"."result_summary")='object' AND length("quote_logs"."result_summary")<=50000)) AND ("quote_logs"."status"<>'SUCCEEDED' OR "quote_logs"."result_summary" IS NOT NULL))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `quote_logs_quote_id_unique` ON `quote_logs` (`quote_id`);--> statement-breakpoint
CREATE INDEX `quote_log_requested` ON `quote_logs` (`created_at`,`id`);--> statement-breakpoint
CREATE INDEX `quote_log_agency_requested` ON `quote_logs` (`agency_id`,`created_at`,`id`);--> statement-breakpoint
CREATE INDEX `quote_log_state_requested` ON `quote_logs` (`status`,`created_at`,`id`);