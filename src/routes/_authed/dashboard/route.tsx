import { createFileRoute, Outlet, useLocation, useParams } from "@tanstack/react-router";
import { useState } from "react";

import { AppSidebar } from "#/components/app-sidebar";
import { CanvasLayout, CanvasToggle } from "#/components/canvas/canvas-layout";
import { CanvasProvider } from "#/components/canvas/canvas-provider";
import { PageActionsSlot } from "#/components/page-actions";
import { SidebarInset, SidebarProvider, SidebarTrigger, useSidebar } from "#/components/ui/sidebar";
import { listSavedArtifacts } from "#/packages/artifact/artifact.functions";
import { listMemories } from "#/packages/memory/memory.functions";
import { listSkills } from "#/packages/skill/skill.functions";
import { cn } from "#/lib/utils";

export const Route = createFileRoute("/_authed/dashboard")({
    loader: async () => {
        const [memories, artifacts, skills] = await Promise.all([listMemories(), listSavedArtifacts(), listSkills()]);
        return { memories, artifacts, skills };
    },
    component: DashboardLayout,
});

// Headings for the pages that aren't a folder.
const PAGE_TITLES: Record<string, string> = {
    "/dashboard/activity": "Activity",
    "/dashboard/apps": "Connected apps",
    "/dashboard/bin": "Recycle bin",
    "/dashboard/search": "Search",
    "/dashboard/skills": "Skills",
    "/dashboard/new-memory": "New memory",
    "/dashboard/new-skill": "Create a skill",
    "/dashboard/upload-skill": "Upload a skill",
};

// While the sidebar is open on desktop, its own toggle is the one to use.
function HeaderTrigger() {
    const { state } = useSidebar();
    return <SidebarTrigger className={state === "expanded" ? "md:hidden" : undefined} />;
}

function DashboardLayout() {
    const { user } = Route.useRouteContext();
    const { memories, artifacts, skills } = Route.useLoaderData();
    const { type, category, kind, name, _splat: file } = useParams({ strict: false });
    const pathname = useLocation({ select: (location) => location.pathname });

    const [actionsSlot, setActionsSlot] = useState<HTMLDivElement | null>(null);
    // The files a reference or the canvas can open.
    const paths = new Set([...memories, ...artifacts].flatMap((row) => (row.deletedAt ? [] : [row.path])));

    return (
        <SidebarProvider className="h-svh overflow-hidden">
            <CanvasProvider userId={user.id} paths={paths}>
                <AppSidebar user={user} memories={memories} artifacts={artifacts} skills={skills} />
                <CanvasLayout>
                    {/* The page scrolls by itself, so the canvas beside it stays put. */}
                    <SidebarInset className="h-svh min-w-0 overflow-y-auto" data-scroll-restoration-id="page">
                        <header className="sticky top-0 z-20 flex min-h-14 items-center gap-2 border-b bg-background px-6 py-2">
                            <HeaderTrigger />
                            {type || kind || name || file ? (
                                <h1 className="min-w-0 font-mono font-medium break-all">
                                    {file ?? (name ? `skills/${name}/` : kind ? "artifacts/" : `${type}/${category}/`)}
                                </h1>
                            ) : (
                                <h1 className="font-medium">{PAGE_TITLES[pathname] ?? "Overview"}</h1>
                            )}
                            <div className="ml-auto flex items-center gap-1">
                                <div ref={setActionsSlot} className="flex flex-wrap items-center justify-end gap-1" />
                                <CanvasToggle />
                            </div>
                        </header>
                        {/* A file fills the height, so its toolbar rests at the bottom. */}
                        <div className={cn("p-6", file && "flex flex-1 flex-col")}>
                            <PageActionsSlot value={actionsSlot}>
                                <Outlet />
                            </PageActionsSlot>
                        </div>
                    </SidebarInset>
                </CanvasLayout>
            </CanvasProvider>
        </SidebarProvider>
    );
}
