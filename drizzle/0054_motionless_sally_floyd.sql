CREATE TABLE `service_area_places` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`agency_id` text,
	`document` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "service_area_place_valid" CHECK(json_valid("service_area_places"."document") AND json_type("service_area_places"."document")='object' AND json_extract("service_area_places"."document",'$.kind')='PLACE' AND json_extract("service_area_places"."document",'$.placeId')="service_area_places"."id" AND length(CAST("service_area_places"."document" AS BLOB))<=6000 AND "service_area_places"."expires_at">"service_area_places"."created_at" AND "service_area_places"."created_at">0)
);
--> statement-breakpoint
CREATE INDEX `service_area_place_owner_expiry` ON `service_area_places` (`owner_id`,`expires_at`);
--> statement-breakpoint
CREATE TRIGGER service_area_place_no_update BEFORE UPDATE ON service_area_places BEGIN SELECT RAISE(ABORT,'service_area_place_immutable'); END;
--> statement-breakpoint
CREATE TRIGGER service_area_place_insert_guard BEFORE INSERT ON service_area_places
WHEN NOT(COALESCE(json_extract(NEW.document,'$.kind'),'')='PLACE' AND COALESCE(json_extract(NEW.document,'$.placeId'),'')=NEW.id AND length(NEW.id) BETWEEN 1 AND 80 AND length(NEW.owner_id)>0 AND typeof(NEW.created_at)='integer' AND typeof(NEW.expires_at)='integer' AND NEW.created_at>0 AND NEW.expires_at>NEW.created_at AND NEW.expires_at<=NEW.created_at+2678400000)
BEGIN SELECT RAISE(ABORT,'service_area_place_invalid'); END;
