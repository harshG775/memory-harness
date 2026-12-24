DROP INDEX `memory_userId_path_uidx`;--> statement-breakpoint
CREATE UNIQUE INDEX `memory_userId_path_uidx` ON `memory` (`user_id`,`path`) WHERE deleted_at IS NULL;