import { createServerFn } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";

import { createAuth } from "#/packages/auth/auth";
import { db } from "#/packages/db";

export const listMemories = createServerFn({ method: "GET" }).handler(async () => {
    const session = await createAuth().api.getSession({ headers: getRequestHeaders() });
    if (!session) throw new Error("Unauthorized");

    return db.query.memory.findMany({
        columns: { path: true, sizeBytes: true, updatedAt: true },
        where: { userId: session.user.id, deletedAt: { isNull: true } },
        orderBy: { path: "asc" },
    });
});
