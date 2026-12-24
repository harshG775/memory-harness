import { createFileRoute, notFound, useBlocker, useRouter } from "@tanstack/react-router";
import { createClientOnlyFn } from "@tanstack/react-start";
import { Code, FileText } from "lucide-react";
import { lazy, Suspense, useRef, useState, type KeyboardEvent } from "react";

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

// The editor is large. Only this page downloads it, and it is left out of the server.
const loadEditor = createClientOnlyFn(() => import("#/components/markdown-editor"));
const MarkdownEditor = lazy(async () => ({ default: (await loadEditor()).MarkdownEditor }));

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
    // Typed in the document view, and not read back from it yet.
    const [isEdited, setIsEdited] = useState(false);
    const writeRef = useRef<() => string | undefined>(null);

    const text = draft?.text ?? toLf(file.content);
    const isDirty = isEdited || (draft !== undefined && draft.text !== draft.original);
    const canSave = isDirty && text !== "" && !isSaving;

    const blocker = useBlocker({
        shouldBlockFn: () => isDirty,
        enableBeforeUnload: () => isDirty,
        withResolver: true,
    });

    const startDraft = (): Draft => ({
        text: toLf(file.content),
        original: toLf(file.content),
        version: file.version,
        usesCrlf: file.content.includes("\r\n"),
    });

    function edit() {
        setNotice(undefined);
        setIsEdited(true);
    }

    function change(value: string) {
        setNotice(undefined);
        setIsEdited(false);
        setDraft((current) => ({ ...(current ?? startDraft()), text: value }));
    }

    async function save() {
        if (isSaving) return;
        // Text still in the editor isn't in the draft yet.
        const typed = writeRef.current?.();
        const next = { ...(draft ?? startDraft()), ...(typed !== undefined && { text: typed }) };
        if (next.text === "" || next.text === next.original) return;
        setIsSaving(true);
        setError(undefined);
        try {
            const content = next.usesCrlf ? next.text.replaceAll("\n", "\r\n") : next.text;
            const data = { content, version: next.version };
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
                setIsEdited(false);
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
        setError(undefined);
        await router.invalidate();
        setDraft(undefined);
        setIsEdited(false);
    }

    function saveOnShortcut(event: KeyboardEvent) {
        if (event.key.toLowerCase() !== "s" || !(event.ctrlKey || event.metaKey)) return;
        event.preventDefault();
        void save();
    }

    return (
        <Tabs defaultValue="document" className="gap-4" onKeyDown={saveOnShortcut}>
            {/* Stays in view, so Save is in reach anywhere in a long file. */}
            <div className="sticky top-0 z-10 -mx-6 flex flex-wrap items-center justify-between gap-2 bg-background px-6 py-2">
                <TabsList aria-label="View">
                    <TabsTrigger value="document">
                        <FileText />
                        Document
                    </TabsTrigger>
                    <TabsTrigger value="markdown">
                        <Code />
                        Markdown
                    </TabsTrigger>
                </TabsList>
                <div className="ml-auto flex gap-2">
                    <Button variant="outline" disabled={(!draft && !isEdited) || isSaving} onClick={cancel}>
                        Cancel
                    </Button>
                    <Button disabled={!canSave} onClick={save}>
                        {isSaving ? "Saving..." : "Save"}
                    </Button>
                </div>
            </div>

            <p role="status" className="text-sm text-muted-foreground">
                Version {file.version}, updated {file.updatedAt.toISOString().slice(0, 16).replace("T", " ")} UTC
                {isDirty && <span className="text-foreground">. Not saved yet.</span>}
                {!isDirty && notice && <span className="text-foreground">. {notice}</span>}
            </p>
            <FieldError>{error}</FieldError>

            <TabsContent value="document" className="text-base">
                <Suspense fallback={<p className="text-muted-foreground">Loading...</p>}>
                    <MarkdownEditor
                        content={text}
                        label={`Contents of ${file.path}`}
                        readOnly={isSaving}
                        onEdit={edit}
                        onChange={change}
                        writeRef={writeRef}
                    />
                </Suspense>
            </TabsContent>

            <TabsContent value="markdown">
                <Textarea
                    aria-label={`Markdown of ${file.path}`}
                    className="max-h-[65svh] min-h-64 font-stored md:text-sm"
                    value={text}
                    readOnly={isSaving}
                    onChange={(event) => change(event.target.value)}
                />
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
