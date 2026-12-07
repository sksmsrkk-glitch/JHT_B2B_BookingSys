CREATE INDEX `products_card_status_cursor_idx` ON `products` (`id`,json_extract(`document`,'$.status'));
