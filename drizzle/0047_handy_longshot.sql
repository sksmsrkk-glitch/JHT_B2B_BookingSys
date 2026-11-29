-- Drizzle 0.31.10 splits commas inside this JSON expression when emitting DDL.
-- Keep the generated schema/snapshot but use the actual SQLite expression here.
CREATE UNIQUE INDEX physical_vehicle_plate ON physical_resources (json_extract(document,'$.plate')) WHERE json_extract(document,'$.kind')='VEHICLE';
