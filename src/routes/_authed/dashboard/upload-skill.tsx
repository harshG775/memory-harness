import { createFileRoute, getRouteApi, Link, useNavigate } from "@tanstack/react-router";
import { Info, Upload, X } from "lucide-react";
import { useRef, useState, type DragEvent } from "react";

import { BackToSkills } from "#/components/back-to-skills";
import { useReloadFiles } from "#/components/reload-files";
import { sendSkill } from "#/components/send-skill";
import { Button, buttonVariants } from "#/components/ui/button";
import { FieldError } from "#/components/ui/field";
import { cn } from "#/lib/utils";
import { planSkills, type Picked, type SkillPlan } from "#/packages/skill/plan-upload";
import { fromDrop, fromFiles, fromFolder } from "#/packages/skill/read-sources";

export const Route = createFileRoute("/_authed/dashboard/upload-skill")({
    component: UploadSkill,
});

const dashboard = getRouteApi("/_authed/dashboard");

const LINK = "text-foreground underline underline-offset-4";

function UploadSkill() {
    const { skills } = dashboard.useLoaderData();
    const navigate = useNavigate();
    const reload = useReloadFiles();
    const fileInput = useRef<HTMLInputElement>(null);
    const folderInput = useRef<HTMLInputElement>(null);
    const [plans, setPlans] = useState<SkillPlan[]>([]);
    const [isOver, setIsOver] = useState(false);
    const [progress, setProgress] = useState<string>();
    const [error, setError] = useState<string>();
    const isBusy = progress !== undefined;

    // Adds to what is already chosen. The same name chosen again takes the newer copy.
    async function add(read: () => Promise<Picked[]> | Picked[]) {
        setError(undefined);
        try {
            const added = await planSkills(await read());
            setPlans((current) => [
                ...current.filter((plan) => !added.some((other) => other.name === plan.name)),
                ...added,
            ]);
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Those files couldn't be read.");
        }
    }

    function drop(event: DragEvent) {
        event.preventDefault();
        setIsOver(false);
        const { dataTransfer } = event;
        if (!isBusy) void add(() => fromDrop(dataTransfer));
    }

    function choose(input: HTMLInputElement, read: (files: File[]) => Promise<Picked[]> | Picked[]) {
        const files = [...(input.files ?? [])];
        // Lets the same choice be made again.
        input.value = "";
        void add(() => read(files));
    }

    async function upload() {
        setError(undefined);
        try {
            for (const plan of plans) await sendSkill(plan, setProgress);
            await reload();
            await navigate({ to: "/dashboard/skills" });
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Something went wrong");
            await reload();
            setProgress(undefined);
        }
    }

    return (
        <div className="max-w-3xl space-y-4">
            <BackToSkills />
            <p>Add skills from a folder, a .zip or .skill archive, or a SKILL.md file.</p>
            <p className="flex items-start gap-3 rounded-lg border p-4">
                <Info className="mt-1 size-4 shrink-0 text-muted-foreground" aria-hidden />
                Only upload skills you trust, because connected apps may follow their instructions.
            </p>

            <div className="space-y-2">
                <h2 className="font-medium">Skill files</h2>
                <div
                    className={cn(
                        "flex min-h-36 flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-6 text-center text-muted-foreground",
                        isOver && "border-foreground bg-muted/50",
                    )}
                    onDragOver={(event) => {
                        event.preventDefault();
                        setIsOver(true);
                    }}
                    onDragLeave={() => setIsOver(false)}
                    onDrop={drop}
                >
                    <Upload className="size-5" aria-hidden />
                    <p>
                        Drag and drop skill folders or files here, or browse{" "}
                        <button
                            type="button"
                            className={LINK}
                            disabled={isBusy}
                            onClick={() => fileInput.current?.click()}
                        >
                            files
                        </button>{" "}
                        or{" "}
                        <button
                            type="button"
                            className={LINK}
                            disabled={isBusy}
                            onClick={() => folderInput.current?.click()}
                        >
                            a folder
                        </button>
                        . You can add several at once.
                    </p>
                </div>
                <input
                    ref={fileInput}
                    type="file"
                    multiple
                    accept=".zip,.skill,.md"
                    hidden
                    onChange={(event) => choose(event.target, fromFiles)}
                />
                <input
                    ref={folderInput}
                    type="file"
                    webkitdirectory=""
                    hidden
                    onChange={(event) => choose(event.target, fromFolder)}
                />
                <p className="text-sm text-muted-foreground">
                    Each skill needs a SKILL.md with a name and a description in its frontmatter.
                </p>
            </div>

            {plans.length > 0 && (
                <ul className="divide-y rounded-lg border">
                    {plans.map((plan) => (
                        <li key={plan.name} className="flex items-center gap-3 px-3 py-2">
                            <span className="min-w-0 flex-1 font-mono break-all">{plan.name}</span>
                            <span className="text-sm text-muted-foreground tabular-nums">
                                {plan.others.length === 0 ? "1 file" : `${plan.others.length + 1} files`},{" "}
                                {Math.ceil(plan.sizeBytes / 1000)} KB
                                {skills.some((skill) => skill.name === plan.name) && ", replaces yours"}
                            </span>
                            <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Remove ${plan.name}`}
                                disabled={isBusy}
                                onClick={() => setPlans((current) => current.filter((other) => other !== plan))}
                            >
                                <X />
                            </Button>
                        </li>
                    ))}
                </ul>
            )}

            <FieldError>{error}</FieldError>
            <div className="flex flex-wrap items-center gap-3">
                <Button disabled={plans.length === 0 || isBusy} onClick={upload}>
                    {isBusy ? "Uploading..." : "Upload"}
                </Button>
                <Link to="/dashboard/skills" className={buttonVariants({ variant: "secondary" })}>
                    Cancel
                </Link>
                <p role="status" className="text-sm text-muted-foreground">
                    {progress ?? (plans.length === 0 && "Choose a file to continue.")}
                </p>
            </div>
        </div>
    );
}
