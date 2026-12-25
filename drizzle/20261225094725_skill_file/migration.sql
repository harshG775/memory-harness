CREATE TABLE `skill_file` (
	`id` text PRIMARY KEY,
	`user_id` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`path` text NOT NULL,
	`size_bytes` integer NOT NULL,
	`digest` text NOT NULL,
	`content` blob NOT NULL,
	CONSTRAINT `fk_skill_file_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE UNIQUE INDEX `skill_file_userId_path_uidx` ON `skill_file` (`user_id`,`path`);