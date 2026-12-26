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

import { ARGUMENT_TEXT, TOOL_TEXT } from "./prompts/tools";
import { asText, reply } from "./reply";

export function registerArtifactTools(server: McpServer, userId: string) {
    server.registerTool(
        "artifact_write",
        {
            ...TOOL_TEXT.artifact_write,
            inputSchema: z.object({
                path: artifactPathSchema.describe(ARGUMENT_TEXT.artifact_write.path),
                content: z.string().min(1).describe(ARGUMENT_TEXT.artifact_write.content),
                if_version: z
                    .union([z.literal("new"), z.coerce.number().int().positive()])
                    .describe(ARGUMENT_TEXT.artifact_write.if_version),
            }),
        },
        async ({ path, content, if_version }) =>
            reply(await writeArtifact(userId, { path, content, ifVersion: if_version })),
    );

    server.registerTool(
        "artifact_list",
        {
            ...TOOL_TEXT.artifact_list,
            inputSchema: z.object({ project: projectSchema.optional() }),
        },
        async ({ project }) => reply(await listArtifacts(userId, project)),
    );

    server.registerTool(
        "artifact_read",
        {
            ...TOOL_TEXT.artifact_read,
            inputSchema: z.object({ path: artifactPathSchema }),
        },
        async ({ path }) => {
            const found = await readArtifact(userId, path);
            if (!found) throw new Error(`No artifact at ${path}. artifact_list shows what is saved or deleted.`);
            return reply(asText(found));
        },
    );

    server.registerTool(
        "artifact_delete",
        {
            ...TOOL_TEXT.artifact_delete,
            inputSchema: z.object({
                path: artifactPathSchema,
                if_version: z.coerce.number().int().positive().describe(ARGUMENT_TEXT.artifact_delete.if_version),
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
            ...TOOL_TEXT.artifact_restore,
            inputSchema: z.object({ id: z.string().describe(ARGUMENT_TEXT.artifact_restore.id) }),
        },
        async ({ id }) => reply(await restoreArtifact(userId, id)),
    );
}
