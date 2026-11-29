CREATE INDEX `ticket_event_code_time` ON `ticket_events` (`code_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `ticket_lookup_code_time` ON `ticket_lookups` (`code_id`,`created_at`);