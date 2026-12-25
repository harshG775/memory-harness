import { sql } from "drizzle-orm";
import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import type { ArtifactMimeType, ArtifactPath } from "../../artifact/artifact-path";
import { user } from "./auth.schema";
import { now } from "./columns";

/**
 * Text files an AI client made for the user (pages, documents, diagrams, code), stored in D1.
 * Kept apart from `memory` so they are not embedded in Vectorize and do not show up in memory search.
 * Reads and writes are in packages/artifact/artifact-store.ts, the MCP tools in packages/mcp/artifact-tools.ts.
 *
 * - Never run HTML or SVG as the app's own origin (scripts would run as the logged-in user).
 *   components/canvas/artifact-preview.tsx shows them in a sandboxed frame or as an image, and no
 *   route serves the raw content.
 * - For now everything is saved in D1 only, so binary files and anything over 1 MB are refused.
 *
 * Later, if needed, use both: keep text up to 1 MB in `content`, and put binary or larger files in
 * R2 with their details and an `r2Key` in D1. Deleting a user would not delete their R2 files, so
 * the code would have to.
 */
export const artifact = sqliteTable(
    "artifact",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        userId: text("user_id")
            .notNull()
            .references(() => user.id, { onDelete: "cascade" }),
        createdAt: integer("created_at", { mode: "timestamp_ms" }).default(now).notNull(),
        updatedAt: integer("updated_at", { mode: "timestamp_ms" })
            .default(now)
            .$onUpdate(() => /* @__PURE__ */ new Date())
            .notNull(),
        deletedAt: integer("deleted_at", { mode: "timestamp_ms" }),
        // Writes compare this with `if_version`, then increment it.
        version: integer("version").notNull().default(1),

        // Virtual path: artifacts/<project>/<name>.<ext>
        path: text("path").$type<ArtifactPath>().notNull(),
        mimeType: text("mime_type").$type<ArtifactMimeType>().notNull(),
        sizeBytes: integer("size_bytes").notNull(),
        // Keep last: SQLite has to read through a large value to reach any column after it.
        content: text("content").notNull(),
    },
    (table) => [
        // Only live rows claim a path, same as memory.
        uniqueIndex("artifact_userId_path_uidx")
            .on(table.userId, table.path)
            .where(sql`deleted_at IS NULL`),
    ],
);
