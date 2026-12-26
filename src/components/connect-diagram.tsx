import { Brain, Files, MessagesSquare, SquareCode, Terminal, type LucideIcon } from "lucide-react";

import { toneOf } from "#/components/memory-folders";
import { Item, ItemContent, ItemMedia, ItemTitle } from "#/components/ui/item";
import { cn } from "#/lib/utils";

// `tone` colours the node like the wire that joins it to the hub.
type Node = { label: string; icon: LucideIcon; tone: "semantic" | "episodic" | "procedural" };

export const APPS: Node[] = [
    { label: "Coding agent", icon: Terminal, tone: "semantic" },
    { label: "Chat app", icon: MessagesSquare, tone: "episodic" },
    { label: "Editor", icon: SquareCode, tone: "procedural" },
];

const KEPT: Node[] = [
    { label: "Memories", icon: Brain, tone: "semantic" },
    { label: "Files", icon: Files, tone: "procedural" },
];

// A wire and the pulse on it. `back` sends the pulse against the direction of the path, `delay` is in seconds.
type Wire = { path: string; tone: string; delay: number; back?: boolean };

// Wires meet the hub in the middle. Each starts level with the centre of its node's row.
// The coding agent sends to the hub, and the other two apps receive from it.
const INTO_HUB: Wire[] = [
    { path: "M0 16.67 C55 16.67 45 50 100 50", tone: "stroke-semantic", delay: 0 },
    { path: "M0 50 H100", tone: "stroke-episodic", delay: 1.2, back: true },
    { path: "M0 83.33 C55 83.33 45 50 100 50", tone: "stroke-procedural", delay: 1.2, back: true },
];
const OUT_OF_HUB: Wire[] = [
    { path: "M0 50 C55 50 45 25 100 25", tone: "stroke-semantic", delay: 0.6 },
    { path: "M0 50 C55 50 45 75 100 75", tone: "stroke-procedural", delay: 1.8 },
];

function Nodes({ nodes }: { nodes: Node[] }) {
    return (
        <ul className="grid auto-rows-fr items-center">
            {nodes.map(({ label, icon: Icon, tone }) => (
                <li key={label}>
                    <Item
                        variant="outline"
                        size="sm"
                        style={toneOf(tone)}
                        className="glass flex-col justify-center gap-1.5 rounded-xl border-(--tone)/35 px-2 sm:flex-row sm:justify-start sm:px-4 sm:py-3"
                    >
                        <ItemMedia>
                            <Icon className="size-4 text-(--tone)" aria-hidden />
                        </ItemMedia>
                        <ItemContent className="flex-none">
                            <ItemTitle className="whitespace-nowrap">{label}</ItemTitle>
                        </ItemContent>
                    </Item>
                </li>
            ))}
        </ul>
    );
}

export function Lines({ wires, className }: { wires: Wire[]; className?: string }) {
    return (
        <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className={cn("h-full w-full min-w-0 fill-none stroke-foreground/25", className)}
            aria-hidden
        >
            {wires.map(({ path, tone, delay, back }) => (
                <g key={path}>
                    <path d={path} vectorEffect="non-scaling-stroke" />
                    {/* The dash and gap add up to the distance the `wire` keyframes move, so the loop has no seam. */}
                    <path
                        d={path}
                        vectorEffect="non-scaling-stroke"
                        strokeDasharray="14 106"
                        strokeLinecap="round"
                        strokeWidth={3}
                        style={{ animationDelay: `-${delay}s` }}
                        className={cn("animate-wire motion-reduce:hidden", tone, back && "direction-reverse")}
                    />
                </g>
            ))}
        </svg>
    );
}

// Which apps talk to memory-harness, and what it keeps for them.
export function ConnectDiagram() {
    return (
        <figure
            data-quiet
            className="mx-auto w-full max-w-4xl min-w-0"
            aria-label="Your coding agent, chat app and editor connect to memory-harness, which keeps your memories and files."
        >
            <div className="grid h-64 sm:h-72 grid-cols-[auto_minmax(0,1fr)_auto_minmax(0,1fr)_auto] items-stretch">
                <Nodes nodes={APPS} />
                <Lines wires={INTO_HUB} />
                <div className="relative grid w-16 place-items-center">
                    <div className="grid size-16 place-items-center rounded-2xl border bg-background">
                        <img src="/favicon.svg" alt="" width={32} height={32} className="size-8" />
                    </div>
                    <span className="absolute top-[calc(50%+2.75rem)] text-sm font-medium whitespace-nowrap">
                        memory-harness
                    </span>
                </div>
                <Lines wires={OUT_OF_HUB} />
                <Nodes nodes={KEPT} />
            </div>
        </figure>
    );
}
