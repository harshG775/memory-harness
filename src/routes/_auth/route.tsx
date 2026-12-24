import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_auth")({
    component: () => (
        <main className="grid min-h-screen place-items-center bg-muted p-4">
            <Outlet />
        </main>
    ),
});
