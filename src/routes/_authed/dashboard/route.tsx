import { createFileRoute, Outlet, useLocation, useParams } from "@tanstack/react-router";

import { AppSidebar } from "#/components/app-sidebar";
import { SidebarInset, SidebarProvider, SidebarTrigger, useSidebar } from "#/components/ui/sidebar";
import { listMemories } from "#/packages/memory/memory.functions";

export const Route = createFileRoute("/_authed/dashboard")({
    loader: async () => ({ memories: await listMemories() }),
    component: DashboardLayout,
});

// While the sidebar is open on desktop, its own toggle is the one to use.
function HeaderTrigger() {
    const { state } = useSidebar();
    return <SidebarTrigger className={state === "expanded" ? "md:hidden" : undefined} />;
}

function DashboardLayout() {
    const { user } = Route.useRouteContext();
    const { memories } = Route.useLoaderData();
    const { type, category } = useParams({ strict: false });
    const isBin = useLocation({ select: (location) => location.pathname === "/dashboard/bin" });

    return (
        <SidebarProvider>
            <AppSidebar user={user} memories={memories} />
            <SidebarInset>
                <header className="flex h-14 items-center gap-2 border-b px-4">
                    <HeaderTrigger />
                    {type ? (
                        <h1 className="font-mono font-medium">
                            {type}/{category}/
                        </h1>
                    ) : (
                        <h1 className="font-medium">{isBin ? "Recycle bin" : "Overview"}</h1>
                    )}
                </header>
                <div className="w-full max-w-3xl p-6">
                    <Outlet />
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
}
