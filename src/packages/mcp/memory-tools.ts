import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

import { deleteMemory, readMemory, searchMemories, writeMemory } from "#/packages/memory/memory-store";
import { memoryPathSchema } from "#/packages/memory/virtual-path";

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
        "memory_read",
        {
            title: "Read memory",
            description: "Get the full content and current version of one memory.",
            inputSchema: z.object({ path: memoryPathSchema }),
        },
        async ({ path }) => {
            const found = await readMemory(userId, path);
            if (!found) throw new Error(`No memory at ${path}`);
            return reply(found);
        },
    );

    server.registerTool(
        "memory_delete",
        {
            title: "Delete memory",
            description: "Move one memory to the recycle bin. The user can restore it from the dashboard.",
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
        "memory_search",
        {
            title: "Search memory",
            description: "Find memories by meaning. Returns the closest paths with a short preview of each.",
            inputSchema: z.object({
                query: z.string().min(1),
                limit: z.coerce.number().int().min(1).max(20).default(5),
            }),
        },
        async ({ query, limit }) => reply(await searchMemories(userId, query, limit)),
    );
}
