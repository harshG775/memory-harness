import { createFileRoute } from "@tanstack/react-router";

import { handleMcp } from "#/packages/mcp/mcp-handler";

export const Route = createFileRoute("/mcp")({
    server: {
        handlers: {
            POST: ({ request }) => handleMcp(request),
        },
    },
});
