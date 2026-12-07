CREATE INDEX `settlement_cash_actual` ON `settlement_entries` (`occurred_at`,`id`);
--> statement-breakpoint
CREATE INDEX `settlement_cash_recorded` ON `settlement_entries` (`created_at`,`id`);
--> statement-breakpoint
CREATE INDEX `supplier_cash_actual` ON `supplier_payments` (`occurred_at`,`id`);
--> statement-breakpoint
CREATE INDEX `supplier_cash_recorded` ON `supplier_payments` (`created_at`,`id`);
--> statement-breakpoint
CREATE INDEX `agent_cash_actual` ON `agent_financial_entries` (`occurred_at`,`id`);
--> statement-breakpoint
CREATE INDEX `agent_cash_recorded` ON `agent_financial_entries` (`created_at`,`id`);
