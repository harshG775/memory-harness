import { and, eq, isNotNull, isNull, sql } from "drizzle-orm";

import { db } from "#/packages/db";
import { artifact, publishedArtifact } from "#/packages/db/schema";

import { mimeTypeOf, type ArtifactPath } from "./artifact-path";

// 1 MB. A D1 row maxes out at 2 MB.
export const MAX_ARTIFACT_BYTES = 1_000_000;

const isLive = (userId: string, path: ArtifactPath) =>
    and(eq(artifact.userId, userId), eq(artifact.path, path), isNull(artifact.deletedAt));

const isDeleted = (userId: string, id: string) =>
    and(eq(artifact.userId, userId), eq(artifact.id, id), isNotNull(artifact.deletedAt));

export function readArtifact(userId: string, path: ArtifactPath) {
    return db.query.artifact.findFirst({
        columns: { path: true, mimeType: true, version: true, content: true, updatedAt: true },
        where: { userId, path, deletedAt: { isNull: true } },
    });
}

// Leaves out `content`, which can be large. Deleted ones are included so they can be restored.
export function listArtifacts(userId: string, project?: string) {
    return db.query.artifact.findMany({
        columns: {
            id: true,
            path: true,
            mimeType: true,
            sizeBytes: true,
            version: true,
            updatedAt: true,
            deletedAt: true,
        },
        where: { userId, ...(project && { path: { like: `artifacts/${project}/%` } }) },
        orderBy: { path: "asc" },
    });
}

type ArtifactWrite = { path: ArtifactPath; content: string; ifVersion: "new" | number };

export async function writeArtifact(userId: string, { path, content, ifVersion }: ArtifactWrite) {
    const sizeBytes = new TextEncoder().encode(content).length;
    if (sizeBytes > MAX_ARTIFACT_BYTES) {
        throw new Error(`Content is ${sizeBytes} bytes; the limit is ${MAX_ARTIFACT_BYTES}.`);
    }

    const saved = {
        path: artifact.path,
        mimeType: artifact.mimeType,
        sizeBytes: artifact.sizeBytes,
        version: artifact.version,
    };

    const [row] =
        ifVersion === "new"
            ? await db
                  .insert(artifact)
                  .values({ userId, path, mimeType: mimeTypeOf(path), sizeBytes, content })
                  .onConflictDoNothing()
                  .returning(saved)
            : await db
                  .update(artifact)
                  .set({ content, sizeBytes, version: sql`${artifact.version} + 1` })
                  .where(and(isLive(userId, path), eq(artifact.version, ifVersion)))
                  .returning(saved);

    if (!row) {
        throw new Error(
            ifVersion === "new"
                ? `${path} already exists. Read it, then write with its version.`
                : `${path} is not at version ${ifVersion}. Read it again before writing.`,
        );
    }
    return row;
}

export async function deleteArtifact(userId: string, { path, ifVersion }: { path: ArtifactPath; ifVersion: number }) {
    const [row] = await db
        .update(artifact)
        .set({ deletedAt: new Date(), version: sql`${artifact.version} + 1` })
        .where(and(isLive(userId, path), eq(artifact.version, ifVersion)))
        .returning({ id: artifact.id });
    if (!row) throw new Error(`${path} is not at version ${ifVersion}. Read it again before deleting.`);
    // Deleting a file also takes its public link down. Restoring it doesn't bring the link back.
    await db.delete(publishedArtifact).where(eq(publishedArtifact.artifactId, row.id));
}

// The recycle bin can hold several copies of one path, so they are told apart by id.
export async function restoreArtifact(userId: string, id: string) {
    const gone = "This artifact is not in the recycle bin.";

    const deleted = await db.query.artifact.findFirst({
        columns: { path: true },
        where: { id, userId, deletedAt: { isNotNull: true } },
    });
    if (!deleted) throw new Error(gone);

    if (await readArtifact(userId, deleted.path)) {
        throw new Error(`${deleted.path} has a newer artifact. Delete that one first.`);
    }

    const [row] = await db
        .update(artifact)
        .set({ deletedAt: null, version: sql`${artifact.version} + 1` })
        .where(isDeleted(userId, id))
        .returning({ path: artifact.path, version: artifact.version });
    if (!row) throw new Error(gone);
    return row;
}

// Delete forever. Only the dashboard can do this, never an MCP client.
export async function purgeArtifact(userId: string, id: string) {
    await db.delete(artifact).where(isDeleted(userId, id));
}
