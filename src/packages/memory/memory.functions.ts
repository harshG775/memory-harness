import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireUserId } from "#/packages/auth/require-user-id";
import { db } from "#/packages/db";

import { deleteMemory, purgeMemory, readMemory, restoreMemory, searchMemories, writeMemory } from "./memory-store";
import { memoryPathSchema } from "./virtual-path";

// Includes the recycle bin: rows with `deletedAt` set.
export const listMemories = createServerFn({ method: "GET" }).handler(async () => {
    return db.query.memory.findMany({
        columns: { id: true, path: true, version: true, sizeBytes: true, updatedAt: true, deletedAt: true },
        where: { userId: await requireUserId() },
        orderBy: { path: "asc" },
    });
});

// The memories closest in meaning, for the search page. The recycle bin is left out.
export const findMemories = createServerFn({ method: "GET" })
    .validator(z.object({ query: z.string().min(1).max(500) }))
    .handler(async ({ data: { query } }) => {
        const found = await searchMemories(await requireUserId(), query, 10);
        return found.flatMap((result) => ("deletedAt" in result ? [] : [result]));
    });

export const openMemory = createServerFn({ method: "GET" })
    .validator(z.object({ path: memoryPathSchema }))
    .handler(async ({ data }) => (await readMemory(await requireUserId(), data.path)) ?? null);

export const createMemory = createServerFn({ method: "POST" })
    .validator(z.object({ path: memoryPathSchema, content: z.string().min(1) }))
    .handler(async ({ data: { path, content } }) => {
        const userId = await requireUserId();
        // Said plainly, because the store's own message is written for AI clients.
        if (await readMemory(userId, path)) return { isTaken: true as const };
        await writeMemory(userId, { path, content, ifVersion: "new" });
        return { isTaken: false as const };
    });

// Changes a memory that exists.
export const saveMemory = createServerFn({ method: "POST" })
    .validator(z.object({ path: memoryPathSchema, content: z.string().min(1), version: z.number().int().positive() }))
    .handler(async ({ data: { path, content, version } }) => {
        const userId = await requireUserId();
        // Said plainly, because the store's own message is written for AI clients.
        if ((await readMemory(userId, path))?.version !== version) return { isStale: true as const };
        const saved = await writeMemory(userId, { path, content, ifVersion: version });
        return { isStale: false as const, isIndexed: saved.isIndexed };
    });

export const trashMemory = createServerFn({ method: "POST" })
    .validator(z.object({ path: memoryPathSchema, version: z.number() }))
    .handler(async ({ data }) => {
        await deleteMemory(await requireUserId(), { path: data.path, ifVersion: data.version });
    });

export const restoreFromBin = createServerFn({ method: "POST" })
    .validator(z.object({ id: z.string() }))
    .handler(async ({ data }) => {
        await restoreMemory(await requireUserId(), data.id);
    });

export const deleteFromBin = createServerFn({ method: "POST" })
    .validator(z.object({ id: z.string() }))
    .handler(async ({ data }) => {
        await purgeMemory(await requireUserId(), data.id);
    });
