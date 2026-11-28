CREATE TABLE `financial_note_invoice_links` (
	`note_id` text NOT NULL,
	`booking_id` text NOT NULL,
	`document_id` text NOT NULL,
	`edition` integer NOT NULL,
	`booking_version` integer NOT NULL,
	`number` text NOT NULL,
	`object_key` text NOT NULL,
	`sha256` text NOT NULL,
	`bytes` integer NOT NULL,
	PRIMARY KEY(`note_id`, `booking_id`)
);
--> statement-breakpoint
CREATE INDEX `financial_note_original_file` ON `financial_note_invoice_links` (`object_key`);--> statement-breakpoint
CREATE TABLE `financial_note_items` (
	`note_id` text NOT NULL,
	`booking_id` text NOT NULL,
	`entry_id` text NOT NULL,
	`origin_entry_key` text,
	`signed_amount` integer NOT NULL,
	`booking_version` integer NOT NULL,
	PRIMARY KEY(`note_id`, `booking_id`)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `financial_note_items_origin_entry_key_unique` ON `financial_note_items` (`origin_entry_key`);--> statement-breakpoint
CREATE INDEX `financial_note_booking` ON `financial_note_items` (`booking_id`);--> statement-breakpoint
CREATE TABLE `financial_notes` (
	`id` text PRIMARY KEY NOT NULL,
	`scope_kind` text NOT NULL,
	`scope_id` text NOT NULL,
	`sequence` integer NOT NULL,
	`number` text NOT NULL,
	`event_key` text NOT NULL,
	`cause` text NOT NULL,
	`signed_amount` integer NOT NULL,
	`document` text NOT NULL,
	`issuer_snapshot` text NOT NULL,
	`status` text NOT NULL,
	`revision` integer NOT NULL,
	`object_key` text NOT NULL,
	`sha256` text NOT NULL,
	`bytes` integer NOT NULL,
	`lease_token` text NOT NULL,
	`lease_until` integer NOT NULL,
	`error` text NOT NULL,
	`created_at` integer NOT NULL,
	`issued_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `financial_notes_number_unique` ON `financial_notes` (`number`);--> statement-breakpoint
CREATE UNIQUE INDEX `financial_notes_event_key_unique` ON `financial_notes` (`event_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `financial_note_sequence` ON `financial_notes` (`scope_kind`,`scope_id`,`sequence`);
--> statement-breakpoint
CREATE TRIGGER financial_note_base_change AFTER UPDATE OF status_version ON bookings WHEN NEW.status_version<>OLD.status_version AND ((CASE WHEN NEW.status='CONFIRMED' THEN NEW.total WHEN NEW.status='CANCELLED' THEN NEW.cancellation_fee ELSE 0 END)-(CASE WHEN OLD.status='CONFIRMED' THEN OLD.total WHEN OLD.status='CANCELLED' THEN OLD.cancellation_fee ELSE 0 END))<>0 AND NOT(OLD.status='REQUESTED' AND NEW.status='CONFIRMED') BEGIN
INSERT INTO financial_notes(id,scope_kind,scope_id,sequence,number,event_key,cause,signed_amount,document,issuer_snapshot,status,revision,object_key,sha256,bytes,lease_token,lease_until,error,created_at,issued_at)
SELECT lower(hex(randomblob(16))),'BOOKING',NEW.id,COALESCE(MAX(sequence),0)+1,NEW.reference||'-ADJ-'||printf('%04d',COALESCE(MAX(sequence),0)+1),'BASE:'||NEW.id||':'||NEW.status_version,CASE WHEN OLD.status='CONFIRMED' AND NEW.status='CONFIRMED' THEN 'AMENDMENT' WHEN OLD.status='REQUESTED' THEN 'FIRST_FEE' ELSE 'CANCELLATION' END,((CASE WHEN NEW.status='CONFIRMED' THEN NEW.total WHEN NEW.status='CANCELLED' THEN NEW.cancellation_fee ELSE 0 END)-(CASE WHEN OLD.status='CONFIRMED' THEN OLD.total WHEN OLD.status='CANCELLED' THEN OLD.cancellation_fee ELSE 0 END)),json_object('reference',NEW.reference,'cause',CASE WHEN OLD.status='CONFIRMED' AND NEW.status='CONFIRMED' THEN 'AMENDMENT' WHEN OLD.status='REQUESTED' THEN 'FIRST_FEE' ELSE 'CANCELLATION' END,'recordedAt',NEW.status_updated_at,'lines',json_array(json_object('bookingId',NEW.id,'reference',NEW.reference,'bookingVersion',NEW.status_version,'referenceVersion',OLD.status_version,'originalTotal',OLD.total,'status',OLD.status,'title',OLD.product_title,'serviceDate',OLD.service_date,'contactName',OLD.contact_name,'partnerReference',OLD.partner_reference,'entryId','','signedAmount',((CASE WHEN NEW.status='CONFIRMED' THEN NEW.total WHEN NEW.status='CANCELLED' THEN NEW.cancellation_fee ELSE 0 END)-(CASE WHEN OLD.status='CONFIRMED' THEN OLD.total WHEN OLD.status='CANCELLED' THEN OLD.cancellation_fee ELSE 0 END)),'publicReason',NEW.status_reason,'sourceCurrency','KRW','sourceMinor',abs(((CASE WHEN NEW.status='CONFIRMED' THEN NEW.total WHEN NEW.status='CANCELLED' THEN NEW.cancellation_fee ELSE 0 END)-(CASE WHEN OLD.status='CONFIRMED' THEN OLD.total WHEN OLD.status='CANCELLED' THEN OLD.cancellation_fee ELSE 0 END))),'fxMicros',1000000,'baseBefore',(CASE WHEN OLD.status='CONFIRMED' THEN OLD.total WHEN OLD.status='CANCELLED' THEN OLD.cancellation_fee ELSE 0 END),'baseAfter',(CASE WHEN NEW.status='CONFIRMED' THEN NEW.total WHEN NEW.status='CANCELLED' THEN NEW.cancellation_fee ELSE 0 END),'cause',CASE WHEN OLD.status='CONFIRMED' AND NEW.status='CONFIRMED' THEN 'AMENDMENT' WHEN OLD.status='REQUESTED' THEN 'FIRST_FEE' ELSE 'CANCELLATION' END))),COALESCE((SELECT document FROM document_settings WHERE id='issuer'),'{"name":"정호여행사","englishName":"JUNG HO TRAVEL SERVICE CO., LTD","address":"11F, INUI BUILDING, 112-7, CHANG GYEONG GUNG RO, JONGNO-GU, SEOUL, KOREA","phone":"+82 (2) 3676-5004","email":"ceo@junghotravel.com","businessNumber":"","paymentInstructions":""}'),'PENDING',1,'','',0,'',0,'',NEW.status_updated_at,0 FROM financial_notes WHERE scope_kind='BOOKING' AND scope_id=NEW.id;
INSERT INTO financial_note_items(note_id,booking_id,entry_id,origin_entry_key,signed_amount,booking_version) SELECT id,NEW.id,'',NULL,((CASE WHEN NEW.status='CONFIRMED' THEN NEW.total WHEN NEW.status='CANCELLED' THEN NEW.cancellation_fee ELSE 0 END)-(CASE WHEN OLD.status='CONFIRMED' THEN OLD.total WHEN OLD.status='CANCELLED' THEN OLD.cancellation_fee ELSE 0 END)),NEW.status_version FROM financial_notes WHERE event_key='BASE:'||NEW.id||':'||NEW.status_version;
END;
