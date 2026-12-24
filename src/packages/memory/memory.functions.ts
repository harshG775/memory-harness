import { createServerFn } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";
import { z } from "zod";

import { createAuth } from "#/packages/auth/auth";
import { db } from "#/packages/db";

import { deleteMemory, purgeMemory, restoreMemory } from "./memory-store";
import { memoryPathSchema } from "./virtual-path";

async function requireUserId() {
    const session = await createAuth().api.getSession({ headers: getRequestHeaders() });
    if (!session) throw new Error("Unauthorized");
    return session.user.id;
}

// Includes the recycle bin: rows with `deletedAt` set.
export const listMemories = createServerFn({ method: "GET" }).handler(async () => {
    return db.query.memory.findMany({
        columns: { id: true, path: true, version: true, sizeBytes: true, updatedAt: true, deletedAt: true },
        where: { userId: await requireUserId() },
        orderBy: { path: "asc" },
    });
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
