CREATE TABLE `agreement_consents` (
	`id` text PRIMARY KEY NOT NULL,
	`target_kind` text NOT NULL,
	`target_id` text NOT NULL,
	`target_revision` integer NOT NULL,
	`subject` text NOT NULL,
	`scope` text NOT NULL,
	`locale` text NOT NULL,
	`requirements_revision` integer NOT NULL,
	`requirements` text NOT NULL,
	`document` text NOT NULL,
	`accepted_at` integer NOT NULL,
	CONSTRAINT "agreement_consent_valid" CHECK("agreement_consents"."target_kind" IN ('BOOKING','ORDER','APPLICATION') AND "agreement_consents"."target_revision">=0 AND "agreement_consents"."scope" IN ('BOOKING','APPLICATION') AND (("agreement_consents"."target_kind"='APPLICATION' AND "agreement_consents"."scope"='APPLICATION') OR ("agreement_consents"."target_kind"<>'APPLICATION' AND "agreement_consents"."scope"='BOOKING')) AND "agreement_consents"."locale" IN ('ko','en','zh-CN','ja','id','es') AND "agreement_consents"."requirements_revision">=0 AND json_valid("agreement_consents"."requirements") AND json_type("agreement_consents"."requirements")='object' AND length("agreement_consents"."requirements")<=5000 AND json_valid("agreement_consents"."document") AND json_type("agreement_consents"."document")='object' AND length("agreement_consents"."document")<=25000 AND "agreement_consents"."accepted_at">0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `agreement_consent_target` ON `agreement_consents` (`target_kind`,`target_id`,`target_revision`);--> statement-breakpoint
CREATE INDEX `agreement_consent_subject_time` ON `agreement_consents` (`subject`,`accepted_at`);--> statement-breakpoint
CREATE TABLE `agreement_editions` (
	`agreement_id` text NOT NULL,
	`edition` integer NOT NULL,
	`document` text NOT NULL,
	`content_hash` text NOT NULL,
	`created_by` text NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`agreement_id`, `edition`),
	CONSTRAINT "agreement_edition_valid" CHECK("agreement_editions"."edition">0 AND json_valid("agreement_editions"."document") AND json_type("agreement_editions"."document")='object' AND length("agreement_editions"."document")<=180000 AND length("agreement_editions"."content_hash")=64 AND "agreement_editions"."created_at">0)
);
--> statement-breakpoint
CREATE TABLE `agreement_events` (
	`id` text PRIMARY KEY NOT NULL,
	`agreement_id` text NOT NULL,
	`operation` text NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`reason` text NOT NULL,
	`before_json` text NOT NULL,
	`after_json` text NOT NULL,
	`result` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "agreement_event_valid" CHECK("agreement_events"."operation" IN ('CREATE','SAVE','PUBLISH','WITHDRAW') AND length("agreement_events"."request_key") BETWEEN 1 AND 80 AND length("agreement_events"."fingerprint")=64 AND json_valid("agreement_events"."before_json") AND json_valid("agreement_events"."after_json") AND json_valid("agreement_events"."result") AND length("agreement_events"."result")<=5000 AND "agreement_events"."created_at">0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `agreement_event_actor_key` ON `agreement_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE INDEX `agreement_event_target_time` ON `agreement_events` (`agreement_id`,`created_at`,`id`);--> statement-breakpoint
CREATE TABLE `agreement_reads` (
	`id` text PRIMARY KEY NOT NULL,
	`subject` text NOT NULL,
	`scope` text NOT NULL,
	`context_id` text NOT NULL,
	`agreement_id` text NOT NULL,
	`edition` integer NOT NULL,
	`locale` text NOT NULL,
	`content_hash` text NOT NULL,
	`read_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	CONSTRAINT "agreement_read_valid" CHECK("agreement_reads"."scope" IN ('BOOKING','APPLICATION') AND "agreement_reads"."locale" IN ('ko','en','zh-CN','ja','id','es') AND "agreement_reads"."edition">0 AND length("agreement_reads"."content_hash")=64 AND length("agreement_reads"."fingerprint")=64 AND "agreement_reads"."read_at">0 AND "agreement_reads"."expires_at">"agreement_reads"."read_at" AND "agreement_reads"."expires_at"-"agreement_reads"."read_at"<=1200000)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `agreement_read_subject_key` ON `agreement_reads` (`subject`,`request_key`);--> statement-breakpoint
CREATE INDEX `agreement_read_context` ON `agreement_reads` (`subject`,`scope`,`context_id`);--> statement-breakpoint
CREATE INDEX `agreement_read_expiry` ON `agreement_reads` (`expires_at`);--> statement-breakpoint
CREATE TABLE `agreement_states` (
	`scope` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	CONSTRAINT "agreement_state_valid" CHECK("agreement_states"."scope" IN ('BOOKING','APPLICATION') AND "agreement_states"."revision">=0 AND typeof("agreement_states"."revision")='integer')
);
--> statement-breakpoint
CREATE TABLE `agreements` (
	`id` text PRIMARY KEY NOT NULL,
	`draft` text NOT NULL,
	`revision` integer NOT NULL,
	`published_edition` integer NOT NULL,
	`active` integer NOT NULL,
	`updated_by` text NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "agreement_draft_valid" CHECK("agreements"."revision">0 AND "agreements"."published_edition">=0 AND "agreements"."active" IN (0,1) AND ("agreements"."active"=0 OR "agreements"."published_edition">0) AND json_valid("agreements"."draft") AND json_type("agreements"."draft")='object' AND length("agreements"."draft")<=180000)
);
--> statement-breakpoint
CREATE INDEX `agreement_active_edition` ON `agreements` (`active`,`published_edition`);
--> statement-breakpoint
INSERT INTO agreement_states(scope,revision) VALUES('BOOKING',0),('APPLICATION',0);
--> statement-breakpoint
CREATE TRIGGER agreement_edition_no_update BEFORE UPDATE ON agreement_editions BEGIN SELECT RAISE(ABORT,'agreement_edition_immutable'); END;
--> statement-breakpoint
CREATE TRIGGER agreement_edition_no_delete BEFORE DELETE ON agreement_editions BEGIN SELECT RAISE(ABORT,'agreement_edition_immutable'); END;
--> statement-breakpoint
CREATE TRIGGER agreement_consent_no_update BEFORE UPDATE ON agreement_consents BEGIN SELECT RAISE(ABORT,'agreement_consent_immutable'); END;
--> statement-breakpoint
CREATE TRIGGER agreement_consent_no_delete BEFORE DELETE ON agreement_consents BEGIN SELECT RAISE(ABORT,'agreement_consent_immutable'); END;
--> statement-breakpoint
CREATE TRIGGER agreement_event_no_update BEFORE UPDATE ON agreement_events BEGIN SELECT RAISE(ABORT,'agreement_event_immutable'); END;
--> statement-breakpoint
CREATE TRIGGER agreement_event_no_delete BEFORE DELETE ON agreement_events BEGIN SELECT RAISE(ABORT,'agreement_event_immutable'); END;
--> statement-breakpoint
CREATE TRIGGER agreement_read_no_update BEFORE UPDATE ON agreement_reads BEGIN SELECT RAISE(ABORT,'agreement_read_immutable'); END;
