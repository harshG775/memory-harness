import { McpServer } from "@modelcontextprotocol/server";

export function createServer() {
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

    return server;
}
