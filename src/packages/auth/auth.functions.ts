import { createServerFn } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";
import { createAuth, MCP_RESOURCE } from "#/packages/auth/auth";

export const getSession = createServerFn({ method: "GET" }).handler(async () => {
    return createAuth().api.getSession({ headers: getRequestHeaders() });
});

export const getPublicClient = createServerFn({ method: "GET" })
    .validator((clientId: string) => clientId)
    .handler(async ({ data: client_id }) => {
        try {
            const client = await createAuth().api.getOAuthClientPublic({
                query: { client_id },
                headers: getRequestHeaders(),
            });
            return { name: client.client_name };
        } catch {
            return null;
        }
    });

export const signOut = createServerFn({ method: "POST" }).handler(async () => {
    await createAuth().api.signOut({
        headers: getRequestHeaders(),
    });
});

export const getMcpUrl = createServerFn({ method: "GET" }).handler(() => MCP_RESOURCE);
