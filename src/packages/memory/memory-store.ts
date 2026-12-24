import { and, eq, isNotNull, isNull, sql } from "drizzle-orm";

import { db } from "#/packages/db";
import { memory } from "#/packages/db/schema";

import { EMBEDDING_MODEL, queryVectors, upsertVector } from "./embeddings";
import type { MemoryPath } from "./virtual-path";

// Keeps a memory small enough to embed as one vector.
export const MAX_MEMORY_BYTES = 16_000;

export function readMemory(userId: string, path: MemoryPath) {
    return db.query.memory.findFirst({
        columns: { path: true, version: true, content: true, updatedAt: true },
        where: { userId, path, deletedAt: { isNull: true } },
    });
}

type MemoryWrite = { path: MemoryPath; content: string; ifVersion: "new" | number };

export async function writeMemory(userId: string, { path, content, ifVersion }: MemoryWrite) {
    const sizeBytes = new TextEncoder().encode(content).length;
    if (sizeBytes > MAX_MEMORY_BYTES) {
        throw new Error(`Content is ${sizeBytes} bytes; the limit is ${MAX_MEMORY_BYTES}. Split it into more files.`);
    }

    const changes = { content, sizeBytes, embeddingModel: null, version: sql`${memory.version} + 1` };
    const saved = { id: memory.id, version: memory.version };

    const [row] =
        ifVersion === "new"
            ? await db
                  .insert(memory)
                  .values({ userId, path, content, sizeBytes })
                  // A deleted memory still holds its path, so creating it again revives the row.
                  .onConflictDoUpdate({
                      target: [memory.userId, memory.path],
                      set: { ...changes, deletedAt: null },
                      setWhere: isNotNull(memory.deletedAt),
                  })
                  .returning(saved)
            : await db
                  .update(memory)
                  .set(changes)
                  .where(
                      and(
                          eq(memory.userId, userId),
                          eq(memory.path, path),
                          eq(memory.version, ifVersion),
                          isNull(memory.deletedAt),
                      ),
                  )
                  .returning(saved);

    if (!row) {
        throw new Error(
            ifVersion === "new"
                ? `${path} already exists. Read it, then write with its version.`
                : `${path} is not at version ${ifVersion}. Read it again before writing.`,
        );
    }

    // The content is already saved, so an embedding failure must not fail the write.
    try {
        await upsertVector({ id: row.id, userId, text: `${path}\n\n${content}` });
        await db
            .update(memory)
            .set({ embeddingModel: EMBEDDING_MODEL })
            .where(and(eq(memory.id, row.id), eq(memory.version, row.version)));
        return { version: row.version, isIndexed: true };
    } catch (error) {
        console.error(`[memory] could not embed ${row.id}:`, error);
        return { version: row.version, isIndexed: false };
    }
}

export async function searchMemories(userId: string, query: string, limit: number) {
    const matches = await queryVectors(userId, query, limit);
    if (matches.length === 0) return [];

    // D1 is the source of truth: a vector whose row is gone or deleted is skipped.
    const rows = await db.query.memory.findMany({
        columns: { id: true, path: true, version: true, content: true },
        where: { userId, id: { in: matches.map(({ id }) => id) }, deletedAt: { isNull: true } },
    });

    return matches.flatMap(({ id, score }) => {
        const row = rows.find((candidate) => candidate.id === id);
        return row ? [{ path: row.path, version: row.version, score, preview: row.content.slice(0, 300) }] : [];
    });
}
