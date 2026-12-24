import { requireMcpAuth } from "@better-auth/mcp";
import { createMcpHandler } from "@modelcontextprotocol/server";

import { createAuth, MCP_RESOURCE } from "#/packages/auth/auth";

import { createServer } from "./server";

const mcpHandler = createMcpHandler(createServer);

export function handleMcp(request: Request) {
    return requireMcpAuth(createAuth(), (req) => mcpHandler.fetch(req), { resource: MCP_RESOURCE })(request);
}
