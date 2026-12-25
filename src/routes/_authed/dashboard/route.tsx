import { createFileRoute, Outlet, useLocation, useParams } from "@tanstack/react-router";
import { useState } from "react";

import { AppSidebar } from "#/components/app-sidebar";
import { PageActionsSlot } from "#/components/page-actions";
import { SidebarInset, SidebarProvider, SidebarTrigger, useSidebar } from "#/components/ui/sidebar";
import { listSavedArtifacts } from "#/packages/artifact/artifact.functions";
import { listMemories } from "#/packages/memory/memory.functions";
import { cn } from "#/lib/utils";

export const Route = createFileRoute("/_authed/dashboard")({
    loader: async () => {
        const [memories, artifacts] = await Promise.all([listMemories(), listSavedArtifacts()]);
        return { memories, artifacts };
    },
    component: DashboardLayout,
});

// Headings for the pages that aren't a folder.
const PAGE_TITLES: Record<string, string> = {
    "/dashboard/activity": "Activity",
    "/dashboard/apps": "Connected apps",
    "/dashboard/bin": "Recycle bin",
};

// While the sidebar is open on desktop, its own toggle is the one to use.
function HeaderTrigger() {
    const { state } = useSidebar();
    return <SidebarTrigger className={state === "expanded" ? "md:hidden" : undefined} />;
}

function DashboardLayout() {
    const { user } = Route.useRouteContext();
    const { memories, artifacts } = Route.useLoaderData();
    const { type, category, kind, _splat: file } = useParams({ strict: false });
    const pathname = useLocation({ select: (location) => location.pathname });

    const [actionsSlot, setActionsSlot] = useState<HTMLDivElement | null>(null);

    return (
        <SidebarProvider>
            <AppSidebar user={user} memories={memories} artifacts={artifacts} />
            <SidebarInset>
                <header className="sticky top-0 z-20 flex min-h-14 items-center gap-2 border-b bg-background px-6 py-2">
                    <HeaderTrigger />
                    {type || kind || file ? (
                        <h1 className="min-w-0 font-mono font-medium break-all">
                            {file ?? (kind ? "artifacts/" : `${type}/${category}/`)}
                        </h1>
                    ) : (
                        <h1 className="font-medium">{PAGE_TITLES[pathname] ?? "Overview"}</h1>
                    )}
                    <div ref={setActionsSlot} className="ml-auto flex shrink-0 items-center gap-2" />
                </header>
                {/* A file fills the height, so its toolbar rests at the bottom. */}
                <div className={cn("p-6", file && "flex flex-1 flex-col")}>
                    <PageActionsSlot value={actionsSlot}>
                        <Outlet />
                    </PageActionsSlot>
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
}
