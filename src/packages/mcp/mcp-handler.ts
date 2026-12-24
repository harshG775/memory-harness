import { requireMcpAuth } from "@better-auth/mcp";
import { createMcpHandler } from "@modelcontextprotocol/server";

import { createAuth, MCP_RESOURCE } from "#/packages/auth/auth";
import { isConnected } from "#/packages/auth/connected-apps";

import { createServer } from "./server";
import { asCaller } from "./telemetry";

// The same challenge `requireMcpAuth` sends, so a removed app is asked to sign in and get consent again.
function appRemoved() {
    const metadata = new URL(`/.well-known/oauth-protected-resource${new URL(MCP_RESOURCE).pathname}`, MCP_RESOURCE);
    return new Response("This app no longer has access", {
        status: 401,
        headers: {
            "WWW-Authenticate": `Bearer error="invalid_token", resource_metadata="${metadata.href}"`,
            "Access-Control-Expose-Headers": "WWW-Authenticate",
        },
    });
}

export function handleMcp(request: Request) {
    return requireMcpAuth(
        createAuth(),
        async (req, claims) => {
            const userId = claims.sub;
            // Every memory query is scoped by this id, so a token without a user gets nothing.
            if (!userId) return new Response("Token has no user", { status: 403 });
            // `azp` is the app the token was issued to. `requireMcpAuth` rejects tokens without it.
            const clientId = claims.azp as string;
            if (!(await isConnected(userId, clientId))) return appRemoved();
            return asCaller({ userId, clientId }, () => createMcpHandler(() => createServer(userId)).fetch(req));
        },
        { resource: MCP_RESOURCE },
    )(request);
}
