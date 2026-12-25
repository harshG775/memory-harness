import { toneOf } from "#/components/memory-folders";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
import type { MemoryPath, MemoryType } from "#/packages/memory/virtual-path";

type Example = {
    type: MemoryType;
    said: string;
    savedAs: string;
    path: MemoryPath;
    title: string;
    kept: string[];
    added: string;
    asked: string;
    answer: string;
};

const EXAMPLES: Example[] = [
    {
        type: "semantic",
        said: "Use pnpm here, never npm.",
        savedAs: "Saved as a fact (semantic memory)",
        path: "semantic/you/preferences.md",
        title: "# Preferences",
        kept: ["- Examples in TypeScript", "- Short commit messages"],
        added: "- Uses pnpm, never npm",
        asked: "Add zod to this project.",
        answer: "Running pnpm add zod.",
    },
    {
        type: "episodic",
        said: "We’re leaving Postgres. Note down why.",
        savedAs: "Saved as history (episodic memory)",
        path: "episodic/sessions/database-move.md",
        title: "# Database move",
        kept: ["- Moving from Postgres to D1", "- Sign-in data moves too"],
        added: "- Why: slow cold starts",
        asked: "Why did we drop Postgres?",
        answer: "Its cold starts were slow, so you moved to D1.",
    },
    {
        type: "procedural",
        said: "Remember how we just shipped that.",
        savedAs: "Saved as a skill (procedural memory)",
        path: "procedural/skills/release.md",
        title: "# Release",
        kept: ["1. Run the tests", "2. Bump the version"],
        added: "3. Tag it, then deploy",
        asked: "Ship this one.",
        answer: "Tests first, then the version bump, tag and deploy.",
    },
];

// One thing you say, the file it becomes, and another client using that file later.
export function MemoryDemo() {
    return (
        <Tabs
            orientation="vertical"
            defaultValue={EXAMPLES[0].type}
            className="w-full min-w-0 flex-col gap-0 overflow-hidden rounded-2xl border bg-background"
        >
            <div className="space-y-3 p-4 text-sm">
                <h2 className="font-medium">You tell your coding agent</h2>
                <TabsList activateOnFocus aria-label="Things you might say" className="w-full gap-2 bg-transparent p-0">
                    {EXAMPLES.map((example) => (
                        <TabsTrigger
                            key={example.type}
                            value={example.type}
                            style={toneOf(example.type)}
                            className="h-auto flex-none flex-col items-start gap-0.5 rounded-lg border-border px-3 py-2 text-left whitespace-normal data-active:border-(--tone) data-active:bg-transparent data-active:shadow-none! dark:data-active:border-(--tone) dark:data-active:bg-transparent"
                        >
                            <span className="text-sm leading-snug font-normal text-foreground">“{example.said}”</span>
                            <span className="text-xs font-normal text-muted-foreground">{example.savedAs}</span>
                        </TabsTrigger>
                    ))}
                </TabsList>
            </div>

            {EXAMPLES.map((example) => (
                <TabsContent
                    key={example.type}
                    value={example.type}
                    style={toneOf(example.type)}
                    className="flex flex-col border-t text-sm"
                >
                    <div className="space-y-2 p-4">
                        <h3 className="font-stored text-sm break-all text-(--tone)">{example.path}</h3>
                        <div className="font-stored space-y-1 text-sm leading-relaxed">
                            <p>{example.title}</p>
                            {example.kept.map((line) => (
                                <p key={line}>{line}</p>
                            ))}
                            <p className="-mx-2 rounded-md bg-foreground/8 px-2 py-1">
                                <span className="sr-only">Just added: </span>
                                {example.added}
                            </p>
                        </div>
                    </div>
                    <div className="space-y-2 border-t p-4">
                        <h3 className="font-medium">A week later, you ask in another app</h3>
                        <p className="ml-auto w-fit max-w-[85%] rounded-lg rounded-br-sm border px-3 py-1.5">
                            {example.asked}
                        </p>
                        <p className="min-h-[2lh] max-w-[85%]">{example.answer}</p>
                    </div>
                </TabsContent>
            ))}
        </Tabs>
    );
}
