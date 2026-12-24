import { createFileRoute, getRouteApi } from "@tanstack/react-router";

import { MemoryTable, useMemoryAction } from "#/components/memory-table";
import { Button } from "#/components/ui/button";
import { deleteFromBin, restoreFromBin } from "#/packages/memory/memory.functions";

export const Route = createFileRoute("/_authed/dashboard/bin")({
    component: RecycleBin,
});

const dashboard = getRouteApi("/_authed/dashboard");

function RecycleBin() {
    const { run, error, isPending } = useMemoryAction();
    const deleted = dashboard
        .useLoaderData()
        .memories.flatMap((file) => (file.deletedAt ? [{ ...file, deletedAt: file.deletedAt }] : []))
        .sort((a, b) => b.deletedAt.getTime() - a.deletedAt.getTime());

    function deleteForever(id: string, path: string) {
        if (!window.confirm(`Delete ${path} forever? This can't be undone.`)) return;
        void run(() => deleteFromBin({ data: { id } }));
    }

    if (deleted.length === 0) {
        return (
            <div className="space-y-2">
                <p className="font-medium">The recycle bin is empty.</p>
                <p className="text-muted-foreground">Deleted memories stay here until you delete them forever.</p>
            </div>
        );
    }

    return (
        <MemoryTable
            dateLabel="Deleted"
            error={error}
            rows={deleted.map((file) => ({
                id: file.id,
                name: file.path,
                date: file.deletedAt,
                sizeBytes: file.sizeBytes,
                actions: (
                    <>
                        <Button
                            variant="ghost"
                            size="sm"
                            disabled={isPending}
                            onClick={() => run(() => restoreFromBin({ data: { id: file.id } }))}
                        >
                            Restore
                        </Button>
                        <Button
                            variant="destructive"
                            size="sm"
                            disabled={isPending}
                            onClick={() => deleteForever(file.id, file.path)}
                        >
                            Delete forever
                        </Button>
                    </>
                ),
            }))}
        />
    );
}
