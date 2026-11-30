CREATE TABLE `product_copy_operations` (
	`actor` text NOT NULL,
	`request_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`source_id` text NOT NULL,
	`target_id` text NOT NULL,
	`request` text NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`actor`, `request_key`)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `product_copy_operations_target_id_unique` ON `product_copy_operations` (`target_id`);--> statement-breakpoint
CREATE INDEX `product_copy_source` ON `product_copy_operations` (`source_id`,`created_at`);
--> statement-breakpoint
CREATE TRIGGER product_copy_immutable_update BEFORE UPDATE ON product_copy_operations BEGIN SELECT RAISE(ABORT, 'product_copy_operations are immutable'); END;
--> statement-breakpoint
CREATE TRIGGER product_copy_immutable_delete BEFORE DELETE ON product_copy_operations BEGIN SELECT RAISE(ABORT, 'product_copy_operations are immutable'); END;
