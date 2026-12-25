import { customType, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { user } from "./auth.schema";
import { now } from "./columns";

// D1 hands a blob back as an array of numbers, so it is turned into bytes here.
const bytes = customType<{ data: Uint8Array<ArrayBuffer>; driverData: ArrayBuffer | number[] | Uint8Array }>({
    dataType: () => "blob",
    fromDriver: (value) => new Uint8Array(value),
});

/**
 * The files of the skills the user uploaded. A skill is a folder with a `SKILL.md`, served to AI
 * clients over MCP. Clients can't write here, because a skill is a set of instructions they follow.
 * Kept apart from `memory` and `artifact`: not embedded, not searched, no versions or recycle bin.
 * Uploading again replaces a skill. Reads and writes are in packages/skill/skill-store.ts.
 */
export const skillFile = sqliteTable(
    "skill_file",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        userId: text("user_id")
            .notNull()
            .references(() => user.id, { onDelete: "cascade" }),
        createdAt: integer("created_at", { mode: "timestamp_ms" }).default(now).notNull(),

        // Virtual path: skills/<name>/<file>
        path: text("path").notNull(),
        sizeBytes: integer("size_bytes").notNull(),
        // "sha256:<hex>", so listing skills doesn't have to read every file.
        digest: text("digest").notNull(),
        // Keep last: SQLite has to read through a large value to reach any column after it.
        content: bytes("content").notNull(),
    },
    (table) => [uniqueIndex("skill_file_userId_path_uidx").on(table.userId, table.path)],
);
