PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_supplier_ticket_items` (
	`id` text PRIMARY KEY NOT NULL,
	`template_id` text NOT NULL,
	`batch_id` text NOT NULL,
	`supplier_id` text NOT NULL,
	`code_hash` text NOT NULL,
	`code_value` text NOT NULL,
	`category` text NOT NULL,
	`status` text NOT NULL,
	`allocation_id` text,
	`created_at` integer NOT NULL,
	CONSTRAINT "supplier_ticket_item_valid" CHECK("__new_supplier_ticket_items"."status" IN ('FREE','ISSUED','QUARANTINED','VOID') AND "__new_supplier_ticket_items"."category" IN ('ORDER','ADULT','CHILD','INFANT','PAX','SENIOR','YOUTH','STUDENT') AND ("__new_supplier_ticket_items"."status"='ISSUED')=("__new_supplier_ticket_items"."allocation_id" IS NOT NULL))
);
--> statement-breakpoint
INSERT INTO `__new_supplier_ticket_items`("id", "template_id", "batch_id", "supplier_id", "code_hash", "code_value", "category", "status", "allocation_id", "created_at") SELECT "id", "template_id", "batch_id", "supplier_id", "code_hash", "code_value", "category", "status", "allocation_id", "created_at" FROM `supplier_ticket_items`;--> statement-breakpoint
DROP TABLE `supplier_ticket_items`;--> statement-breakpoint
ALTER TABLE `__new_supplier_ticket_items` RENAME TO `supplier_ticket_items`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `supplier_ticket_external_code` ON `supplier_ticket_items` (`supplier_id`,`code_hash`);--> statement-breakpoint
CREATE INDEX `supplier_ticket_item_stock` ON `supplier_ticket_items` (`template_id`,`status`,`category`,`batch_id`);--> statement-breakpoint
CREATE INDEX `supplier_ticket_item_allocation` ON `supplier_ticket_items` (`allocation_id`);--> statement-breakpoint
CREATE TABLE `__new_ticket_codes` (
	`id` text PRIMARY KEY NOT NULL,
	`set_id` text NOT NULL,
	`booking_id` text NOT NULL,
	`code_hash` text NOT NULL,
	`code_value` text NOT NULL,
	`ordinal` integer NOT NULL,
	`counts` text NOT NULL,
	`used` text NOT NULL,
	`revision` integer NOT NULL,
	`valid_from` integer NOT NULL,
	`valid_until` integer NOT NULL,
	`status` text NOT NULL,
	`seats` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "ticket_code_valid" CHECK("__new_ticket_codes"."revision">0 AND "__new_ticket_codes"."ordinal">0 AND "__new_ticket_codes"."valid_until">"__new_ticket_codes"."valid_from" AND "__new_ticket_codes"."status" IN ('ACTIVE','VOID') AND json_valid("__new_ticket_codes"."counts") AND json_type("__new_ticket_codes"."counts")='object' AND json_remove("__new_ticket_codes"."counts",'$.ADULT','$.CHILD','$.INFANT','$.PAX','$.SENIOR','$.YOUTH','$.STUDENT')='{}' AND COALESCE(json_type("__new_ticket_codes"."counts",'$.ADULT'),'')='integer' AND COALESCE(json_type("__new_ticket_codes"."counts",'$.CHILD'),'')='integer' AND COALESCE(json_type("__new_ticket_codes"."counts",'$.INFANT'),'')='integer' AND COALESCE(json_type("__new_ticket_codes"."counts",'$.PAX'),'') IN ('','integer') AND COALESCE(json_type("__new_ticket_codes"."counts",'$.SENIOR'),'') IN ('','integer') AND COALESCE(json_type("__new_ticket_codes"."counts",'$.YOUTH'),'') IN ('','integer') AND COALESCE(json_type("__new_ticket_codes"."counts",'$.STUDENT'),'') IN ('','integer') AND json_valid("__new_ticket_codes"."used") AND json_type("__new_ticket_codes"."used")='object' AND json_remove("__new_ticket_codes"."used",'$.ADULT','$.CHILD','$.INFANT','$.PAX','$.SENIOR','$.YOUTH','$.STUDENT')='{}' AND COALESCE(json_type("__new_ticket_codes"."used",'$.ADULT'),'')='integer' AND COALESCE(json_type("__new_ticket_codes"."used",'$.CHILD'),'')='integer' AND COALESCE(json_type("__new_ticket_codes"."used",'$.INFANT'),'')='integer' AND COALESCE(json_type("__new_ticket_codes"."used",'$.PAX'),'') IN ('','integer') AND COALESCE(json_type("__new_ticket_codes"."used",'$.SENIOR'),'') IN ('','integer') AND COALESCE(json_type("__new_ticket_codes"."used",'$.YOUTH'),'') IN ('','integer') AND COALESCE(json_type("__new_ticket_codes"."used",'$.STUDENT'),'') IN ('','integer') AND json_valid("__new_ticket_codes"."seats") AND json_type("__new_ticket_codes"."seats")='array' AND COALESCE(json_extract("__new_ticket_codes"."counts",'$.ADULT'),0) BETWEEN 0 AND 100 AND COALESCE(json_extract("__new_ticket_codes"."used",'$.ADULT'),0) BETWEEN 0 AND COALESCE(json_extract("__new_ticket_codes"."counts",'$.ADULT'),0) AND COALESCE(json_extract("__new_ticket_codes"."counts",'$.CHILD'),0) BETWEEN 0 AND 100 AND COALESCE(json_extract("__new_ticket_codes"."used",'$.CHILD'),0) BETWEEN 0 AND COALESCE(json_extract("__new_ticket_codes"."counts",'$.CHILD'),0) AND COALESCE(json_extract("__new_ticket_codes"."counts",'$.INFANT'),0) BETWEEN 0 AND 100 AND COALESCE(json_extract("__new_ticket_codes"."used",'$.INFANT'),0) BETWEEN 0 AND COALESCE(json_extract("__new_ticket_codes"."counts",'$.INFANT'),0) AND COALESCE(json_extract("__new_ticket_codes"."counts",'$.PAX'),0) BETWEEN 0 AND 100 AND COALESCE(json_extract("__new_ticket_codes"."used",'$.PAX'),0) BETWEEN 0 AND COALESCE(json_extract("__new_ticket_codes"."counts",'$.PAX'),0) AND COALESCE(json_extract("__new_ticket_codes"."counts",'$.SENIOR'),0) BETWEEN 0 AND 100 AND COALESCE(json_extract("__new_ticket_codes"."used",'$.SENIOR'),0) BETWEEN 0 AND COALESCE(json_extract("__new_ticket_codes"."counts",'$.SENIOR'),0) AND COALESCE(json_extract("__new_ticket_codes"."counts",'$.YOUTH'),0) BETWEEN 0 AND 100 AND COALESCE(json_extract("__new_ticket_codes"."used",'$.YOUTH'),0) BETWEEN 0 AND COALESCE(json_extract("__new_ticket_codes"."counts",'$.YOUTH'),0) AND COALESCE(json_extract("__new_ticket_codes"."counts",'$.STUDENT'),0) BETWEEN 0 AND 100 AND COALESCE(json_extract("__new_ticket_codes"."used",'$.STUDENT'),0) BETWEEN 0 AND COALESCE(json_extract("__new_ticket_codes"."counts",'$.STUDENT'),0) AND (COALESCE(json_extract("__new_ticket_codes"."counts",'$.ADULT'),0)+COALESCE(json_extract("__new_ticket_codes"."counts",'$.CHILD'),0)+COALESCE(json_extract("__new_ticket_codes"."counts",'$.INFANT'),0)+COALESCE(json_extract("__new_ticket_codes"."counts",'$.PAX'),0)+COALESCE(json_extract("__new_ticket_codes"."counts",'$.SENIOR'),0)+COALESCE(json_extract("__new_ticket_codes"."counts",'$.YOUTH'),0)+COALESCE(json_extract("__new_ticket_codes"."counts",'$.STUDENT'),0)) BETWEEN 1 AND 100)
);
--> statement-breakpoint
INSERT INTO `__new_ticket_codes`("id", "set_id", "booking_id", "code_hash", "code_value", "ordinal", "counts", "used", "revision", "valid_from", "valid_until", "status", "seats", "created_at") SELECT "id", "set_id", "booking_id", "code_hash", "code_value", "ordinal", "counts", "used", "revision", "valid_from", "valid_until", "status", "seats", "created_at" FROM `ticket_codes`;--> statement-breakpoint
DROP TABLE `ticket_codes`;--> statement-breakpoint
ALTER TABLE `__new_ticket_codes` RENAME TO `ticket_codes`;--> statement-breakpoint
CREATE UNIQUE INDEX `ticket_codes_code_hash_unique` ON `ticket_codes` (`code_hash`);--> statement-breakpoint
CREATE UNIQUE INDEX `ticket_code_ordinal` ON `ticket_codes` (`set_id`,`ordinal`);--> statement-breakpoint
CREATE INDEX `ticket_code_booking` ON `ticket_codes` (`booking_id`,`status`);