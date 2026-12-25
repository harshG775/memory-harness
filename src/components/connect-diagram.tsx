import { Brain, Files, MessagesSquare, SquareCode, Terminal, type LucideIcon } from "lucide-react";

import { Item, ItemContent, ItemMedia, ItemTitle } from "#/components/ui/item";

type Node = { label: string; icon: LucideIcon };

const APPS: Node[] = [
    { label: "Coding agent", icon: Terminal },
    { label: "Chat app", icon: MessagesSquare },
    { label: "Editor", icon: SquareCode },
];

const KEPT: Node[] = [
    { label: "Memories", icon: Brain },
    { label: "Files", icon: Files },
];

// Lines meet the hub in the middle. Each starts level with the centre of its node's row.
const INTO_HUB = ["M0 16.67 C55 16.67 45 50 100 50", "M0 50 H100", "M0 83.33 C55 83.33 45 50 100 50"];
const OUT_OF_HUB = ["M0 50 C55 50 45 25 100 25", "M0 50 C55 50 45 75 100 75"];

function Nodes({ nodes }: { nodes: Node[] }) {
    return (
        <ul className="grid auto-rows-fr items-center">
            {nodes.map(({ label, icon: Icon }) => (
                <li key={label}>
                    <Item
                        variant="outline"
                        size="sm"
                        className="flex-col justify-center gap-1.5 rounded-xl px-2 sm:flex-row sm:justify-start sm:px-3 lg:flex-col lg:justify-center lg:px-2 xl:flex-row xl:justify-start xl:px-3"
                    >
                        <ItemMedia>
                            <Icon className="size-4" aria-hidden />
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

function Lines({ paths }: { paths: string[] }) {
    return (
        <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="h-full w-full min-w-0 fill-none stroke-foreground/25"
            aria-hidden
        >
            {paths.map((path) => (
                <path key={path} d={path} vectorEffect="non-scaling-stroke" />
            ))}
        </svg>
    );
}

// Which apps talk to memory-harness, and what it keeps for them.
export function ConnectDiagram() {
    return (
        <figure aria-label="Your coding agent, chat app and editor connect to memory-harness, which keeps your memories and files.">
            <div className="grid h-64 grid-cols-[auto_minmax(0,1fr)_auto_minmax(0,1fr)_auto] items-stretch">
                <Nodes nodes={APPS} />
                <Lines paths={INTO_HUB} />
                <div className="relative grid w-16 place-items-center">
                    <div className="grid size-16 place-items-center rounded-2xl border">
                        <img src="/favicon.svg" alt="" width={32} height={32} className="size-8" />
                    </div>
                    <span className="absolute top-[calc(50%+2.75rem)] text-sm font-medium whitespace-nowrap">
                        memory-harness
                    </span>
                </div>
                <Lines paths={OUT_OF_HUB} />
                <Nodes nodes={KEPT} />
            </div>
        </figure>
    );
}
