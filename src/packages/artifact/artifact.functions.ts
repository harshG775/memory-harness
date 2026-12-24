import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireUserId } from "#/packages/auth/require-user-id";

import { artifactPathSchema } from "./artifact-path";
import { deleteArtifact, listArtifacts, purgeArtifact, restoreArtifact } from "./artifact-store";

// Includes the recycle bin: rows with `deletedAt` set.
export const listSavedArtifacts = createServerFn({ method: "GET" }).handler(async () =>
    listArtifacts(await requireUserId()),
);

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
