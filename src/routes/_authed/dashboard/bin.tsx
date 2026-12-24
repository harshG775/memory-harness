import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { RotateCcw, Trash2 } from "lucide-react";

import { FileTable } from "#/components/file-table";
import { deleteArtifactFromBin, restoreArtifactFromBin } from "#/packages/artifact/artifact.functions";
import { deleteFromBin, restoreFromBin } from "#/packages/memory/memory.functions";

export const Route = createFileRoute("/_authed/dashboard/bin")({
    component: RecycleBin,
});

const dashboard = getRouteApi("/_authed/dashboard");

function RecycleBin() {
    const { memories, artifacts } = dashboard.useLoaderData();
    // Memories and artifacts share the bin. Their paths tell them apart.
    const deleted = [
        ...memories.map((file) => ({ ...file, restore: restoreFromBin, purge: deleteFromBin })),
        ...artifacts.map((file) => ({ ...file, restore: restoreArtifactFromBin, purge: deleteArtifactFromBin })),
    ]
        .flatMap((file) => (file.deletedAt ? [{ ...file, deletedAt: file.deletedAt }] : []))
        .sort((a, b) => b.deletedAt.getTime() - a.deletedAt.getTime());

    if (deleted.length === 0) {
        return (
            <div className="space-y-2">
                <p className="font-medium">The recycle bin is empty.</p>
                <p className="text-muted-foreground">
                    Deleted memories and artifacts stay here, and connected clients can still see them, until you delete
                    them forever.
                </p>
            </div>
        );
    }

    return (
        <FileTable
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
                        description: "It returns to where it was, and connected clients can use it again.",
                        run: () => file.restore({ data: { id: file.id } }),
                    },
                    {
                        label: "Delete forever",
                        icon: Trash2,
                        isDestructive: true,
                        title: `Delete ${file.path} forever?`,
                        description: "This can't be undone, and connected clients will no longer see it.",
                        run: () => file.purge({ data: { id: file.id } }),
                    },
                ],
            }))}
        />
    );
}
