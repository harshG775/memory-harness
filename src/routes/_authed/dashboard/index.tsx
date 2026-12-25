import { createFileRoute, getRouteApi, Link } from "@tanstack/react-router";

import { CopyLine } from "#/components/copy-line";
import { FileLink } from "#/components/file-link";
import { FOLDERS } from "#/components/memory-folders";
import { savedFiles } from "#/components/saved-files";
import { Item, ItemContent, ItemMedia, ItemTitle } from "#/components/ui/item";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
import { getMcpUrl } from "#/packages/auth/auth.functions";
import { listApps } from "#/packages/auth/connected-apps.functions";

export const Route = createFileRoute("/_authed/dashboard/")({
    loader: async () => {
        const [apps, mcpUrl] = await Promise.all([listApps(), getMcpUrl()]);
        return { appCount: apps.length, mcpUrl };
    },
    component: Overview,
});

const dashboard = getRouteApi("/_authed/dashboard");

const RECENT_LIMIT = 6;

function Overview() {
    const { appCount, mcpUrl } = Route.useLoaderData();
    const { memories, artifacts } = dashboard.useLoaderData();
    const recent = savedFiles(memories, artifacts)
        .filter((file) => !file.deletedAt)
        .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
        .slice(0, RECENT_LIMIT);

    const connect = (
        <section className="space-y-3">
            <h2 className="font-said text-lg font-bold">{appCount === 0 ? "Connect an app" : "Connect another app"}</h2>
            <Tabs defaultValue="claude-code" className="gap-3">
                <TabsList>
                    <TabsTrigger value="claude-code">Claude Code</TabsTrigger>
                    <TabsTrigger value="other">Other apps</TabsTrigger>
                </TabsList>
                <TabsContent value="claude-code" className="space-y-3 text-base">
                    <p>Run this in your terminal.</p>
                    <CopyLine text={`claude mcp add --transport http memory-harness ${mcpUrl}`} />
                    <p>
                        Then, in Claude Code, run <code className="font-mono">/mcp</code> and sign in to memory-harness.
                    </p>
                </TabsContent>
                <TabsContent value="other" className="space-y-3 text-base">
                    <p>Add this as a remote MCP server, then sign in.</p>
                    <CopyLine text={mcpUrl} />
                </TabsContent>
            </Tabs>
            {appCount > 0 && (
                <p className="text-sm text-muted-foreground">
                    {appCount === 1 ? "1 app is" : `${appCount} apps are`} connected.{" "}
                    <Link to="/dashboard/apps" className="text-foreground underline underline-offset-4">
                        Manage access
                    </Link>
                </p>
            )}
        </section>
    );

    const saved = recent.length > 0 && (
        <section className="space-y-3">
            <h2 className="font-said text-lg font-bold">Recently saved</h2>
            <ul className="divide-y overflow-hidden rounded-lg border">
                {recent.map((file) => (
                    <li key={file.id}>
                        <Item size="sm" className="rounded-none border-0" render={<FileLink path={file.path} />}>
                            <ItemMedia variant="icon" style={file.tone} className="text-(--tone)">
                                <file.icon />
                            </ItemMedia>
                            {/* On a phone the date goes under the path, so the path keeps the width. */}
                            <ItemContent className="min-w-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                                <ItemTitle className="line-clamp-none font-mono font-normal break-all">
                                    {file.path}
                                </ItemTitle>
                                <span className="shrink-0 text-muted-foreground tabular-nums">
                                    {file.version === 1 ? "Added" : "Changed"}{" "}
                                    {file.updatedAt.toISOString().slice(0, 10)}
                                </span>
                            </ItemContent>
                        </Item>
                    </li>
                ))}
            </ul>
        </section>
    );

    // Until an app is connected, connecting one is the next step.
    if (appCount === 0) {
        return (
            <div className="space-y-10">
                {connect}
                {saved}
            </div>
        );
    }

    return (
        <div className="space-y-10">
            {saved || (
                <section className="space-y-3">
                    <h2 className="font-said text-lg font-bold">Save your first memory</h2>
                    <p>Paste this into a connected app:</p>
                    <CopyLine text={`Using memory-harness, ${FOLDERS.you.prompt}`} />
                </section>
            )}
            {connect}
        </div>
    );
}
