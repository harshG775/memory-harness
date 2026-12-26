import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

import { artifactPathSchema, projectSchema } from "#/packages/artifact/artifact-path";
import {
    deleteArtifact,
    listArtifacts,
    MAX_ARTIFACT_BYTES,
    readArtifact,
    restoreArtifact,
    writeArtifact,
} from "#/packages/artifact/artifact-store";

import { ARGUMENT_TEXT, TOOL_TEXT } from "./prompts/tools";
import { asText, reply } from "./reply";

// How much of a file artifact_read returns unless asked for more.
const READ_CHARS = 20_000;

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
            inputSchema: z.object({
                project: projectSchema.optional(),
                include_deleted: z.boolean().optional().describe(ARGUMENT_TEXT.artifact_list.include_deleted),
            }),
        },
        async ({ project, include_deleted }) => {
            const all = await listArtifacts(userId, project);
            return reply(
                all.flatMap<object>(({ id, path, version, sizeBytes, updatedAt, deletedAt }) => {
                    if (!deletedAt) {
                        return [{ path, version, sizeBytes, updatedAt: updatedAt.toISOString().slice(0, 10) }];
                    }
                    return include_deleted ? [{ id, path, deletedAt }] : [];
                }),
            );
        },
    );

    server.registerTool(
        "artifact_read",
        {
            ...TOOL_TEXT.artifact_read,
            inputSchema: z.object({
                path: artifactPathSchema,
                offset: z.coerce.number().int().min(0).default(0).describe(ARGUMENT_TEXT.artifact_read.offset),
                max_chars: z.coerce
                    .number()
                    .int()
                    .min(1)
                    .max(MAX_ARTIFACT_BYTES)
                    .default(READ_CHARS)
                    .describe(ARGUMENT_TEXT.artifact_read.max_chars),
            }),
        },
        async ({ path, offset, max_chars }) => {
            const found = await readArtifact(userId, path);
            if (!found) throw new Error(`No artifact at ${path}. artifact_list shows what is saved.`);
            if (offset === 0 && found.content.length <= max_chars) return reply(asText(found));
            // No version, so a part isn't written back as the whole file.
            const { content, version: _, ...file } = found;
            const end = offset + max_chars;
            return reply({
                ...file,
                text: content.slice(offset, end),
                offset,
                totalChars: content.length,
                ...(end < content.length && { nextOffset: end }),
            });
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
