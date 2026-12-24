import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { RotateCcw, Trash2 } from "lucide-react";

import { useConfirmAction } from "#/components/confirm-action";
import { savedFiles } from "#/components/saved-files";
import { Button } from "#/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "#/components/ui/empty";
import { FieldError } from "#/components/ui/field";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "#/components/ui/item";

export const Route = createFileRoute("/_authed/dashboard/bin")({
    component: RecycleBin,
});

const dashboard = getRouteApi("/_authed/dashboard");

function RecycleBin() {
    const { memories, artifacts } = dashboard.useLoaderData();
    const { ask, error, dialog } = useConfirmAction();
    const deleted = savedFiles(memories, artifacts)
        .flatMap((file) => (file.deletedAt ? [{ ...file, deletedAt: file.deletedAt }] : []))
        .sort((a, b) => b.deletedAt.getTime() - a.deletedAt.getTime());

    if (deleted.length === 0) {
        return (
            <>
                <Empty className="border">
                    <EmptyHeader>
                        <EmptyMedia variant="icon">
                            <Trash2 />
                        </EmptyMedia>
                        <EmptyTitle>The recycle bin is empty.</EmptyTitle>
                        <EmptyDescription>
                            Deleted memories and artifacts stay here until you delete them forever.
                        </EmptyDescription>
                    </EmptyHeader>
                </Empty>
                {/* Stays mounted so the dialog can finish closing after the last file goes. */}
                {dialog}
            </>
        );
    }

    const emptyBin = () =>
        ask({
            label: "Empty recycle bin",
            icon: Trash2,
            isDestructive: true,
            title: "Empty the recycle bin?",
            description: `This deletes ${deleted.length === 1 ? "1 file" : `${deleted.length} files`} forever. It can't be undone.`,
            run: () => Promise.all(deleted.map((file) => file.purge({ data: { id: file.id } }))),
        });

    return (
        <div className="space-y-4">
            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p>Apps can still see and restore these until you delete them forever.</p>
                <Button variant="destructive" size="sm" onClick={emptyBin}>
                    Empty recycle bin
                </Button>
            </div>
            <FieldError>{error}</FieldError>
            <ul className="divide-y rounded-lg border">
                {deleted.map((file) => (
                    <li key={file.id}>
                        <Item size="sm" className="rounded-none border-0">
                            <ItemMedia variant="icon" style={file.tone} className="text-(--tone)">
                                <file.icon />
                            </ItemMedia>
                            <ItemContent className="min-w-0">
                                <ItemTitle className="line-clamp-none font-mono font-normal break-all">
                                    {file.path}
                                </ItemTitle>
                                {/* Two copies of one path need the time to be told apart. */}
                                <ItemDescription>
                                    Deleted {file.deletedAt.toISOString().slice(0, 16).replace("T", " ")} UTC
                                </ItemDescription>
                            </ItemContent>
                            <ItemActions className="w-full justify-end sm:w-auto">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    aria-label={`Restore ${file.path}`}
                                    onClick={() =>
                                        ask({
                                            label: "Restore",
                                            icon: RotateCcw,
                                            title: `Restore ${file.path}?`,
                                            description: "It returns to where it was, and apps can use it again.",
                                            run: () => file.restore({ data: { id: file.id } }),
                                        })
                                    }
                                >
                                    <RotateCcw />
                                    Restore
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-destructive hover:text-destructive"
                                    aria-label={`Delete forever: ${file.path}`}
                                    onClick={() =>
                                        ask({
                                            label: "Delete forever",
                                            icon: Trash2,
                                            isDestructive: true,
                                            title: `Delete ${file.path} forever?`,
                                            description: "This can't be undone, and apps will no longer see it.",
                                            run: () => file.purge({ data: { id: file.id } }),
                                        })
                                    }
                                >
                                    Delete forever
                                </Button>
                            </ItemActions>
                        </Item>
                    </li>
                ))}
            </ul>
            {dialog}
        </div>
    );
}
