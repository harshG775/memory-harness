-- Edited by hand: rebuilt so that `content` is the last column, which ADD COLUMN can't do.
-- The copy fails if `artifact` has any rows, because they have no `user_id`. Nothing is dropped in that case.
CREATE TABLE `__new_artifact` (
	`id` text PRIMARY KEY,
	`user_id` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`deleted_at` integer,
	`version` integer DEFAULT 1 NOT NULL,
	`path` text NOT NULL,
	`mime_type` text NOT NULL,
	`size_bytes` integer NOT NULL,
	`content` text NOT NULL,
	CONSTRAINT `fk_artifact_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
INSERT INTO `__new_artifact` (`id`, `created_at`, `updated_at`, `deleted_at`, `version`, `path`, `mime_type`, `size_bytes`, `content`) SELECT `id`, `created_at`, `updated_at`, `deleted_at`, `version`, `path`, `mime_type`, `size_bytes`, `content` FROM `artifact`;--> statement-breakpoint
DROP TABLE `artifact`;--> statement-breakpoint
ALTER TABLE `__new_artifact` RENAME TO `artifact`;--> statement-breakpoint
CREATE UNIQUE INDEX `artifact_userId_path_uidx` ON `artifact` (`user_id`,`path`) WHERE deleted_at IS NULL;
