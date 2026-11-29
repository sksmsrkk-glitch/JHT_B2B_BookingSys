CREATE TABLE `welcome_board_events` (
	`id` text PRIMARY KEY NOT NULL,
	`service` text NOT NULL,
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`operation` text NOT NULL,
	`revision` integer NOT NULL,
	`reason` text NOT NULL,
	`before_json` text NOT NULL,
	`after_json` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "welcome_board_event_valid" CHECK("welcome_board_events"."service" IN('PICKUP','DROPOFF','ONE_WAY','CHARTER') AND "welcome_board_events"."operation" IN('SAVE','RESTORE') AND "welcome_board_events"."revision">0 AND length("welcome_board_events"."fingerprint")=64 AND json_valid("welcome_board_events"."before_json") AND json_valid("welcome_board_events"."after_json"))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `welcome_board_actor_key` ON `welcome_board_events` (`actor`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `welcome_board_revision` ON `welcome_board_events` (`service`,`revision`);--> statement-breakpoint
CREATE TABLE `welcome_boards` (
	`service` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`document` text NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "welcome_board_valid" CHECK("welcome_boards"."service" IN('PICKUP','DROPOFF','ONE_WAY','CHARTER') AND typeof("welcome_boards"."revision")='integer' AND "welcome_boards"."revision">0 AND json_valid("welcome_boards"."document") AND COALESCE(json_extract("welcome_boards"."document",'$.service'),'')="welcome_boards"."service")
);
