import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { RotateCcw, Trash2 } from "lucide-react";

import { MemoryTable } from "#/components/memory-table";
import { deleteFromBin, restoreFromBin } from "#/packages/memory/memory.functions";

export const Route = createFileRoute("/_authed/dashboard/bin")({
    component: RecycleBin,
});

const dashboard = getRouteApi("/_authed/dashboard");

function RecycleBin() {
    const deleted = dashboard
        .useLoaderData()
        .memories.flatMap((file) => (file.deletedAt ? [{ ...file, deletedAt: file.deletedAt }] : []))
        .sort((a, b) => b.deletedAt.getTime() - a.deletedAt.getTime());

    if (deleted.length === 0) {
        return (
            <div className="space-y-2">
                <p className="font-medium">The recycle bin is empty.</p>
                <p className="text-muted-foreground">
                    Deleted memories stay here, and connected clients can still see them, until you delete them forever.
                </p>
            </div>
        );
    }

    return (
        <MemoryTable
            dateLabel="Deleted (UTC)"
            rows={deleted.map((file) => ({
                id: file.id,
                name: file.path,
                // Two copies of one path need the time to be told apart.
                date: file.deletedAt.toISOString().slice(0, 16).replace("T", " "),
                sizeBytes: file.sizeBytes,
                actions: [
                    {
                        label: "Restore",
                        icon: RotateCcw,
                        title: `Restore ${file.path}?`,
                        description: "It returns to its folder, and connected clients can find it again.",
                        run: () => restoreFromBin({ data: { id: file.id } }),
                    },
                    {
                        label: "Delete forever",
                        icon: Trash2,
                        isDestructive: true,
                        title: `Delete ${file.path} forever?`,
                        description: "This can't be undone, and connected clients will no longer see it.",
                        run: () => deleteFromBin({ data: { id: file.id } }),
                    },
                ],
            }))}
        />
    );
}
