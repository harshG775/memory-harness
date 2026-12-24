import { createFileRoute } from "@tanstack/react-router";

import { CopyLine } from "#/components/copy-line";
import { getMcpUrl } from "#/packages/auth/auth.functions";

export const Route = createFileRoute("/_authed/dashboard/")({
    loader: async () => ({ mcpUrl: await getMcpUrl() }),
    component: Overview,
});

function Overview() {
    const { mcpUrl } = Route.useLoaderData();

    return (
        <div className="space-y-8">
            <section className="space-y-3">
                <h2 className="text-lg font-semibold">Connect Claude Code</h2>
                <p>Run this in your terminal.</p>
                <CopyLine text={`claude mcp add --transport http memory-harness ${mcpUrl}`} />
                <p>
                    Then, in Claude Code, run <code className="font-mono">/mcp</code> and sign in to memory-harness. To
                    check the connection, ask it to ping memory-harness.
                </p>
            </section>
            <section className="space-y-3">
                <h2 className="text-lg font-semibold">Connect another client</h2>
                <p>Add this as a remote MCP server.</p>
                <CopyLine text={mcpUrl} />
            </section>
        </div>
    );
}
