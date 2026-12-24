import { sql } from "drizzle-orm";
import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import type { MemoryPath } from "../../memory/virtual-path";
import { user } from "./auth.schema";
import { now } from "./columns";

export const memory = sqliteTable(
    "memory",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        userId: text("user_id")
            .notNull()
            .references(() => user.id, { onDelete: "cascade" }),
        // Writes compare this with `if_version`, then increment it.
        version: integer("version").notNull().default(1),
        createdAt: integer("created_at", { mode: "timestamp_ms" }).default(now).notNull(),
        updatedAt: integer("updated_at", { mode: "timestamp_ms" })
            .default(now)
            .$onUpdate(() => /* @__PURE__ */ new Date())
            .notNull(),
        deletedAt: integer("deleted_at", { mode: "timestamp_ms" }),

        // Virtual path: the first segment is the memory type, followed by its category.
        // Allowed folders are defined in packages/memory/virtual-path.ts.
        path: text("path").$type<MemoryPath>().notNull(),
        sizeBytes: integer("size_bytes").notNull(),

        content: text("content").notNull().default(""), // complete markdown including frontmatter

        // The vector itself lives in the Vectorize index under this row's id. null = not embedded yet.
        embeddingModel: text("embedding_model"),
    },
    (table) => [
        // Only live rows claim a path, so a new memory never overwrites one in the recycle bin.
        uniqueIndex("memory_userId_path_uidx")
            .on(table.userId, table.path)
            .where(sql`deleted_at IS NULL`),
    ],
);
