import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useState, type SubmitEvent } from "react";
import { z } from "zod";

import { FOLDERS } from "#/components/memory-folders";
import { useReloadFiles } from "#/components/reload-files";
import { Button } from "#/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "#/components/ui/field";
import { Input } from "#/components/ui/input";
import { createMemory } from "#/packages/memory/memory.functions";
import { MEMORY_FOLDERS, toFileName, type MemoryCategory, type MemoryFolder } from "#/packages/memory/virtual-path";

const folderSchema = z.enum(MEMORY_FOLDERS as [MemoryFolder, ...MemoryFolder[]]);

export const Route = createFileRoute("/_authed/dashboard/new-memory")({
    // The folder to start on: the one being viewed when "+" was pressed.
    validateSearch: z.object({ folder: folderSchema.optional().catch(undefined) }),
    component: NewMemoryPage,
});

function NewMemoryPage() {
    const { folder } = Route.useSearch();
    // Keyed, so pressing "+" from another folder starts over.
    return <NewMemoryForm key={folder} startFolder={folder ?? "semantic/topics"} />;
}

function NewMemoryForm({ startFolder }: { startFolder: MemoryFolder }) {
    const navigate = useNavigate();
    const reload = useReloadFiles();
    const [folder, setFolder] = useState(startFolder);
    const [title, setTitle] = useState("");
    const [isPending, setIsPending] = useState(false);
    const [error, setError] = useState<string>();

    const name = toFileName(title);
    const path = `${folder}/${name}.md` as const;

    async function create(event: SubmitEvent) {
        event.preventDefault();
        setIsPending(true);
        setError(undefined);
        try {
            const { isTaken } = await createMemory({ data: { path, content: `# ${title.trim()}\n` } });
            if (isTaken) {
                setError(`${path} already exists. Pick another name.`);
                setIsPending(false);
                return;
            }
            await reload();
            await navigate({ to: "/dashboard/files/$", params: { _splat: path } });
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Something went wrong");
            setIsPending(false);
        }
    }

    return (
        <div className="space-y-4">
            <p className="max-w-2xl">
                A memory is a markdown file your connected apps can read, search and change. Name it here, then write it
                on the next page.
            </p>
            <form onSubmit={create} className="grid max-w-md gap-4">
                <Field>
                    <FieldLabel htmlFor="memory-folder">Folder</FieldLabel>
                    <select
                        id="memory-folder"
                        value={folder}
                        onChange={(event) => setFolder(event.target.value as MemoryFolder)}
                        className="h-9 w-full rounded-md border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30 dark:scheme-dark"
                    >
                        {MEMORY_FOLDERS.map((value) => (
                            <option key={value} value={value}>
                                {FOLDERS[value.slice(value.indexOf("/") + 1) as MemoryCategory].title}
                            </option>
                        ))}
                    </select>
                </Field>
                <Field>
                    <FieldLabel htmlFor="memory-name">Name</FieldLabel>
                    <Input
                        id="memory-name"
                        value={title}
                        maxLength={80}
                        autoComplete="off"
                        autoFocus
                        placeholder="My project"
                        onChange={(event) => setTitle(event.target.value)}
                    />
                    <FieldDescription className="font-mono break-all">
                        {name ? path : "Use at least one letter or number."}
                    </FieldDescription>
                </Field>
                <FieldError>{error}</FieldError>
                <Button type="submit" disabled={!name || isPending} className="justify-self-start">
                    <Plus />
                    {isPending ? "Creating..." : "Create memory"}
                </Button>
            </form>
        </div>
    );
}
