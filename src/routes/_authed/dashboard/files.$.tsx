import { createFileRoute, notFound, useBlocker, useRouter } from "@tanstack/react-router";
import { Eye, PenLine } from "lucide-react";
import { lazy, Suspense, useState, type KeyboardEvent } from "react";

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "#/components/ui/alert-dialog";
import { Button } from "#/components/ui/button";
import { FieldError } from "#/components/ui/field";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
import { Textarea } from "#/components/ui/textarea";
import { openArtifact, saveArtifact } from "#/packages/artifact/artifact.functions";
import { isArtifactPath } from "#/packages/artifact/artifact-path";
import { openMemory, saveMemory } from "#/packages/memory/memory.functions";
import { isMemoryPath } from "#/packages/memory/virtual-path";

// The Markdown renderer is large, so only this page downloads it.
const MarkdownView = lazy(async () => ({ default: (await import("#/components/markdown-view")).MarkdownView }));

export const Route = createFileRoute("/_authed/dashboard/files/$")({
    // Drawn in the browser only, so a large file doesn't use up the server's CPU time.
    ssr: "data-only",
    loader: async ({ params }) => {
        const path = params._splat ?? "";
        let file = null;
        if (isMemoryPath(path)) file = await openMemory({ data: { path } });
        else if (isArtifactPath(path)) file = await openArtifact({ data: { path } });
        if (!file) throw notFound();
        return file;
    },
    component: FilePage,
});

type OpenFile = ReturnType<typeof Route.useLoaderData>;

function FilePage() {
    const file = Route.useLoaderData();
    // Only memories and Markdown artifacts can be edited. The rest is shown as text and never run.
    const isMarkdown = isMemoryPath(file.path) || ("mimeType" in file && file.mimeType === "text/markdown");

    if (isMarkdown) return <MarkdownFile key={file.path} file={file} />;

    return (
        <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Read only. This file is shown as text and never run.</p>
            <pre className="overflow-x-auto rounded-lg border bg-muted/50 p-3 font-stored text-sm">{file.content}</pre>
        </div>
    );
}

// The text being edited, and the version of the file it started from.
type Draft = { text: string; original: string; version: number; usesCrlf: boolean };

// A text box only ever gives back `\n`.
const toLf = (text: string) => text.replaceAll("\r\n", "\n");

function MarkdownFile({ file }: { file: OpenFile }) {
    const router = useRouter();
    const [draft, setDraft] = useState<Draft>();
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string>();
    const [notice, setNotice] = useState<string>();

    const text = draft?.text ?? toLf(file.content);
    const isDirty = draft !== undefined && draft.text !== draft.original;
    const canSave = isDirty && draft.text !== "" && !isSaving;

    const blocker = useBlocker({
        shouldBlockFn: () => isDirty,
        enableBeforeUnload: () => isDirty,
        withResolver: true,
    });

    function change(value: string) {
        setNotice(undefined);
        setDraft((current) => ({
            original: toLf(file.content),
            version: file.version,
            usesCrlf: file.content.includes("\r\n"),
            ...current,
            text: value,
        }));
    }

    async function save() {
        if (!canSave) return;
        setIsSaving(true);
        setError(undefined);
        try {
            const content = draft.usesCrlf ? draft.text.replaceAll("\n", "\r\n") : draft.text;
            const data = { content, version: draft.version };
            let result;
            if (isMemoryPath(file.path)) result = await saveMemory({ data: { ...data, path: file.path } });
            else if (isArtifactPath(file.path)) result = await saveArtifact({ data: { ...data, path: file.path } });

            if (result?.isStale) {
                setError(
                    "This file was changed or moved to the bin while you were editing. Your text is still here: copy what you want to keep, then press Cancel to load the latest.",
                );
            } else {
                await router.invalidate();
                setDraft(undefined);
                setNotice(
                    result && "isIndexed" in result && !result.isIndexed
                        ? "Saved, but search doesn't have the new text yet."
                        : "Saved.",
                );
            }
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Something went wrong");
        }
        setIsSaving(false);
    }

    async function cancel() {
        setDraft(undefined);
        setError(undefined);
        await router.invalidate();
    }

    function saveOnShortcut(event: KeyboardEvent) {
        if (event.key.toLowerCase() !== "s" || !(event.ctrlKey || event.metaKey)) return;
        event.preventDefault();
        void save();
    }

    return (
        <Tabs defaultValue="preview" className="gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-muted-foreground">
                    Version {file.version}, updated {file.updatedAt.toISOString().slice(0, 16).replace("T", " ")} UTC
                    {isDirty && <span className="text-foreground">. Not saved yet.</span>}
                </p>
                <TabsList aria-label="View">
                    <TabsTrigger value="preview">
                        <Eye />
                        Preview
                    </TabsTrigger>
                    <TabsTrigger value="edit">
                        <PenLine />
                        Edit
                    </TabsTrigger>
                </TabsList>
            </div>

            <TabsContent value="preview" className="text-base">
                <Suspense fallback={<p className="text-muted-foreground">Loading...</p>}>
                    <MarkdownView content={text} />
                </Suspense>
            </TabsContent>

            <TabsContent value="edit" className="space-y-3">
                <Textarea
                    aria-label={`Contents of ${file.path}`}
                    className="max-h-[65svh] min-h-64 font-stored md:text-sm"
                    value={text}
                    readOnly={isSaving}
                    onChange={(event) => change(event.target.value)}
                    onKeyDown={saveOnShortcut}
                />
                <FieldError>{error}</FieldError>
                <div className="flex items-center justify-end gap-2">
                    <p role="status" className="mr-auto text-sm text-muted-foreground">
                        {notice}
                    </p>
                    <Button variant="outline" disabled={!draft || isSaving} onClick={cancel}>
                        Cancel
                    </Button>
                    <Button disabled={!canSave} onClick={save}>
                        {isSaving ? "Saving..." : "Save"}
                    </Button>
                </div>
            </TabsContent>

            <AlertDialog open={blocker.status === "blocked"} onOpenChange={(isOpen) => !isOpen && blocker.reset?.()}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Leave without saving?</AlertDialogTitle>
                        <AlertDialogDescription>Your changes to this file will be lost.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Keep editing</AlertDialogCancel>
                        <AlertDialogAction variant="destructive" onClick={() => blocker.proceed?.()}>
                            Discard changes
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </Tabs>
    );
}
