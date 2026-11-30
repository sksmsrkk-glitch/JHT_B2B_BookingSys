CREATE TABLE `product_registrations` (
	`product_id` text PRIMARY KEY NOT NULL,
	`creator_user_id` text NOT NULL,
	`creator_name` text NOT NULL,
	`created_at` integer NOT NULL,
	`source_operator` text NOT NULL,
	`origin_job_id` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `product_registration_creator` ON `product_registrations` (`creator_user_id`,`product_id`);--> statement-breakpoint
CREATE INDEX `product_registration_source_operator` ON `product_registrations` (`source_operator`,`product_id`);
--> statement-breakpoint
CREATE TRIGGER product_registration_immutable BEFORE UPDATE ON product_registrations BEGIN SELECT RAISE(ABORT, 'product_registration_immutable'); END;
