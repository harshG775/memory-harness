import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import type { ArtifactMimeType } from "../../artifact/artifact-path";
import { artifact } from "./artifact.schema";
import { user } from "./auth.schema";
import { now } from "./columns";

/**
 * A copy of an artifact that anyone with its link can view, at /public/artifacts/<id>. Later edits to the artifact
 * don't change it until it is published again. Moving the artifact to the recycle bin removes the row.
 * Reads and writes are in packages/artifact/publish-store.ts.
 */
export const publishedArtifact = sqliteTable(
    "published_artifact",
    {
        // Random and long: knowing it is what gives access.
        id: text("id").primaryKey(),
        userId: text("user_id")
            .notNull()
            .references(() => user.id, { onDelete: "cascade" }),
        artifactId: text("artifact_id")
            .notNull()
            .references(() => artifact.id, { onDelete: "cascade" }),
        createdAt: integer("created_at", { mode: "timestamp_ms" }).default(now).notNull(),
        updatedAt: integer("updated_at", { mode: "timestamp_ms" })
            .default(now)
            .$onUpdate(() => /* @__PURE__ */ new Date())
            .notNull(),
        // The artifact's version when it was copied.
        publishedVersion: integer("published_version").notNull(),
        title: text("title").notNull(),
        mimeType: text("mime_type").$type<ArtifactMimeType>().notNull(),
        // The sites that may show it in a frame. Empty means none.
        embedDomains: text("embed_domains", { mode: "json" }).$type<string[]>().default([]).notNull(),
        content: text("content").notNull(),
    },
    (table) => [uniqueIndex("published_artifact_artifactId_uidx").on(table.artifactId)],
);
