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
        "memory_list",
        {
            ...TOOL_TEXT.memory_list,
            inputSchema: z.object({
                folder: z.enum(MEMORY_FOLDERS as [MemoryFolder, ...MemoryFolder[]]).optional(),
            }),
        },
        async ({ folder }) => reply(await listAllMemories(userId, folder)),
    );

    server.registerTool(
        "memory_read",
        {
            ...TOOL_TEXT.memory_read,
            inputSchema: z.object({ path: memoryPathSchema }),
        },
        async ({ path }) => {
            const found = await readMemory(userId, path);
            const deletedCopies = await readDeletedMemories(userId, path);
            if (!found && deletedCopies.length === 0) throw new Error(`No memory at ${path}`);
            return reply({
                ...(found ? asText(found) : { path, isDeleted: true }),
                ...(deletedCopies.length > 0 && { deletedCopies: deletedCopies.map(asText) }),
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
            }),
        },
        async ({ query, limit }) => reply(await searchMemories(userId, query, limit)),
    );
}
