import { createFileRoute, getRouteApi, Link, notFound } from "@tanstack/react-router";

import { MemoryTable, useMemoryAction } from "#/components/memory-table";
import { Button } from "#/components/ui/button";
import { trashMemory } from "#/packages/memory/memory.functions";
import { MEMORY_FOLDERS, type MemoryFolder } from "#/packages/memory/virtual-path";

export const Route = createFileRoute("/_authed/dashboard/$type/$category")({
    beforeLoad: ({ params }) => {
        if (!MEMORY_FOLDERS.includes(`${params.type}/${params.category}` as MemoryFolder)) throw notFound();
    },
    component: Folder,
});

const dashboard = getRouteApi("/_authed/dashboard");

function Folder() {
    const { type, category } = Route.useParams();
    const { run, error, isPending } = useMemoryAction();
    const prefix = `${type}/${category}/`;
    const files = dashboard
        .useLoaderData()
        .memories.filter(({ path, deletedAt }) => !deletedAt && path.startsWith(prefix));

    if (files.length === 0) {
        return (
            <div className="space-y-2">
                <p className="font-medium">This folder is empty.</p>
                <p className="text-muted-foreground">
                    Ask a connected client to save a memory here.{" "}
                    <Link to="/dashboard" className="text-foreground underline underline-offset-4">
                        Connect a client
                    </Link>
                </p>
            </div>
        );
    }

    return (
        <MemoryTable
            dateLabel="Updated"
            error={error}
            rows={files.map((file) => ({
                id: file.id,
                name: file.path.slice(prefix.length),
                date: file.updatedAt,
                sizeBytes: file.sizeBytes,
                actions: (
                    <Button
                        variant="ghost"
                        size="sm"
                        disabled={isPending}
                        onClick={() => run(() => trashMemory({ data: { path: file.path, version: file.version } }))}
                    >
                        Move to bin
                    </Button>
                ),
            }))}
        />
    );
}
