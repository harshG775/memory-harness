import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { now } from "./columns";

/**
 * NOTE FOR AI AGENTS: table only, not implemented yet. Don't build on it unless asked.
 *
 * Purpose: text artifacts (HTML, markdown, code, SVG) stored in D1. Kept apart from `memory`
 * so they are not embedded in Vectorize and do not show up in memory search.
 *
 * When implementing:
 * - Add `userId` (references the user table, once auth exists), a unique index on
 *   (userId, path), and scope every query by `userId`.
 * - Reject content over 1 MB (UTF-8 bytes) with a clear error. A D1 row maxes out at 2 MB.
 * - Writes take `if_version`: update only where `version` matches, then increment it.
 * - Deletes are soft (`deletedAt`), so reads and lists must skip deleted rows.
 * - Never render HTML or SVG on the app's own origin (scripts would run as the logged-in user).
 *   Serve it as a download or from a separate domain.
 * - Binary files and anything over the limit are out of scope. They would go in R2,
 *   with only their details in D1.
 */
export const artifact = sqliteTable("artifact", {
    id: text("id")
        .primaryKey()
        .$defaultFn(() => crypto.randomUUID()),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).default(now).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
        .default(now)
        .$onUpdate(() => /* @__PURE__ */ new Date())
        .notNull(),
    deletedAt: integer("deleted_at", { mode: "timestamp_ms" }),
    version: integer("version").notNull().default(1),

    // Virtual path, e.g. artifacts/<project>/<name>.<ext>
    path: text("path").notNull(),
    mimeType: text("mime_type").notNull(),
    content: text("content").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
});
