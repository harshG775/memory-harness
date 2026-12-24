CREATE TABLE `activity` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`user_id` text NOT NULL,
	`client_id` text NOT NULL,
	`tool` text NOT NULL,
	`target` text,
	`is_error` integer NOT NULL,
	`duration_ms` integer NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	CONSTRAINT `fk_activity_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX `activity_userId_idx` ON `activity` (`user_id`);--> statement-breakpoint
CREATE INDEX `activity_createdAt_idx` ON `activity` (`created_at`);