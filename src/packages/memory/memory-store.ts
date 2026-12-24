import { and, eq, isNotNull, isNull, sql } from "drizzle-orm";

import { db } from "#/packages/db";
import { memory } from "#/packages/db/schema";

import { deleteVector, EMBEDDING_MODEL, queryVectors, upsertVector } from "./embeddings";
import type { MemoryPath } from "./virtual-path";

// Keeps a memory small enough to embed as one vector.
export const MAX_MEMORY_BYTES = 16_000;

const isLive = (userId: string, path: MemoryPath) =>
    and(eq(memory.userId, userId), eq(memory.path, path), isNull(memory.deletedAt));

const isDeleted = (userId: string, id: string) =>
    and(eq(memory.userId, userId), eq(memory.id, id), isNotNull(memory.deletedAt));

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

    const saved = { id: memory.id, version: memory.version };

    const [row] =
        ifVersion === "new"
            ? await db
                  .insert(memory)
                  .values({ userId, path, content, sizeBytes })
                  .onConflictDoNothing()
                  .returning(saved)
            : await db
                  .update(memory)
                  .set({ content, sizeBytes, embeddingModel: null, version: sql`${memory.version} + 1` })
                  .where(and(isLive(userId, path), eq(memory.version, ifVersion)))
                  .returning(saved);

    if (!row) {
        throw new Error(
            ifVersion === "new"
                ? `${path} already exists. Read it, then write with its version.`
                : `${path} is not at version ${ifVersion}. Read it again before writing.`,
        );
    }

    return { version: row.version, isIndexed: await indexMemory(userId, { ...row, path, content }) };
}

// The row is already saved, so an embedding failure must not fail the request.
async function indexMemory(userId: string, row: { id: string; version: number; path: string; content: string }) {
    try {
        await upsertVector({ id: row.id, userId, text: `${row.path}\n\n${row.content}` });
        await db
            .update(memory)
            .set({ embeddingModel: EMBEDDING_MODEL })
            .where(and(eq(memory.id, row.id), eq(memory.version, row.version)));
        return true;
    } catch (error) {
        console.error(`[memory] could not embed ${row.id}:`, error);
        return false;
    }
}

// Search skips deleted rows anyway, so a vector left behind is harmless.
async function removeVector(id: string) {
    try {
        await deleteVector(id);
    } catch (error) {
        console.error(`[memory] could not delete the vector of ${id}:`, error);
    }
}

export async function deleteMemory(userId: string, { path, ifVersion }: { path: MemoryPath; ifVersion: number }) {
    const [row] = await db
        .update(memory)
        .set({ deletedAt: new Date(), embeddingModel: null, version: sql`${memory.version} + 1` })
        .where(and(isLive(userId, path), eq(memory.version, ifVersion)))
        .returning({ id: memory.id });
    if (!row) throw new Error(`${path} is not at version ${ifVersion}. Read it again before deleting.`);

    await removeVector(row.id);
}

export async function restoreMemory(userId: string, id: string) {
    const deleted = await db.query.memory.findFirst({
        columns: { path: true },
        where: { id, userId, deletedAt: { isNotNull: true } },
    });
    if (!deleted) throw new Error("This memory is no longer in the recycle bin.");
    if (await readMemory(userId, deleted.path)) {
        throw new Error(`A newer memory is at ${deleted.path}. Move it to the bin first.`);
    }

    const [row] = await db
        .update(memory)
        .set({ deletedAt: null, version: sql`${memory.version} + 1` })
        .where(isDeleted(userId, id))
        .returning({ id: memory.id, version: memory.version, content: memory.content });
    if (row) await indexMemory(userId, { ...row, path: deleted.path });
}

export async function purgeMemory(userId: string, id: string) {
    const [row] = await db.delete(memory).where(isDeleted(userId, id)).returning({ id: memory.id });
    if (row) await removeVector(row.id);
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
