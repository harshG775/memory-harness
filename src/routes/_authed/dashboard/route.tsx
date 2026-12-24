import { createFileRoute, Outlet, useLocation, useParams } from "@tanstack/react-router";

import { AppSidebar } from "#/components/app-sidebar";
import { SidebarInset, SidebarProvider, SidebarTrigger, useSidebar } from "#/components/ui/sidebar";
import { listSavedArtifacts } from "#/packages/artifact/artifact.functions";
import { listMemories } from "#/packages/memory/memory.functions";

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

    return (
        <SidebarProvider>
            <AppSidebar user={user} memories={memories} artifacts={artifacts} />
            <SidebarInset>
                <header className="flex h-14 items-center gap-2 border-b px-4">
                    <HeaderTrigger />
                    {type || kind || file ? (
                        <h1 className="min-w-0 font-mono font-medium break-all">
                            {file ?? (kind ? "artifacts/" : `${type}/${category}/`)}
                        </h1>
                    ) : (
                        <h1 className="font-medium">{PAGE_TITLES[pathname] ?? "Overview"}</h1>
                    )}
                </header>
                <div className="w-full max-w-3xl p-6">
                    <Outlet />
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
}
