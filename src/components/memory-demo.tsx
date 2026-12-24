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
        said: "We're leaving Postgres. Note down why.",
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
            className="flex-col gap-0 overflow-hidden rounded-2xl border lg:flex-row"
        >
            <div className="space-y-3 p-4 sm:p-6 lg:w-5/12">
                <h2 className="font-medium">You tell Claude Code</h2>
                <TabsList activateOnFocus aria-label="Things you might say" className="w-full gap-2 bg-transparent p-0">
                    {EXAMPLES.map((example) => (
                        <TabsTrigger
                            key={example.type}
                            value={example.type}
                            style={toneOf(example.type)}
                            className="h-auto flex-none flex-col items-start gap-1 rounded-xl border-border p-4 text-left whitespace-normal data-active:border-(--tone) data-active:bg-(--tone)/10 data-active:shadow-none! dark:data-active:border-(--tone) dark:data-active:bg-(--tone)/15"
                        >
                            <span className="font-said text-lg leading-snug font-medium text-foreground">
                                “{example.said}”
                            </span>
                            <span className="font-normal text-muted-foreground">{example.savedAs}</span>
                        </TabsTrigger>
                    ))}
                </TabsList>
            </div>

            {EXAMPLES.map((example) => (
                <TabsContent
                    key={example.type}
                    value={example.type}
                    style={toneOf(example.type)}
                    className="flex flex-col border-t text-base lg:border-t-0 lg:border-l"
                >
                    <div className="flex-1 space-y-3 bg-(--tone)/8 p-4 sm:p-6">
                        <h3 className="font-stored text-sm font-semibold break-all text-(--tone)">{example.path}</h3>
                        <div className="font-stored space-y-1 text-sm leading-relaxed">
                            <p className="font-bold">{example.title}</p>
                            {example.kept.map((line) => (
                                <p key={line}>{line}</p>
                            ))}
                            <p className="-mx-2 rounded-md bg-(--tone)/15 px-2 py-1 motion-safe:animate-file-away">
                                <span className="sr-only">Just added: </span>
                                {example.added}
                            </p>
                        </div>
                    </div>
                    <div className="space-y-3 border-t p-4 sm:p-6">
                        <h3 className="font-medium">A week later, you ask Claude on the web</h3>
                        <p className="font-said ml-auto w-fit max-w-[85%] rounded-xl rounded-br-sm bg-muted px-4 py-2">
                            {example.asked}
                        </p>
                        <p className="max-w-[85%]">{example.answer}</p>
                    </div>
                </TabsContent>
            ))}
        </Tabs>
    );
}
