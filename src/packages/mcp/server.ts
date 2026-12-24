import { McpServer, type CallToolResult } from "@modelcontextprotocol/server";
import { trace } from "@opentelemetry/api";

import { TARGET_ATTRIBUTE, targetOf } from "#/packages/activity/span-row";

import { registerArtifactTools } from "./artifact-tools";
import { registerMemoryTools } from "./memory-tools";

export function createServer(userId: string) {
    // With a provider registered (telemetry.ts), the SDK records each call for the Activity page.
    const server = new McpServer({ name: "memory-harness", version: "1.0.0" }, { openTelemetry: true });

    // The SDK doesn't record arguments, so note which file or search each call is about.
    server.server.use("tools/call", async (request, ctx, next) => {
        const span = trace.getActiveSpan();
        const args = request.params?.arguments as Record<string, unknown> | undefined;
        const target = targetOf(args);
        if (target) span?.setAttribute(TARGET_ATTRIBUTE, target);

        const result = await next(request, ctx);
        // Restoring goes by id. The reply says which file came back.
        const [reply] = (result as CallToolResult).content ?? [];
        if (args?.id && !(result as CallToolResult).isError && reply?.type === "text") {
            const restored = targetOf(JSON.parse(reply.text) as Record<string, unknown>);
            if (restored) span?.setAttribute(TARGET_ATTRIBUTE, restored);
        }
        return result;
    });

    server.registerTool(
        "ping",
        {
            title: "Ping",
            description: "Health check. Replies 'pong' when the MCP server is reachable.",
        },
        () => ({
            content: [{ type: "text", text: "pong" }],
        }),
    );

    registerMemoryTools(server, userId);
    registerArtifactTools(server, userId);

    return server;
}
