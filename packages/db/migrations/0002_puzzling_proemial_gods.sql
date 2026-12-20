CREATE TABLE `books` (
	`id` integer PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`authors` text NOT NULL,
	`description` text,
	`language` text,
	`storage_key` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `books_storage_key_unique` ON `books` (`storage_key`);