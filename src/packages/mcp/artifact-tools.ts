import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

import { artifactPathSchema, projectSchema } from "#/packages/artifact/artifact-path";
import {
    deleteArtifact,
    listArtifacts,
    readArtifact,
    restoreArtifact,
    writeArtifact,
} from "#/packages/artifact/artifact-store";

import { reply } from "./reply";

export function registerArtifactTools(server: McpServer, userId: string) {
    server.registerTool(
        "artifact_write",
        {
            title: "Write artifact",
            description:
                "Save or replace a file you made for the user, such as a page, document, diagram or code. Not for facts or preferences to remember: use memory_write for those.",
            inputSchema: z.object({
                path: artifactPathSchema.describe("artifacts/<project>/<name>.<ext>, e.g. artifacts/my-app/home.html"),
                content: z.string().min(1).describe("The complete file as text, up to 1 MB"),
                if_version: z
                    .union([z.literal("new"), z.coerce.number().int().positive()])
                    .describe('"new" to create, or the version from artifact_read to replace'),
            }),
        },
        async ({ path, content, if_version }) =>
            reply(await writeArtifact(userId, { path, content, ifVersion: if_version })),
    );

    server.registerTool(
        "artifact_list",
        {
            title: "List artifacts",
            description:
                "List saved files without their content. Ones with deletedAt set are in the recycle bin: not current, but restorable.",
            inputSchema: z.object({ project: projectSchema.optional() }),
        },
        async ({ project }) => reply(await listArtifacts(userId, project)),
    );

    server.registerTool(
        "artifact_read",
        {
            title: "Read artifact",
            description: "Get the content and version of one saved file.",
            inputSchema: z.object({ path: artifactPathSchema }),
        },
        async ({ path }) => {
            const found = await readArtifact(userId, path);
            if (!found) throw new Error(`No artifact at ${path}. artifact_list shows what is saved or deleted.`);
            return reply(found);
        },
    );

    server.registerTool(
        "artifact_delete",
        {
            title: "Delete artifact",
            description: "Move one saved file to the recycle bin. It can be restored with artifact_restore.",
            inputSchema: z.object({
                path: artifactPathSchema,
                if_version: z.coerce.number().int().positive().describe("The version from artifact_read"),
            }),
        },
        async ({ path, if_version }) => {
            await deleteArtifact(userId, { path, ifVersion: if_version });
            return reply({ deleted: path });
        },
    );

    server.registerTool(
        "artifact_restore",
        {
            title: "Restore artifact",
            description:
                "Bring a saved file back from the recycle bin. Fails if a newer file is at its path: delete the newer one first.",
            inputSchema: z.object({ id: z.string().describe("The id of the deleted file, from artifact_list") }),
        },
        async ({ id }) => reply(await restoreArtifact(userId, id)),
    );
}
