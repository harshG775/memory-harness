import { createFileRoute, getRouteApi, Link } from "@tanstack/react-router";
import { Plus, Trash2, Upload, Wrench } from "lucide-react";

import { useConfirmAction } from "#/components/confirm-action";
import { toneOf } from "#/components/memory-folders";
import { Button, buttonVariants } from "#/components/ui/button";
import { FieldError } from "#/components/ui/field";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "#/components/ui/item";
import { removeSkill } from "#/packages/skill/skill.functions";

export const Route = createFileRoute("/_authed/dashboard/skills/")({
    component: Skills,
});

const dashboard = getRouteApi("/_authed/dashboard");

function Skills() {
    const { skills } = dashboard.useLoaderData();
    const { ask, error, dialog } = useConfirmAction();

    return (
        <div className="space-y-4">
            <p className="max-w-2xl">
                A skill is a folder with a <code>SKILL.md</code> of instructions, plus any files it needs. Connected
                apps can read and follow your skills, but only you can add or change them. Uploading a folder again
                replaces that skill.
            </p>
            <div className="flex flex-wrap gap-2">
                <Link to="/dashboard/new-skill" className={buttonVariants()}>
                    <Plus />
                    Create skill
                </Link>
                <Link to="/dashboard/upload-skill" className={buttonVariants({ variant: "secondary" })}>
                    <Upload />
                    Upload skill
                </Link>
            </div>
            <FieldError>{error}</FieldError>
            {skills.length > 0 && (
                <ul className="divide-y rounded-lg border">
                    {skills.map((skill) => (
                        <li key={skill.name}>
                            <Item size="sm" className="rounded-none border-0">
                                <ItemMedia variant="icon" style={toneOf("procedural")} className="text-(--tone)">
                                    <Wrench />
                                </ItemMedia>
                                <ItemContent className="min-w-0">
                                    <ItemTitle className="font-mono font-normal break-all">
                                        <Link
                                            to="/dashboard/skills/$name"
                                            params={{ name: skill.name }}
                                            className="underline-offset-4 hover:underline"
                                        >
                                            {skill.name}
                                        </Link>
                                    </ItemTitle>
                                    <ItemDescription>{skill.description}</ItemDescription>
                                    <ItemDescription className="tabular-nums">
                                        {skill.files.length === 1 ? "1 file" : `${skill.files.length} files`},{" "}
                                        {Math.ceil(skill.sizeBytes / 1000)} KB
                                    </ItemDescription>
                                </ItemContent>
                                <ItemActions className="w-full justify-end sm:w-auto">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="text-destructive hover:text-destructive"
                                        aria-label={`Delete ${skill.name}`}
                                        onClick={() =>
                                            ask({
                                                label: "Delete",
                                                icon: Trash2,
                                                isDestructive: true,
                                                title: `Delete ${skill.name}?`,
                                                description: "This can't be undone.",
                                                run: () => removeSkill({ data: { name: skill.name } }),
                                            })
                                        }
                                    >
                                        Delete
                                    </Button>
                                </ItemActions>
                            </Item>
                        </li>
                    ))}
                </ul>
            )}
            {dialog}
        </div>
    );
}
