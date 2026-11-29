CREATE INDEX `booking_service_status` ON `bookings` (`service_date`,`status`);--> statement-breakpoint
CREATE INDEX `booking_created_status` ON `bookings` (`created_at`,`status`);