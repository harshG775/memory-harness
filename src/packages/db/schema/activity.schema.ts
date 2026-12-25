import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { user } from "./auth.schema";
import { now } from "./columns";

/**
 * One tool call a connected app made, for the live Activity page. Kept for 7 days.
 * Rows come from the MCP SDK's OpenTelemetry spans (packages/mcp/telemetry.ts).
 */
export const activity = sqliteTable(
    "activity",
    {
        // Counts up and is never reused, so the page can ask for everything after the last one it saw.
        id: integer("id").primaryKey({ autoIncrement: true }),
        userId: text("user_id")
            .notNull()
            .references(() => user.id, { onDelete: "cascade" }),
        // The OAuth client that made the call.
        clientId: text("client_id").notNull(),
        tool: text("tool").notNull(),
        // The path or search words the call was about. Never file contents.
        target: text("target"),
        // What it did: sizes, versions, the paths a search or list returned. Never file contents either.
        detail: text("detail"),
        // What the app was told when the call failed.
        error: text("error"),
        isError: integer("is_error", { mode: "boolean" }).notNull(),
        durationMs: integer("duration_ms").notNull(),
        createdAt: integer("created_at", { mode: "timestamp_ms" }).default(now).notNull(),
    },
    (table) => [index("activity_userId_idx").on(table.userId), index("activity_createdAt_idx").on(table.createdAt)],
);
