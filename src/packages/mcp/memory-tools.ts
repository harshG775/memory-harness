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

const reply = (value: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(value) }] });

export function registerMemoryTools(server: McpServer, userId: string) {
    server.registerTool(
        "memory_write",
        {
            title: "Write memory",
            description: "Create or replace one long-term memory, a markdown file, and index it for search.",
            inputSchema: z.object({
                path: memoryPathSchema.describe("<type>/<category>/<kebab-case-name>.md, e.g. semantic/you/profile.md"),
                content: z.string().min(1).describe("The complete markdown, including any frontmatter"),
                if_version: z
                    .union([z.literal("new"), z.coerce.number().int().positive()])
                    .describe('"new" to create, or the version from memory_read to replace'),
            }),
        },
        async ({ path, content, if_version }) =>
            reply(await writeMemory(userId, { path, content, ifVersion: if_version })),
    );

    server.registerTool(
        "memory_list",
        {
            title: "List memories",
            description:
                "List every memory. Ones with deletedAt set are in the recycle bin: not current, but restorable.",
            inputSchema: z.object({
                folder: z.enum(MEMORY_FOLDERS as [MemoryFolder, ...MemoryFolder[]]).optional(),
            }),
        },
        async ({ folder }) => reply(await listAllMemories(userId, folder)),
    );

    server.registerTool(
        "memory_read",
        {
            title: "Read memory",
            description:
                "Get the content and version of one memory. deletedCopies holds older ones at this path from the recycle bin, which are not current.",
            inputSchema: z.object({ path: memoryPathSchema }),
        },
        async ({ path }) => {
            const found = await readMemory(userId, path);
            const deletedCopies = await readDeletedMemories(userId, path);
            if (!found && deletedCopies.length === 0) throw new Error(`No memory at ${path}`);
            return reply({
                ...(found ?? { path, isDeleted: true }),
                ...(deletedCopies.length > 0 && { deletedCopies }),
            });
        },
    );

    server.registerTool(
        "memory_delete",
        {
            title: "Delete memory",
            description: "Move one memory to the recycle bin. It can be restored with memory_restore.",
            inputSchema: z.object({
                path: memoryPathSchema,
                if_version: z.coerce.number().int().positive().describe("The version from memory_read"),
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
            title: "Restore memory",
            description:
                "Bring a memory back from the recycle bin. Restore one only when it is needed again. Fails if a newer memory is at its path: merge them with memory_write, or delete the newer one first.",
            inputSchema: z.object({ id: z.string().describe("The id of the deleted memory") }),
        },
        async ({ id }) => reply(await restoreMemory(userId, id)),
    );

    server.registerTool(
        "memory_search",
        {
            title: "Search memory",
            description:
                "Find memories by meaning. Returns the closest paths with a short preview of each. Results with deletedAt are in the recycle bin and are not current.",
            inputSchema: z.object({
                query: z.string().min(1),
                limit: z.coerce.number().int().min(1).max(20).default(5),
            }),
        },
        async ({ query, limit }) => reply(await searchMemories(userId, query, limit)),
    );
}
