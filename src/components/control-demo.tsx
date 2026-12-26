import { Activity, Files, Plug, Search, Trash2, type LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { flushSync } from "react-dom";

import { APPS } from "#/components/connect-diagram";
import { toneOf } from "#/components/memory-folders";
import { Button } from "#/components/ui/button";
import { Item, ItemActions, ItemContent, ItemMedia, ItemTitle } from "#/components/ui/item";
import { useTicker } from "#/hooks/use-ticker";
import { cn } from "#/lib/utils";
import { titleOf } from "#/packages/activity/activity-groups";
import type { MemoryPath, MemoryType } from "#/packages/memory/virtual-path";

type AppName = "Coding agent" | "Chat app" | "Editor";
// `target` is what the dashboard shows for a call: its file, or what was searched for.
type Call = { app: AppName; tool: "memory_read" | "memory_search" | "memory_write" | "skill_read"; target: string };

const PREFERENCES: MemoryPath = "semantic/you/preferences.md";
const LAUNCH: MemoryPath = "semantic/areas/launch.md";
const DATABASE: MemoryPath = "episodic/sessions/2026-03-14-database-move.md";
const RELEASE: MemoryPath = "episodic/sessions/2026-02-02-first-release.md";

const FILES: { type: MemoryType; path: MemoryPath }[] = [
    { type: "semantic", path: PREFERENCES },
    { type: "semantic", path: LAUNCH },
    { type: "episodic", path: DATABASE },
    { type: "episodic", path: RELEASE },
];

// Sample calls, played round and round.
const CALLS: Call[] = [
    { app: "Coding agent", tool: "memory_read", target: PREFERENCES },
    { app: "Chat app", tool: "memory_search", target: "the database switch" },
    { app: "Editor", tool: "memory_write", target: LAUNCH },
    { app: "Coding agent", tool: "skill_read", target: "memory-harness/SKILL.md" },
    { app: "Coding agent", tool: "memory_write", target: RELEASE },
    { app: "Chat app", tool: "memory_read", target: LAUNCH },
    { app: "Editor", tool: "memory_read", target: PREFERENCES },
];

const SHOWN = 4;

type ColumnProps = {
    title: string;
    icon: LucideIcon;
    tone: MemoryType | "procedural";
    about: string;
    children: ReactNode;
};

function Column({ title, icon: Icon, tone, about, children }: ColumnProps) {
    return (
        <div
            style={toneOf(tone)}
            className="flex min-w-0 flex-col gap-4 rounded-2xl border border-(--tone)/20 bg-(--tone)/3 p-4 sm:p-5"
        >
            <div className="space-y-1">
                <h3 className="font-said flex items-center gap-2 text-base font-semibold">
                    <Icon className="size-4 text-(--tone)" aria-hidden />
                    {title}
                </h3>
                <p className="text-pretty text-muted-foreground">{about}</p>
            </div>
            {children}
        </div>
    );
}

// The dashboard's controls on sample data: search, delete and restore, remove an app, and watch what each one does.
export function ControlDemo() {
    const [isSearched, setIsSearched] = useState(false);
    const [deleted, setDeleted] = useState<MemoryPath[]>([]);
    const [removed, setRemoved] = useState<AppName[]>([]);
    const [isPaused, setIsPaused] = useState(false);
    // Newest first. `id` counts up, and also says which sample call comes next.
    const [feed, setFeed] = useState(() =>
        CALLS.slice(0, SHOWN)
            .map((call, id) => ({ ...call, id }))
            .reverse(),
    );

    const ref = useTicker(
        2000,
        () =>
            setFeed((now) => {
                const next = now[0].id + 1;
                // A removed app makes no more calls, and a deleted file is left alone.
                const skipped = CALLS.findIndex((_, at) => {
                    const { app, target } = CALLS[(next + at) % CALLS.length];
                    return !removed.includes(app) && !deleted.some((path) => path === target);
                });
                if (skipped < 0) return now;
                const id = next + skipped;
                return [{ ...CALLS[id % CALLS.length], id }, ...now].slice(0, SHOWN);
            }),
        isPaused,
    );

    const kept = FILES.filter(({ path }) => !deleted.includes(path));
    const binned = FILES.filter(({ path }) => deleted.includes(path));
    // The button just pressed goes away with the move, so focus follows the file.
    const move = (next: MemoryPath[], label: string) => {
        flushSync(() => setDeleted(next));
        ref.current?.querySelector<HTMLElement>(`[aria-label="${label}"]`)?.focus();
    };
    const toggleApp = (name: AppName) =>
        setRemoved((now) => (now.includes(name) ? now.filter((other) => other !== name) : [...now, name]));

    return (
        <div ref={ref} className="grid gap-4 text-sm lg:grid-cols-3">
            <Column
                title="Your files"
                icon={Files}
                tone="semantic"
                about="Markdown you can browse. Delete one, then bring it back."
            >
                <Button
                    variant="outline"
                    aria-pressed={isSearched}
                    onClick={() => setIsSearched(!isSearched)}
                    className="aria-pressed:border-foreground aria-pressed:bg-muted dark:aria-pressed:border-foreground"
                >
                    <Search aria-hidden />
                    Search “the database switch”
                </Button>
                {isSearched && deleted.includes(DATABASE) && (
                    <p role="status">The match is in the recycle bin. Apps still find it there, marked as deleted.</p>
                )}
                {kept.length === 0 && <p className="text-muted-foreground">No files left.</p>}
                <ul className="space-y-1">
                    {kept.map(({ type, path }) => {
                        const isFound = isSearched && path === DATABASE;
                        return (
                            <li
                                key={path}
                                style={toneOf(type)}
                                className={cn(
                                    "flex items-center gap-2 rounded-lg border border-transparent pl-2 transition-colors",
                                    isFound && "border-(--tone)/50 bg-foreground/8",
                                )}
                            >
                                <div className="font-stored min-w-0 flex-1 py-1 break-all">
                                    <p className="text-(--tone)">{path}</p>
                                    {isFound && <p>- Why: slow cold starts</p>}
                                </div>
                                <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label={`Delete ${path}`}
                                    onClick={() => move([...deleted, path], `Restore ${path}`)}
                                    className="text-muted-foreground"
                                >
                                    <Trash2 aria-hidden />
                                </Button>
                            </li>
                        );
                    })}
                </ul>
                <div className="mt-auto space-y-1 border-t pt-3">
                    <h4 className="text-muted-foreground">Recycle bin</h4>
                    <p className="text-pretty text-muted-foreground">
                        Apps can still see these until you delete them forever.
                    </p>
                    {binned.length === 0 && <p className="text-muted-foreground">Empty.</p>}
                    <ul className="space-y-1">
                        {binned.map(({ path }) => (
                            <li key={path} className="flex items-center gap-2">
                                <span className="font-stored min-w-0 flex-1 break-all text-muted-foreground line-through">
                                    {path}
                                </span>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    aria-label={`Restore ${path}`}
                                    onClick={() =>
                                        move(
                                            deleted.filter((other) => other !== path),
                                            `Delete ${path}`,
                                        )
                                    }
                                >
                                    Restore
                                </Button>
                            </li>
                        ))}
                    </ul>
                </div>
            </Column>

            <Column
                title="Connected apps"
                icon={Plug}
                tone="episodic"
                about="Remove one and it’s cut off straight away. To use it again, connect it from the app."
            >
                <ul className="space-y-2">
                    {APPS.map(({ label, icon: Icon, tone }) => {
                        const name = label as AppName;
                        const isRemoved = removed.includes(name);
                        return (
                            <li key={name}>
                                <Item
                                    variant="outline"
                                    size="sm"
                                    style={toneOf(tone)}
                                    className="rounded-xl border-(--tone)/20 bg-(--tone)/3"
                                >
                                    <ItemMedia>
                                        <Icon className="size-4 text-(--tone)" aria-hidden />
                                    </ItemMedia>
                                    <ItemContent>
                                        <ItemTitle className={cn(isRemoved && "text-muted-foreground line-through")}>
                                            {name}
                                        </ItemTitle>
                                    </ItemContent>
                                    <ItemActions>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            aria-label={`${isRemoved ? "Reset the sample for" : "Remove access for"} ${name}`}
                                            onClick={() => toggleApp(name)}
                                        >
                                            {isRemoved ? "Reset sample" : "Remove access"}
                                        </Button>
                                    </ItemActions>
                                </Item>
                            </li>
                        );
                    })}
                </ul>
            </Column>

            <Column
                title="Activity"
                icon={Activity}
                tone="procedural"
                about="What each app does, as it happens, without file contents. Kept for 7 days."
            >
                {removed.length === APPS.length && <p role="status">No apps connected, so nothing new arrives.</p>}
                <ul className="min-h-72 space-y-3">
                    {feed.map(({ id, app, tool, target }) => (
                        <li
                            key={id}
                            className="animate-in space-y-0.5 duration-500 fade-in slide-in-from-top-2 motion-reduce:animate-none"
                        >
                            <p className="flex flex-wrap justify-between gap-x-3">
                                <span className="font-medium">{app}</span>
                                <span className="text-muted-foreground">{titleOf(tool)}</span>
                            </p>
                            <p className="font-stored break-all text-muted-foreground">{target}</p>
                        </li>
                    ))}
                </ul>
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsPaused(!isPaused)}
                    className="mt-auto self-start text-muted-foreground motion-reduce:hidden"
                >
                    {isPaused ? "Resume activity" : "Pause activity"}
                </Button>
            </Column>
        </div>
    );
}
