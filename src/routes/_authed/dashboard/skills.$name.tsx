import { createFileRoute, notFound } from "@tanstack/react-router";
import { z } from "zod";

import { openSkill } from "#/packages/skill/skill.functions";
import { isSkillFile, MANIFEST, skillNameSchema } from "#/packages/skill/skill-path";

export const Route = createFileRoute("/_authed/dashboard/skills/$name")({
    // Which of the skill's files to show. SKILL.md when left out.
    validateSearch: z.object({ file: z.string().optional().catch(undefined) }),
    loaderDeps: ({ search: { file } }) => ({ file }),
    loader: async ({ params: { name }, deps: { file = MANIFEST } }) => {
        const isUsable = skillNameSchema.safeParse(name).success && isSkillFile(file);
        const skill = isUsable ? await openSkill({ data: { name, file } }) : null;
        if (!skill) throw notFound();
        return skill;
    },
    component: Skill,
});

function Skill() {
    const { file, text, sizeBytes } = Route.useLoaderData();

    return (
        <div className="max-w-208 space-y-2">
            <h2 className="font-mono font-medium break-all">{file}</h2>
            <p className="text-sm text-muted-foreground">
                {sizeBytes} B, read only. To change it, upload the skill again.
            </p>
            {text === null ? (
                <p>This file isn't text, so it can't be shown here. Connected apps can still read it.</p>
            ) : (
                <pre className="overflow-x-auto rounded-lg border p-4 text-sm whitespace-pre-wrap">{text}</pre>
            )}
        </div>
    );
}
