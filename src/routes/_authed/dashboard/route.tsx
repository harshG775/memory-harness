import { createFileRoute, Outlet, useLocation, useParams } from "@tanstack/react-router";

import { AppSidebar } from "#/components/app-sidebar";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "#/components/ui/sidebar";
import { listMemories } from "#/packages/memory/memory.functions";

export const Route = createFileRoute("/_authed/dashboard")({
    loader: async () => ({ memories: await listMemories() }),
    component: DashboardLayout,
});

function DashboardLayout() {
    const { user } = Route.useRouteContext();
    const { memories } = Route.useLoaderData();
    const { type, category } = useParams({ strict: false });
    const isBin = useLocation({ select: (location) => location.pathname === "/dashboard/bin" });

    return (
        <SidebarProvider>
            <AppSidebar email={user.email} memories={memories} />
            <SidebarInset>
                <header className="flex h-14 items-center gap-2 border-b px-4">
                    <SidebarTrigger />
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
