import { lt } from "drizzle-orm";

import { db } from "#/packages/db";
import { activity } from "#/packages/db/schema";

const KEEP_MS = 7 * 24 * 60 * 60 * 1000;
const PAGE_SIZE = 500;

const oldest = () => new Date(Date.now() - KEEP_MS);

export async function recordActivity(row: typeof activity.$inferInsert) {
    await db.batch([db.insert(activity).values(row), db.delete(activity).where(lt(activity.createdAt, oldest()))]);
}

// The latest calls, newest first. With `afterId`, the calls made since that one, oldest first.
export async function listActivity(userId: string, afterId?: number) {
    const rows = await db.query.activity.findMany({
        columns: { userId: false, clientId: false },
        with: { client: { columns: { name: true } } },
        where: { userId, createdAt: { gte: oldest() }, ...(afterId !== undefined && { id: { gt: afterId } }) },
        orderBy: afterId === undefined ? { id: "desc" } : { id: "asc" },
        limit: PAGE_SIZE,
    });
    return rows.map(({ client, ...row }) => ({ ...row, app: client?.name ?? "Unknown app" }));
}

export type Activity = Awaited<ReturnType<typeof listActivity>>[number];
