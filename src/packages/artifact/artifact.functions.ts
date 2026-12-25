import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireUserId } from "#/packages/auth/require-user-id";

import { isDomain, MAX_DOMAINS } from "#/packages/canvas/embed";

import { artifactPathSchema } from "./artifact-path";
import {
    deleteArtifact,
    listArtifacts,
    purgeArtifact,
    readArtifact,
    restoreArtifact,
    writeArtifact,
} from "./artifact-store";
import { publish, readPublication, readPublished, saveEmbedDomains, unpublish } from "./publish-store";

// Includes the recycle bin: rows with `deletedAt` set.
export const listSavedArtifacts = createServerFn({ method: "GET" }).handler(async () =>
    listArtifacts(await requireUserId()),
);

export const openArtifact = createServerFn({ method: "GET" })
    .validator(z.object({ path: artifactPathSchema }))
    .handler(async ({ data }) => (await readArtifact(await requireUserId(), data.path)) ?? null);

// Changes a file that exists. The dashboard doesn't create them.
export const saveArtifact = createServerFn({ method: "POST" })
    .validator(z.object({ path: artifactPathSchema, content: z.string().min(1), version: z.number().int().positive() }))
    .handler(async ({ data: { path, content, version } }) => {
        const userId = await requireUserId();
        if ((await readArtifact(userId, path))?.version !== version) return { isStale: true as const };
        await writeArtifact(userId, { path, content, ifVersion: version });
        return { isStale: false as const };
    });

export const getPublication = createServerFn({ method: "GET" })
    .validator(z.object({ path: artifactPathSchema }))
    .handler(async ({ data }) => (await readPublication(await requireUserId(), data.path)) ?? null);

export const publishArtifact = createServerFn({ method: "POST" })
    .validator(z.object({ path: artifactPathSchema, version: z.number().int().positive() }))
    .handler(async ({ data }) => ({ isStale: !(await publish(await requireUserId(), data.path, data.version)) }));

export const unpublishArtifact = createServerFn({ method: "POST" })
    .validator(z.object({ path: artifactPathSchema }))
    .handler(async ({ data }) => {
        await unpublish(await requireUserId(), data.path);
    });

export const setEmbedDomains = createServerFn({ method: "POST" })
    .validator(z.object({ path: artifactPathSchema, domains: z.array(z.string().refine(isDomain)).max(MAX_DOMAINS) }))
    .handler(async ({ data }) => {
        await saveEmbedDomains(await requireUserId(), data.path, data.domains);
    });

// Public: no sign-in. The long random id is what grants access.
export const openPublished = createServerFn({ method: "GET" })
    .validator(z.object({ id: z.string().max(64) }))
    .handler(async ({ data }) => (await readPublished(data.id)) ?? null);

export const trashArtifact = createServerFn({ method: "POST" })
    .validator(z.object({ path: artifactPathSchema, version: z.number() }))
    .handler(async ({ data }) => {
        await deleteArtifact(await requireUserId(), { path: data.path, ifVersion: data.version });
    });

export const restoreArtifactFromBin = createServerFn({ method: "POST" })
    .validator(z.object({ id: z.string() }))
    .handler(async ({ data }) => {
        await restoreArtifact(await requireUserId(), data.id);
    });

export const deleteArtifactFromBin = createServerFn({ method: "POST" })
    .validator(z.object({ id: z.string() }))
    .handler(async ({ data }) => {
        await purgeArtifact(await requireUserId(), data.id);
    });
