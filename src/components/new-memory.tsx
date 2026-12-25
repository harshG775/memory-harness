import { useNavigate, useParams } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useState, type SubmitEvent } from "react";

import { FOLDERS } from "#/components/memory-folders";
import { useReloadFiles } from "#/components/reload-files";
import { Button } from "#/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "#/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "#/components/ui/field";
import { Input } from "#/components/ui/input";
import { SidebarGroupAction } from "#/components/ui/sidebar";
import { createMemory } from "#/packages/memory/memory.functions";
import { MEMORY_FOLDERS, toFileName, type MemoryFolder } from "#/packages/memory/virtual-path";

// Unmounted while the dialog is closed, so it starts empty every time.
function NewMemoryForm({ onCreated }: { onCreated: () => void }) {
    const { type, category } = useParams({ strict: false });
    const navigate = useNavigate();
    const reload = useReloadFiles();
    // The folder being viewed, if there is one.
    const [folder, setFolder] = useState<MemoryFolder>(
        () => MEMORY_FOLDERS.find((other) => other === `${type}/${category}`) ?? "semantic/topics",
    );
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
            onCreated();
            await navigate({ to: "/dashboard/files/$", params: { _splat: path } });
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Something went wrong");
            setIsPending(false);
        }
    }

    return (
        <form onSubmit={create} className="grid gap-4">
            <Field>
                <FieldLabel htmlFor="memory-folder">Folder</FieldLabel>
                <select
                    id="memory-folder"
                    value={folder}
                    onChange={(event) => setFolder(event.target.value as MemoryFolder)}
                    className="h-9 w-full rounded-md border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30 dark:scheme-dark"
                >
                    {MEMORY_FOLDERS.map((value) => {
                        const key = value.slice(value.indexOf("/") + 1) as keyof typeof FOLDERS;
                        return (
                            <option key={value} value={value}>
                                {FOLDERS[key].title}
                            </option>
                        );
                    })}
                </select>
            </Field>
            <Field>
                <FieldLabel htmlFor="memory-name">Name</FieldLabel>
                <Input
                    id="memory-name"
                    value={title}
                    maxLength={80}
                    autoComplete="off"
                    placeholder="My project"
                    onChange={(event) => setTitle(event.target.value)}
                />
                <FieldDescription className="font-mono break-all">
                    {name ? path : "Use at least one letter or number."}
                </FieldDescription>
            </Field>
            <FieldError>{error}</FieldError>
            <DialogFooter>
                <Button type="submit" disabled={!name || isPending}>
                    {isPending ? "Creating..." : "Create"}
                </Button>
            </DialogFooter>
        </form>
    );
}

// The "+" beside the sidebar's Memory heading.
export function NewMemory({ onCreated }: { onCreated: () => void }) {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger render={<SidebarGroupAction aria-label="New memory" title="New memory" />}>
                <Plus />
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>New memory</DialogTitle>
                    <DialogDescription>Your AI clients can read it once it's saved.</DialogDescription>
                </DialogHeader>
                <NewMemoryForm
                    onCreated={() => {
                        setIsOpen(false);
                        onCreated();
                    }}
                />
            </DialogContent>
        </Dialog>
    );
}
