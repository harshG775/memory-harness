import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { SkillsExtension } from "@modelcontextprotocol/server/ext/skills";
import { context, trace } from "@opentelemetry/api";
import { AsyncLocalStorageContextManager } from "@opentelemetry/context-async-hooks";
import { TracerProvider } from "@opentelemetry/sdk-trace";
import { describe, expect, it } from "vite-plus/test";
import { z } from "zod";

import { CLIENT_ATTRIBUTE, rowFromSpan, USER_ATTRIBUTE } from "#/packages/activity/span-row";

import { recordDetails } from "./call-details";
import { reply } from "./reply";
import { createSkillSource, withBuiltInSkill } from "./skills";

// The same wiring as telemetry.ts, keeping the rows instead of saving them.
const rows: NonNullable<ReturnType<typeof rowFromSpan>>[] = [];
context.setGlobalContextManager(new AsyncLocalStorageContextManager().enable());
trace.setGlobalTracerProvider(
    new TracerProvider({
        spanProcessors: [
            {
                onStart: (span) => void span.setAttributes({ [USER_ATTRIBUTE]: "user", [CLIENT_ATTRIBUTE]: "app" }),
                onEnd: (span) => {
                    const row = rowFromSpan(span);
                    if (row) rows.push(row);
                },
                forceFlush: async () => {},
                shutdown: async () => {},
            },
        ],
    }),
);

const source = createSkillSource(
    withBuiltInSkill({ manifests: async () => [], files: async () => [], read: async () => undefined }),
);

// One call over HTTP, and the Activity row it leaves.
async function rowFor(method: string, params: object) {
    const handler = createMcpHandler(() => {
        const server = new McpServer(
            { name: "test", version: "0" },
            { openTelemetry: true, extensions: [new SkillsExtension({ source })] },
        );
        recordDetails(server);
        server.registerTool(
            "memory_write",
            { inputSchema: z.object({ path: z.string().startsWith("semantic/"), content: z.string() }) },
            () => reply({ version: 3, isIndexed: true }),
        );
        server.registerTool("memory_search", { inputSchema: z.object({ query: z.string() }) }, () =>
            reply([{ path: "semantic/you/a.md", preview: "secret" }]),
        );
        server.registerTool("memory_read", { inputSchema: z.object({ path: z.string() }) }, ({ path }) => {
            throw new Error(`No memory at ${path}`);
        });
        return server;
    });
    rows.length = 0;
    const response = await handler.fetch(
        new Request("http://localhost/mcp", {
            method: "POST",
            headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
            body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
        }),
    );
    await response.text();
    return rows[0];
}

const call = (name: string, args: object) => rowFor("tools/call", { name, arguments: args });

describe("call details", () => {
    it("records what a call did, never what is in the file", async () => {
        const write = await call("memory_write", { path: "semantic/you/a.md", content: "secret" });
        expect(write).toMatchObject({ target: "semantic/you/a.md", detail: "6 bytes, version 3", error: null });

        const search = await call("memory_search", { query: "colour" });
        expect(search).toMatchObject({ target: "colour", detail: "1 result\nsemantic/you/a.md" });
        expect(JSON.stringify([write, search])).not.toContain("secret");
    });

    it("records why a call failed", async () => {
        const thrown = await call("memory_read", { path: "semantic/you/b.md" });
        expect(thrown).toMatchObject({ isError: true, error: "No memory at semantic/you/b.md" });

        const refused = await call("memory_write", { path: "nope", content: "secret" });
        expect(refused?.isError).toBe(true);
        expect(refused?.error).toContain("path");
        expect(refused?.error).not.toContain("secret");
    });

    it("records an app opening a skill", async () => {
        const row = await rowFor("resources/read", { uri: "skill://memory-harness/SKILL.md" });
        expect(row).toMatchObject({ tool: "skill_read", target: "memory-harness/SKILL.md", isError: false });
    });
});
