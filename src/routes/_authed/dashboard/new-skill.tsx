import { createFileRoute, getRouteApi, Link, useBlocker, useNavigate } from "@tanstack/react-router";
import { Code, Eye, File, FileText, Folder, Plus, Trash2 } from "lucide-react";
import { Suspense, useRef, useState, type SubmitEvent } from "react";

import { BackToSkills } from "#/components/back-to-skills";
import { useCanvas } from "#/components/canvas/canvas-context";
import { LeaveDialog } from "#/components/leave-dialog";
import { MarkdownEditor, SourceEditor } from "#/components/lazy-editors";
import { useReloadFiles } from "#/components/reload-files";
import { sendSkill } from "#/components/send-skill";
import { Button, buttonVariants } from "#/components/ui/button";
import { Field, FieldError, FieldLabel } from "#/components/ui/field";
import { Input } from "#/components/ui/input";
import { cn } from "#/lib/utils";
import { splitFrontmatter } from "#/packages/memory/frontmatter";
import { toFileName } from "#/packages/memory/virtual-path";
import { skillMd } from "#/packages/skill/plan-upload";
import { BUILT_IN_SKILL, isSkillFile, MANIFEST } from "#/packages/skill/skill-path";

export const Route = createFileRoute("/_authed/dashboard/new-skill")({
    // The editors only run in the browser.
    ssr: "data-only",
    component: NewSkill,
});

const dashboard = getRouteApi("/_authed/dashboard");

const START = "# Instructions\n\n";
const PREVIEW_FILE = /\.md$/i;

function NewSkill() {
    const { skills } = dashboard.useLoaderData();
    const { references } = useCanvas();
    const navigate = useNavigate();
    const reload = useReloadFiles();
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    // Path in the skill -> text. SKILL.md holds the instructions; its frontmatter comes from the fields.
    const [files, setFiles] = useState<Record<string, string>>({ [MANIFEST]: START });
    const [selected, setSelected] = useState(MANIFEST);
    const [isPreview, setIsPreview] = useState(false);
    const [newFile, setNewFile] = useState<string>();
    const [progress, setProgress] = useState<string>();
    const [error, setError] = useState<string>();
    const writeRef = useRef<() => string | undefined>(null);
    const isSaved = useRef(false);

    const name = toFileName(title).slice(0, 64).replace(/-$/, "");
    const isTaken = skills.some((skill) => skill.name === name);
    const isManifest = selected === MANIFEST;
    const canPreview = PREVIEW_FILE.test(selected);
    const isBusy = progress !== undefined;
    const isChanged = title !== "" || description !== "" || files[MANIFEST] !== START || Object.keys(files).length > 1;
    const blocker = useBlocker({
        shouldBlockFn: () => isChanged && !isSaved.current,
        enableBeforeUnload: () => isChanged && !isSaved.current,
        withResolver: true,
    });

    const missing = !name
        ? "Name the skill."
        : name === BUILT_IN_SKILL
          ? `${name} is a built-in skill. Use another name.`
          : isTaken
            ? `You already have a skill called ${name}.`
            : !description.trim()
              ? "Describe when to use it."
              : undefined;

    function open(file: string) {
        setSelected(file);
        setIsPreview(false);
    }

    function addFile(event: SubmitEvent) {
        event.preventDefault();
        const file = newFile?.trim() ?? "";
        const isFree = isSkillFile(file) && !Object.hasOwn(files, file) && file !== MANIFEST;
        // A file can't also be a folder.
        const clashes = Object.keys(files).some(
            (other) => other.startsWith(`${file}/`) || file.startsWith(`${other}/`),
        );
        if (!isFree || clashes) {
            setError(`Can't add "${file}". Use a new name like references/notes.md, with no spaces.`);
            return;
        }
        setError(undefined);
        setFiles((current) => ({ ...current, [file]: "" }));
        setNewFile(undefined);
        open(file);
    }

    function removeFile() {
        const { [selected]: _removed, ...rest } = files;
        setFiles(rest);
        open(MANIFEST);
    }

    async function create() {
        setError(undefined);
        const manifest = new Blob([skillMd(name, description.trim(), files[MANIFEST]!)]);
        const others = Object.entries(files)
            .filter(([file]) => file !== MANIFEST)
            .map(([file, text]) => ({ file, content: new Blob([text]) }));
        try {
            await sendSkill({ name, manifest, others, sizeBytes: 0 }, setProgress);
            isSaved.current = true;
            await reload();
            await navigate({ to: "/dashboard/skills/$name", params: { name } });
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Something went wrong");
            setProgress(undefined);
        }
    }

    // The frontmatter is written from the fields, so it is shown above the editor and not edited in it.
    const { frontmatter } = splitFrontmatter(skillMd(name, description.trim(), ""));

    return (
        <div className="flex flex-1 flex-col gap-4">
            <BackToSkills />
            <div className="grid gap-4 md:grid-cols-2">
                <Field>
                    <FieldLabel htmlFor="skill-name">Skill name</FieldLabel>
                    <Input
                        id="skill-name"
                        value={title}
                        maxLength={64}
                        autoComplete="off"
                        autoFocus
                        placeholder="deal-desk-helper"
                        onChange={(event) => setTitle(event.target.value)}
                    />
                </Field>
                <Field>
                    <FieldLabel htmlFor="skill-description">Description</FieldLabel>
                    <Input
                        id="skill-description"
                        value={description}
                        maxLength={1024}
                        autoComplete="off"
                        placeholder="What this skill helps with, and when to use it"
                        onChange={(event) => setDescription(event.target.value)}
                    />
                </Field>
            </div>

            <div className="grid min-h-112 flex-1 overflow-hidden rounded-lg border md:grid-cols-[15rem_1fr]">
                <div className="flex flex-col border-b bg-muted/30 md:border-r md:border-b-0">
                    <ul className="flex-1 space-y-1 p-2 text-sm">
                        <li className="flex items-center gap-2 px-2 py-1.5 font-mono">
                            <Folder className="size-4 shrink-0 text-procedural" />
                            <span className="truncate">{name || "skill"}</span>
                        </li>
                        {Object.keys(files).map((file) => {
                            const Icon = PREVIEW_FILE.test(file) ? FileText : File;
                            return (
                                <li key={file}>
                                    <button
                                        type="button"
                                        aria-current={selected === file}
                                        title={file}
                                        onClick={() => open(file)}
                                        className="flex w-full items-center gap-2 rounded-md py-1.5 pr-2 pl-6 text-left font-mono hover:bg-accent aria-current:bg-accent"
                                    >
                                        <Icon className="size-4 shrink-0 text-procedural" />
                                        <span className="truncate">{file}</span>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                    <div className="border-t p-2">
                        {newFile === undefined ? (
                            <Button variant="ghost" size="sm" onClick={() => setNewFile("")}>
                                <Plus />
                                Add file
                            </Button>
                        ) : (
                            <form onSubmit={addFile}>
                                <Input
                                    aria-label="New file's path"
                                    value={newFile}
                                    autoFocus
                                    autoComplete="off"
                                    placeholder="references/notes.md"
                                    onChange={(event) => setNewFile(event.target.value)}
                                    onKeyDown={(event) => event.key === "Escape" && setNewFile(undefined)}
                                />
                            </form>
                        )}
                    </div>
                </div>

                <div className="flex min-w-0 flex-col">
                    <div className="flex items-center gap-2 border-b px-4 py-2">
                        <p className="min-w-0 flex-1 font-mono text-sm break-all text-muted-foreground">
                            /skills/{name || "skill"}/{selected}
                        </p>
                        {canPreview && (
                            <div className="flex gap-1">
                                <Button
                                    variant={isPreview ? "secondary" : "ghost"}
                                    size="icon-sm"
                                    aria-label="Preview"
                                    aria-pressed={isPreview}
                                    title="Preview"
                                    onClick={() => setIsPreview(true)}
                                >
                                    <Eye />
                                </Button>
                                <Button
                                    variant={isPreview ? "ghost" : "secondary"}
                                    size="icon-sm"
                                    aria-label="Source"
                                    aria-pressed={!isPreview}
                                    title="Source"
                                    onClick={() => setIsPreview(false)}
                                >
                                    <Code />
                                </Button>
                            </div>
                        )}
                        {!isManifest && (
                            <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Remove ${selected}`}
                                title="Remove file"
                                onClick={removeFile}
                            >
                                <Trash2 />
                            </Button>
                        )}
                    </div>
                    {isManifest && !isPreview && (
                        <pre className="border-b px-4 py-2 font-mono text-sm whitespace-pre-wrap text-muted-foreground">
                            {`---\n${frontmatter}\n---`}
                        </pre>
                    )}
                    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4">
                        <Suspense fallback={<p className="text-muted-foreground">Loading...</p>}>
                            {isPreview && canPreview ? (
                                <MarkdownEditor
                                    key={selected}
                                    content={files[selected]!}
                                    label={`Preview of ${selected}`}
                                    readOnly
                                    hasToolbar={false}
                                    onEdit={() => {}}
                                    onChange={() => {}}
                                    writeRef={writeRef}
                                    references={references}
                                />
                            ) : (
                                <SourceEditor
                                    key={selected}
                                    value={files[selected]!}
                                    extension={selected.slice(selected.lastIndexOf(".") + 1)}
                                    label={`Source of ${selected}`}
                                    readOnly={isBusy}
                                    onChange={(value) => setFiles((current) => ({ ...current, [selected]: value }))}
                                />
                            )}
                        </Suspense>
                    </div>
                </div>
            </div>

            <FieldError>{error}</FieldError>
            <div className="flex flex-wrap items-center justify-end gap-3">
                <p role="status" className="mr-auto text-sm text-muted-foreground">
                    {progress ?? missing}
                </p>
                <Link to="/dashboard/skills" className={cn(buttonVariants({ variant: "secondary" }))}>
                    Cancel
                </Link>
                <Button disabled={Boolean(missing) || isBusy} onClick={create}>
                    {isBusy ? "Creating..." : "Create skill"}
                </Button>
            </div>
            <LeaveDialog blocker={blocker} />
        </div>
    );
}
