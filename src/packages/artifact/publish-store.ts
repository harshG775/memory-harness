import { and, eq, isNull } from "drizzle-orm";

import { db } from "#/packages/db";
import { artifact, publishedArtifact } from "#/packages/db/schema";

import type { ArtifactPath } from "./artifact-path";

const liveArtifact = (userId: string, path: ArtifactPath) =>
    db.query.artifact.findFirst({
        columns: { id: true, mimeType: true, version: true, content: true },
        where: { userId, path, deletedAt: { isNull: true } },
    });

const newId = () =>
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");

export async function readPublication(userId: string, path: ArtifactPath) {
    const found = await liveArtifact(userId, path);
    if (!found) return undefined;
    return db.query.publishedArtifact.findFirst({
        columns: { id: true, publishedVersion: true, embedDomains: true },
        where: { artifactId: found.id, userId },
    });
}

// Copies the artifact as it is now. Publishing again keeps the link and the embed domains, and replaces
// what it shows.
// Returns false when the file is no longer at `version`.
export async function publish(userId: string, path: ArtifactPath, version: number) {
    const found = await liveArtifact(userId, path);
    if (!found || found.version !== version) return false;

    const copy = {
        publishedVersion: version,
        title: path.slice(path.lastIndexOf("/") + 1),
        mimeType: found.mimeType,
        content: found.content,
    };
    await db
        .insert(publishedArtifact)
        .values({ id: newId(), userId, artifactId: found.id, ...copy })
        .onConflictDoUpdate({ target: publishedArtifact.artifactId, set: copy });
    return true;
}

export async function saveEmbedDomains(userId: string, path: ArtifactPath, embedDomains: string[]) {
    const found = await liveArtifact(userId, path);
    if (!found) return;
    await db
        .update(publishedArtifact)
        .set({ embedDomains })
        .where(and(eq(publishedArtifact.artifactId, found.id), eq(publishedArtifact.userId, userId)));
}

export async function unpublish(userId: string, path: ArtifactPath) {
    const found = await liveArtifact(userId, path);
    if (!found) return;
    await db
        .delete(publishedArtifact)
        .where(and(eq(publishedArtifact.artifactId, found.id), eq(publishedArtifact.userId, userId)));
}

// For the public page: by id only, with no user. A file in the recycle bin is never shown.
export async function readPublished(id: string) {
    const [row] = await db
        .select({
            title: publishedArtifact.title,
            mimeType: publishedArtifact.mimeType,
            content: publishedArtifact.content,
            embedDomains: publishedArtifact.embedDomains,
        })
        .from(publishedArtifact)
        .innerJoin(artifact, eq(publishedArtifact.artifactId, artifact.id))
        .where(and(eq(publishedArtifact.id, id), isNull(artifact.deletedAt)));
    return row;
}
