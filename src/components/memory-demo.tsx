import { FileText, MessagesSquare, Pause, Play, Terminal, type LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";

import { Lines } from "#/components/connect-diagram";
import { toneOf } from "#/components/memory-folders";
import { Button } from "#/components/ui/button";
import { prefersStillness, useTicker } from "#/hooks/use-ticker";
import { cn } from "#/lib/utils";
import type { MemoryPath, MemoryType } from "#/packages/memory/virtual-path";

type Example = {
    type: MemoryType;
    wire: string;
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
        wire: "stroke-semantic",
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
        wire: "stroke-episodic",
        said: "We’re leaving Postgres. Note down why.",
        savedAs: "Saved as history (episodic memory)",
        path: "episodic/sessions/2026-03-14-database-move.md",
        title: "# Database move",
        kept: ["- Moving from Postgres to D1", "- Sign-in data moves too"],
        added: "- Why: slow cold starts",
        asked: "Why did we drop Postgres?",
        answer: "Its cold starts were slow, so you moved to D1.",
    },
];

// The moments of one playback. From `answered` on, everything shows, and the last two are a pause to read it.
const SENDING = 1;
const SAVED = 2;
const ASKED = 3;
const ANSWERED = 4;
const LAST = 6;

type StationProps = { title: string; icon: LucideIcon; isLive: boolean; children: ReactNode };

function Station({ title, icon: Icon, isLive, children }: StationProps) {
    return (
        <div
            className={cn(
                "flex min-w-0 flex-col gap-3 rounded-2xl border border-(--tone)/20 bg-(--tone)/3 p-4 transition-colors duration-500 lg:min-h-64",
                isLive && "border-(--tone)/50",
            )}
        >
            <h3 className="flex items-center gap-2 font-medium">
                <Icon className="size-4 text-(--tone)" aria-hidden />
                {title}
            </h3>
            {children}
        </div>
    );
}

/** The wire between two stations: down on small screens, across on large ones. */
function Handoff({ tone, isLive }: { tone: string; isLive: boolean }) {
    return (
        // These wires are short, so the dashes sit closer. 40 still divides the distance the keyframes move.
        <div
            className={cn(
                "h-12 lg:h-auto [&_.animate-wire]:[stroke-dasharray:12_28]",
                !isLive && "[&_.animate-wire]:opacity-0",
            )}
        >
            <Lines wires={[{ path: "M50 0 V100", tone, delay: 0 }]} className="lg:hidden" />
            <Lines wires={[{ path: "M0 50 H100", tone, delay: 0 }]} className="max-lg:hidden" />
        </div>
    );
}

// One thing you say, the file it becomes, and another app using that file later, played in turn.
export function MemoryDemo() {
    // A step past `LAST` means nothing has played yet, so the server renders the finished example.
    const [{ index, step }, setPlayback] = useState({ index: 0, step: LAST + 1 });
    const [isPaused, setIsPaused] = useState(false);
    const example = EXAMPLES[index];

    const ref = useTicker(
        1400,
        () =>
            setPlayback((now) => {
                if (now.step > LAST) return { index: 0, step: 0 };
                if (now.step === LAST) return { index: (now.index + 1) % EXAMPLES.length, step: 0 };
                return { index: now.index, step: now.step + 1 };
            }),
        isPaused,
    );

    const choose = (next: number) => setPlayback({ index: next, step: isPaused || prefersStillness() ? LAST : 0 });
    const appear = (at: number) =>
        cn(
            "transition duration-500 motion-reduce:transition-none",
            // Faint until its turn, so no station ever looks empty.
            step >= at ? "opacity-100" : "translate-y-1 opacity-25",
        );

    return (
        <div ref={ref} style={toneOf(example.type)} className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center justify-center gap-2">
                {EXAMPLES.map(({ type, said }, position) => (
                    <Button
                        key={type}
                        variant="ghost"
                        style={toneOf(type)}
                        aria-pressed={position === index}
                        onClick={() => choose(position)}
                        className="h-auto min-h-9 max-w-full rounded-xl border-(--tone)/20 bg-(--tone)/3 px-3 py-1.5 text-left font-normal whitespace-normal aria-pressed:border-(--tone)/50 aria-pressed:bg-(--tone)/8"
                    >
                        “{said}”
                    </Button>
                ))}
                <Button
                    variant="ghost"
                    onClick={() => setIsPaused(!isPaused)}
                    className="text-muted-foreground motion-reduce:hidden"
                >
                    {isPaused ? <Play aria-hidden /> : <Pause aria-hidden />}
                    {isPaused ? "Play" : "Pause"}
                </Button>
            </div>

            {/* Keyed, so a new example starts hidden instead of fading the old one out with new words. */}
            <div
                key={example.type}
                className="grid lg:grid-cols-[minmax(0,1fr)_4rem_minmax(0,1.2fr)_4rem_minmax(0,1fr)]"
            >
                <Station title="You tell your coding agent" icon={Terminal} isLive={step <= SENDING}>
                    <p className="ml-auto w-fit max-w-[90%] rounded-lg rounded-br-sm border px-3 py-1.5">
                        {example.said}
                    </p>
                    <p className={cn("mt-auto text-muted-foreground", appear(SAVED))}>{example.savedAs}</p>
                </Station>

                <Handoff tone={example.wire} isLive={step === SENDING} />

                <Station title="It becomes a file" icon={FileText} isLive={step === SAVED}>
                    <p className="font-stored break-all text-(--tone)">{example.path}</p>
                    <div className="font-stored space-y-1 leading-relaxed">
                        <p>{example.title}</p>
                        {example.kept.map((line) => (
                            <p key={line}>{line}</p>
                        ))}
                        <p className={cn("-mx-2 rounded-md bg-foreground/8 px-2 py-1", appear(SAVED))}>
                            {example.added}
                        </p>
                    </div>
                </Station>

                <Handoff tone={example.wire} isLive={step === ASKED} />

                <Station
                    title="A week later, in another app"
                    icon={MessagesSquare}
                    isLive={step >= ASKED && step <= LAST}
                >
                    <p
                        className={cn(
                            "ml-auto w-fit max-w-[90%] rounded-lg rounded-br-sm border px-3 py-1.5",
                            appear(ASKED),
                        )}
                    >
                        {example.asked}
                    </p>
                    <p className={cn("max-w-[90%]", appear(ANSWERED))}>{example.answer}</p>
                </Station>
            </div>
        </div>
    );
}
