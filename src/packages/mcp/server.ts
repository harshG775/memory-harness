import { McpServer } from "@modelcontextprotocol/server";

import { registerArtifactTools } from "./artifact-tools";
import { registerMemoryTools } from "./memory-tools";

export function createServer(userId: string) {
    const server = new McpServer({
        name: "memory-harness",
        version: "1.0.0",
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
