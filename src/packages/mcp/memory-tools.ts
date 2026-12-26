import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

import {
    deleteMemory,
    listAllMemories,
    readDeletedMemories,
    readMemory,
    restoreMemory,
    searchMemories,
    writeMemory,
} from "#/packages/memory/memory-store";
import { closeMatches, previewOf, replaceOnce } from "#/packages/memory/text";
import { MEMORY_FOLDERS, memoryPathSchema, type MemoryFolder } from "#/packages/memory/virtual-path";

import { ARGUMENT_TEXT, TOOL_TEXT } from "./prompts/tools";
import { asText, reply } from "./reply";

export function registerMemoryTools(server: McpServer, userId: string) {
    server.registerTool(
        "memory_write",
        {
            ...TOOL_TEXT.memory_write,
            inputSchema: z.object({
                path: memoryPathSchema.describe(ARGUMENT_TEXT.memory_write.path),
                content: z.string().min(1).describe(ARGUMENT_TEXT.memory_write.content),
                if_version: z
                    .union([z.literal("new"), z.coerce.number().int().positive()])
                    .describe(ARGUMENT_TEXT.memory_write.if_version),
            }),
        },
        async ({ path, content, if_version }) =>
            reply(await writeMemory(userId, { path, content, ifVersion: if_version })),
    );

    server.registerTool(
        "memory_patch",
        {
            ...TOOL_TEXT.memory_patch,
            inputSchema: z.object({
                path: memoryPathSchema,
                old_text: z.string().min(1).describe(ARGUMENT_TEXT.memory_patch.old_text),
                new_text: z.string().describe(ARGUMENT_TEXT.memory_patch.new_text),
                if_version: z.coerce.number().int().positive().describe(ARGUMENT_TEXT.memory_patch.if_version),
            }),
        },
        async ({ path, old_text, new_text, if_version }) => {
            const found = await readMemory(userId, path);
            if (!found) throw new Error(`No memory at ${path}`);
            if (found.version !== if_version) {
                throw new Error(`${path} is not at version ${if_version}. Read it again before writing.`);
            }
            const content = replaceOnce(found.content, old_text, new_text);
            if (!content) throw new Error("This would leave the memory empty. Use memory_delete.");
            return reply(await writeMemory(userId, { path, content, ifVersion: if_version }));
        },
    );

    server.registerTool(
        "memory_list",
        {
            ...TOOL_TEXT.memory_list,
            inputSchema: z.object({
                folder: z.enum(MEMORY_FOLDERS as [MemoryFolder, ...MemoryFolder[]]).optional(),
                include_deleted: z.boolean().optional().describe(ARGUMENT_TEXT.memory_list.include_deleted),
            }),
        },
        async ({ folder, include_deleted }) => {
            const all = await listAllMemories(userId, folder);
            return reply(
                all.flatMap<object>(({ id, path, version, updatedAt, deletedAt }) => {
                    if (!deletedAt) return [{ path, version, updatedAt: updatedAt.toISOString().slice(0, 10) }];
                    return include_deleted ? [{ id, path, deletedAt }] : [];
                }),
            );
        },
    );

    server.registerTool(
        "memory_read",
        {
            ...TOOL_TEXT.memory_read,
            inputSchema: z.object({
                path: memoryPathSchema,
                include_deleted: z.boolean().optional().describe(ARGUMENT_TEXT.memory_read.include_deleted),
            }),
        },
        async ({ path, include_deleted }) => {
            const found = await readMemory(userId, path);
            const deleted = await readDeletedMemories(userId, path);
            if (!found && deleted.length === 0) throw new Error(`No memory at ${path}`);
            const deletedCopies = include_deleted
                ? deleted.map(asText)
                : deleted.map(({ id, content, deletedAt }) => ({ id, deletedAt, preview: previewOf(content) }));
            return reply({
                ...(found ? asText(found) : { path, isDeleted: true }),
                ...(deletedCopies.length > 0 && { deletedCopies }),
            });
        },
    );

    server.registerTool(
        "memory_delete",
        {
            ...TOOL_TEXT.memory_delete,
            inputSchema: z.object({
                path: memoryPathSchema,
                if_version: z.coerce.number().int().positive().describe(ARGUMENT_TEXT.memory_delete.if_version),
            }),
        },
        async ({ path, if_version }) => {
            await deleteMemory(userId, { path, ifVersion: if_version });
            return reply({ deleted: path });
        },
    );

    server.registerTool(
        "memory_restore",
        {
            ...TOOL_TEXT.memory_restore,
            inputSchema: z.object({ id: z.string().describe(ARGUMENT_TEXT.memory_restore.id) }),
        },
        async ({ id }) => reply(await restoreMemory(userId, id)),
    );

    server.registerTool(
        "memory_search",
        {
            ...TOOL_TEXT.memory_search,
            inputSchema: z.object({
                query: z.string().min(1),
                limit: z.coerce.number().int().min(1).max(20).default(5),
                include_deleted: z.boolean().optional().describe(ARGUMENT_TEXT.memory_search.include_deleted),
            }),
        },
        async ({ query, limit, include_deleted }) => {
            // Deleted memories stay in the index, so ask for spares to take their places.
            const found = await searchMemories(userId, query, include_deleted ? limit : limit * 2);
            const wanted = include_deleted ? found : found.filter((result) => !("deletedAt" in result));
            return reply(closeMatches(wanted).slice(0, limit));
        },
    );
}
