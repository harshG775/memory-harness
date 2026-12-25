import { Check, ChevronDown, Code, Copy, Download, Eye, Pencil, type LucideIcon } from "lucide-react";
import { Suspense, useRef, useState, type KeyboardEvent } from "react";

import { kindOf } from "#/components/artifact-kinds";
import { ArtifactPreview, isPreviewKind } from "#/components/canvas/artifact-preview";
import { useCanvas } from "#/components/canvas/canvas-context";
import { PublishButton } from "#/components/canvas/publish-dialog";
import { download } from "#/components/download";
import { MarkdownEditor, SourceEditor } from "#/components/lazy-editors";
import { PageActions } from "#/components/page-actions";
import { ReferencedFiles } from "#/components/referenced-files";
import { useReloadFiles } from "#/components/reload-files";
import { Button } from "#/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu";
import { FieldError } from "#/components/ui/field";
import { cn } from "#/lib/utils";
import { saveArtifact } from "#/packages/artifact/artifact.functions";
import { isArtifactPath } from "#/packages/artifact/artifact-path";
import { isDirty, startDraft, toLf, type Draft, type SetDraft } from "#/packages/canvas/draft";
import type { OpenFile } from "#/packages/canvas/load-file";
import { findReferences } from "#/packages/canvas/references";
import { saveMemory } from "#/packages/memory/memory.functions";
import { isMemoryPath } from "#/packages/memory/virtual-path";

// The ways to look at a file.
const VIEWS = {
    editing: { label: "Editing", about: "Change the document directly", Icon: Pencil },
    viewing: { label: "Viewing", about: "Read without changing it", Icon: Eye },
    markdown: { label: "Markdown", about: "Edit the source text", Icon: Code },
    preview: { label: "Preview", about: "See what it looks like", Icon: Eye },
    source: { label: "Source", about: "Edit the text", Icon: Code },
} satisfies Record<string, { label: string; about: string; Icon: LucideIcon }>;
type View = keyof typeof VIEWS;

function ViewMenu({ view, views, onChange }: { view: View; views: View[]; onChange: (view: View) => void }) {
    const { label, Icon } = VIEWS[view];
    return (
        <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="secondary" size="sm" aria-label={`View: ${label}`} />}>
                <Icon />
                <span className="max-sm:hidden">{label}</span>
                <ChevronDown />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuRadioGroup value={view} onValueChange={onChange}>
                    {views.map((value) => {
                        const option = VIEWS[value];
                        return (
                            <DropdownMenuRadioItem key={value} value={value} closeOnClick className="items-start gap-3">
                                <option.Icon className="mt-0.5" />
                                <span>
                                    <span className="block">{option.label}</span>
                                    <span className="block text-muted-foreground">{option.about}</span>
                                </span>
                            </DropdownMenuRadioItem>
                        );
                    })}
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

function CopyButton({ text }: { text: string }) {
    const [copied, setCopied] = useState<string>();
    async function copy() {
        await navigator.clipboard.writeText(text);
        setCopied(text);
    }
    return (
        <Button variant="ghost" size="icon-sm" aria-label="Copy" title="Copy" onClick={copy}>
            {copied === text ? <Check /> : <Copy />}
        </Button>
    );
}

type FileViewProps = {
    file: OpenFile;
    // Held by the host, so it can outlive this view.
    draft: Draft | undefined;
    setDraft: SetDraft;
};

// One memory or artifact, to read and edit. Its controls go to the nearest `PageActions` slot.
export function FileView({ file, draft, setDraft }: FileViewProps) {
    const reload = useReloadFiles();
    const { references } = useCanvas();
    const mimeType = "mimeType" in file ? file.mimeType : "text/markdown";
    const kind = kindOf(mimeType);
    const views: View[] =
        kind === "markdown"
            ? ["editing", "viewing", "markdown"]
            : isPreviewKind(kind)
              ? ["preview", "source"]
              : ["source"];

    const [view, setView] = useState<View>(views[0]!);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string>();
    const [notice, setNotice] = useState<string>();
    const writeRef = useRef<() => string | undefined>(null);

    const isChanged = isDirty(draft);
    const text = isChanged ? draft.text : toLf(file.content);
    const canSave = isChanged && text !== "" && !isSaving;
    const name = file.path.slice(file.path.lastIndexOf("/") + 1);
    const isDocument = view === "editing" || view === "viewing";
    const mentioned = new Set(findReferences(text, references.paths).map((reference) => reference.path));
    mentioned.delete(file.path);
    const cards = mentioned.size > 0 && <ReferencedFiles paths={[...mentioned]} />;

    // A draft with no changes left may be from an older version of the file, so it isn't built on.
    const editable = (current: Draft | undefined) => (isDirty(current) ? current : startDraft(file));

    function edit() {
        setNotice(undefined);
        setDraft((current) => ({ ...editable(current), isEdited: true }));
    }

    function change(value: string) {
        setNotice(undefined);
        setDraft((current) => ({ ...editable(current), text: value, isEdited: false }));
    }

    async function save() {
        if (isSaving) return;
        // Text still in the editor isn't in the draft yet.
        const typed = writeRef.current?.();
        const next = { ...editable(draft), ...(typed !== undefined && { text: typed }) };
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
                await reload();
                setDraft(() => undefined);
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
        await reload();
        setDraft(() => undefined);
    }

    function saveOnShortcut(event: KeyboardEvent) {
        if (event.key.toLowerCase() !== "s" || !(event.ctrlKey || event.metaKey)) return;
        event.preventDefault();
        void save();
    }

    const loading = <p className="text-muted-foreground">Loading...</p>;

    return (
        <div className="@container flex flex-1 flex-col" onKeyDown={saveOnShortcut}>
            <PageActions>
                {isChanged && (
                    <>
                        <Button variant="ghost" size="sm" disabled={isSaving} onClick={cancel}>
                            Cancel
                        </Button>
                        <Button size="sm" disabled={!canSave} onClick={save}>
                            {isSaving ? "Saving..." : "Save"}
                        </Button>
                    </>
                )}
                <CopyButton text={text} />
                <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Download"
                    title="Download"
                    onClick={() => download(name, text, mimeType)}
                >
                    <Download />
                </Button>
                {isArtifactPath(file.path) && (
                    <PublishButton path={file.path} version={file.version} isDirty={isChanged} />
                )}
                {views.length > 1 && <ViewMenu view={view} views={views} onChange={setView} />}
            </PageActions>

            {/* A document sits in a reading column. Source and previews take the whole width. */}
            <div className={cn("flex w-full flex-1 flex-col gap-4", isDocument && "mx-auto max-w-208 py-2 sm:px-6")}>
                <p role="status" className="text-sm text-muted-foreground">
                    Version {file.version}, updated {file.updatedAt.toISOString().slice(0, 16).replace("T", " ")} UTC
                    {isChanged && <span className="text-foreground">. Not saved yet.</span>}
                    {!isChanged && notice && <span className="text-foreground">. {notice}</span>}
                </p>
                <FieldError>{error}</FieldError>

                {isDocument && (
                    <Suspense fallback={loading}>
                        <MarkdownEditor
                            content={text}
                            label={`Contents of ${file.path}`}
                            readOnly={isSaving || view === "viewing"}
                            hasToolbar={view === "editing"}
                            onEdit={edit}
                            onChange={change}
                            writeRef={writeRef}
                            references={references}
                            footer={cards}
                        />
                    </Suspense>
                )}
                {(view === "source" || view === "markdown") && (
                    <Suspense fallback={loading}>
                        <SourceEditor
                            value={text}
                            extension={name.slice(name.lastIndexOf(".") + 1)}
                            label={`Source of ${file.path}`}
                            readOnly={isSaving}
                            onChange={change}
                        />
                    </Suspense>
                )}
                {view === "preview" && isPreviewKind(kind) && <ArtifactPreview kind={kind} text={text} title={name} />}
                {!isDocument && cards}
            </div>
        </div>
    );
}
