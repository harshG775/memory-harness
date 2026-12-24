import { createFileRoute, Link } from "@tanstack/react-router";
import { Unplug } from "lucide-react";

import { AppAccess } from "#/components/app-access";
import { useConfirmAction } from "#/components/confirm-action";
import { CopyLine } from "#/components/copy-line";
import { Button } from "#/components/ui/button";
import { FieldError } from "#/components/ui/field";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "#/components/ui/item";
import { listApps, removeApp } from "#/packages/auth/connected-apps.functions";
import { getMcpUrl } from "#/packages/auth/auth.functions";

export const Route = createFileRoute("/_authed/dashboard/apps")({
    loader: async () => {
        const [apps, mcpUrl] = await Promise.all([listApps(), getMcpUrl()]);
        return { apps, mcpUrl };
    },
    component: ConnectedApps,
});

function ConnectedApps() {
    const { apps, mcpUrl } = Route.useLoaderData();
    const { ask, error, dialog } = useConfirmAction();

    if (apps.length === 0) {
        return (
            <div className="space-y-3">
                <p className="font-medium">No apps are connected.</p>
                <p className="text-muted-foreground">Add this to an AI app as a remote MCP server:</p>
                <CopyLine text={mcpUrl} />
                <Link
                    to="/dashboard"
                    activeOptions={{ exact: true }}
                    className="inline-block text-sm underline underline-offset-4"
                >
                    Using Claude Code? Get the command
                </Link>
                {dialog}
            </div>
        );
    }

    return (
        <div className="space-y-8">
            <div className="space-y-3">
                <p>These apps can use your memory. Remove one to cut off its access straight away.</p>
                <FieldError>{error}</FieldError>
                <ItemGroup>
                    {apps.map((app) => (
                        <Item key={app.clientId} variant="outline" role="listitem">
                            <ItemMedia variant="icon" className="size-9 rounded-full bg-muted font-medium uppercase">
                                {app.name.charAt(0)}
                            </ItemMedia>
                            <ItemContent>
                                <ItemTitle>{app.name}</ItemTitle>
                                {/* The same app can be listed twice, so the date helps tell them apart. */}
                                <ItemDescription className="line-clamp-none">
                                    Connected on {app.connectedAt.toISOString().slice(0, 10)}. Access goes to{" "}
                                    {app.destinations.join(", ")}.
                                </ItemDescription>
                            </ItemContent>
                            <ItemActions className="w-full justify-end sm:w-auto">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        ask({
                                            label: "Remove access",
                                            icon: Unplug,
                                            isDestructive: true,
                                            title: `Remove access for ${app.name}?`,
                                            description:
                                                "It loses access to your memories and files straight away. To use it again, connect it from the app.",
                                            run: () => removeApp({ data: { clientId: app.clientId } }),
                                        })
                                    }
                                >
                                    Remove access
                                </Button>
                            </ItemActions>
                        </Item>
                    ))}
                </ItemGroup>
                <Link
                    to="/dashboard"
                    activeOptions={{ exact: true }}
                    className="inline-block text-sm underline underline-offset-4"
                >
                    Connect another app
                </Link>
            </div>

            <section className="space-y-3 border-t pt-6 text-muted-foreground">
                <h2 className="font-said text-base font-bold text-foreground">What each app can do</h2>
                <AppAccess />
            </section>
            {dialog}
        </div>
    );
}
