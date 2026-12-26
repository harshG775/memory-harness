import { toneOf } from "#/components/memory-folders";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
// The skill the server really ships, so this stays true to it.
import BUILT_IN_MANIFEST from "#/packages/mcp/prompts/skills/memory-harness/SKILL.md?raw";
import { BUILT_IN_SKILL, MANIFEST } from "#/packages/skill/skill-path";

const SAMPLE_MANIFEST = `---
name: release-notes
description: Use when writing release notes for my projects.
---

# Release notes

- Group changes under Added, Changed and Fixed.
- One line each, in plain words.
- Save the draft as artifacts/<project>/release-notes.md`;

const SKILLS = [
    { name: "release-notes", from: "One you might write", manifest: SAMPLE_MANIFEST },
    { name: BUILT_IN_SKILL, from: "Built in", manifest: BUILT_IN_MANIFEST },
];

// Reading a skill as a connected app gets it.
export function SkillDemo() {
    return (
        <Tabs
            defaultValue={SKILLS[0]!.name}
            style={toneOf("procedural")}
            className="gap-0 overflow-hidden rounded-2xl border border-(--tone)/20 bg-(--tone)/3"
        >
            <TabsList
                variant="line"
                aria-label="Skills"
                className="w-full flex-wrap justify-start gap-x-4 gap-y-2 border-b p-0 px-4 py-2 group-data-horizontal/tabs:h-auto"
            >
                {SKILLS.map(({ name }) => (
                    <TabsTrigger key={name} value={name} className="font-stored h-8 flex-none px-1">
                        {name}
                    </TabsTrigger>
                ))}
            </TabsList>
            {SKILLS.map(({ name, from, manifest }) => (
                <TabsContent key={name} value={name} className="space-y-3 p-4">
                    <p className="flex flex-wrap justify-between gap-x-4">
                        <span className="font-stored break-all text-procedural">
                            {name}/{MANIFEST}
                        </span>
                        <span className="text-muted-foreground">{from}</span>
                    </p>
                    {/* Focusable, so a keyboard can scroll it. */}
                    <pre tabIndex={0} className="font-stored h-72 overflow-auto leading-relaxed whitespace-pre-wrap">
                        {manifest}
                    </pre>
                </TabsContent>
            ))}
        </Tabs>
    );
}
