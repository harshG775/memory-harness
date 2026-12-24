import { createFileRoute, getRouteApi, notFound } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";

import { FolderEmpty } from "#/components/folder-empty";
import { FOLDERS, toneOf } from "#/components/memory-folders";
import { FileTable } from "#/components/file-table";
import { trashMemory } from "#/packages/memory/memory.functions";
import { MEMORY_FOLDERS, type MemoryCategory, type MemoryFolder } from "#/packages/memory/virtual-path";

export const Route = createFileRoute("/_authed/dashboard/$type/$category")({
    beforeLoad: ({ params }) => {
        if (!MEMORY_FOLDERS.includes(`${params.type}/${params.category}` as MemoryFolder)) throw notFound();
    },
    component: Folder,
});

const dashboard = getRouteApi("/_authed/dashboard");

function Folder() {
    const { type, category } = Route.useParams();
    const prefix = `${type}/${category}/`;
    const files = dashboard
        .useLoaderData()
        .memories.filter(({ path, deletedAt }) => !deletedAt && path.startsWith(prefix));
    const folder = FOLDERS[category as MemoryCategory];

    return (
        <div className="space-y-8">
            <div className="border-l-2 border-(--tone) pl-4" style={toneOf(type)}>
                <h2 className="text-2xl font-semibold tracking-tight">{folder.title}</h2>
                <p className="text-muted-foreground">{folder.about}</p>
            </div>
            {files.length === 0 ? (
                <FolderEmpty category={category as MemoryCategory} />
            ) : (
                <FileTable
                    dateLabel="Updated"
                    rows={files.map((file) => {
                        const name = file.path.slice(prefix.length);
                        return {
                            id: file.id,
                            path: file.path,
                            name,
                            date: file.updatedAt.toISOString().slice(0, 10),
                            sizeBytes: file.sizeBytes,
                            actions: [
                                {
                                    label: "Move to bin",
                                    icon: Trash2,
                                    isDestructive: true,
                                    title: `Move ${name} to the bin?`,
                                    description:
                                        "Connected clients will see it as deleted and can restore it. You can too, from the recycle bin.",
                                    run: () => trashMemory({ data: { path: file.path, version: file.version } }),
                                },
                            ],
                        };
                    })}
                />
            )}
        </div>
    );
}
