CREATE TABLE `booking_classifications` (
	`booking_id` text NOT NULL,
	`booking_version` integer NOT NULL,
	`document` text NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`booking_id`, `booking_version`)
);
--> statement-breakpoint
CREATE TABLE `catalog_tag_links` (
	`product_id` text NOT NULL,
	`package_id` text NOT NULL,
	`tag_id` text NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`product_id`, `package_id`, `tag_id`)
);
--> statement-breakpoint
CREATE INDEX `catalog_tag_link_tag` ON `catalog_tag_links` (`tag_id`,`product_id`);--> statement-breakpoint
CREATE TABLE `catalog_taxonomy` (
	`id` text PRIMARY KEY NOT NULL,
	`document` text NOT NULL,
	`revision` integer NOT NULL
);

--> statement-breakpoint
CREATE TRIGGER booking_classification_insert AFTER INSERT ON bookings BEGIN INSERT INTO booking_classifications(booking_id,booking_version,document,created_at) VALUES(NEW.id,NEW.status_version,json_object('version',1,'coverage','AT_BOOKING','tags',json((SELECT COALESCE(json_group_array(json_object('groupId',json_extract(g.value,'$.id'),'groupName',json_extract(g.value,'$.name'),'tagId',json_extract(t.value,'$.id'),'packageId',l.package_id,'path',json_extract(t.value,'$.path'),'public',json_extract(g.value,'$.public'))),'[]') FROM catalog_tag_links l JOIN json_each(COALESCE((SELECT document FROM catalog_taxonomy WHERE id='global'),'{}'),'$.tags') t ON json_extract(t.value,'$.id')=l.tag_id JOIN json_each(COALESCE((SELECT document FROM catalog_taxonomy WHERE id='global'),'{}'),'$.groups') g ON json_extract(g.value,'$.id')=json_extract(t.value,'$.groupId') WHERE l.product_id=NEW.product_id AND(l.package_id='' OR l.package_id=COALESCE(json_extract(NEW.snapshot,'$.selection.packageId'),'')) AND json_extract(t.value,'$.effectiveActive')=1 AND json_extract(g.value,'$.status')='ACTIVE'))),NEW.created_at); END;
--> statement-breakpoint
CREATE TRIGGER booking_classification_version AFTER UPDATE OF status_version ON bookings WHEN NEW.status_version<>OLD.status_version BEGIN INSERT INTO booking_classifications(booking_id,booking_version,document,created_at) VALUES(NEW.id,NEW.status_version,CASE WHEN NEW.product_id<>OLD.product_id OR COALESCE(json_extract(NEW.snapshot,'$.selection.packageId'),'')<>COALESCE(json_extract(OLD.snapshot,'$.selection.packageId'),'') THEN json_object('version',1,'coverage','AT_PRODUCT_AMENDMENT','tags',json((SELECT COALESCE(json_group_array(json_object('groupId',json_extract(g.value,'$.id'),'groupName',json_extract(g.value,'$.name'),'tagId',json_extract(t.value,'$.id'),'packageId',l.package_id,'path',json_extract(t.value,'$.path'),'public',json_extract(g.value,'$.public'))),'[]') FROM catalog_tag_links l JOIN json_each(COALESCE((SELECT document FROM catalog_taxonomy WHERE id='global'),'{}'),'$.tags') t ON json_extract(t.value,'$.id')=l.tag_id JOIN json_each(COALESCE((SELECT document FROM catalog_taxonomy WHERE id='global'),'{}'),'$.groups') g ON json_extract(g.value,'$.id')=json_extract(t.value,'$.groupId') WHERE l.product_id=NEW.product_id AND(l.package_id='' OR l.package_id=COALESCE(json_extract(NEW.snapshot,'$.selection.packageId'),'')) AND json_extract(t.value,'$.effectiveActive')=1 AND json_extract(g.value,'$.status')='ACTIVE'))) ELSE COALESCE((SELECT document FROM booking_classifications WHERE booking_id=OLD.id AND booking_version=OLD.status_version),'{"version":1,"coverage":"UNRECORDED_LEGACY","tags":[]}') END,NEW.status_updated_at); END;
