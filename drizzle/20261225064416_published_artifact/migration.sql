CREATE TABLE `published_artifact` (
	`id` text PRIMARY KEY,
	`user_id` text NOT NULL,
	`artifact_id` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`published_version` integer NOT NULL,
	`title` text NOT NULL,
	`mime_type` text NOT NULL,
	`content` text NOT NULL,
	CONSTRAINT `fk_published_artifact_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE,
	CONSTRAINT `fk_published_artifact_artifact_id_artifact_id_fk` FOREIGN KEY (`artifact_id`) REFERENCES `artifact`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE UNIQUE INDEX `published_artifact_artifactId_uidx` ON `published_artifact` (`artifact_id`);