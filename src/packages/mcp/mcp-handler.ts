import { requireMcpAuth } from "@better-auth/mcp";
import { createMcpHandler } from "@modelcontextprotocol/server";

import { createAuth, MCP_RESOURCE } from "#/packages/auth/auth";

import { createServer } from "./server";

export function handleMcp(request: Request) {
    return requireMcpAuth(
        createAuth(),
        (req, claims) => {
            const userId = claims.sub;
            // Every memory query is scoped by this id, so a token without a user gets nothing.
            if (!userId) return new Response("Token has no user", { status: 403 });
            return createMcpHandler(() => createServer(userId)).fetch(req);
        },
        { resource: MCP_RESOURCE },
    )(request);
}
