import { Check, ChevronRight, ChevronsDownUp, ChevronsUpDown, Pause, Play, Search, X } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";

import { FileLink } from "#/components/file-link";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { cn } from "#/lib/utils";
import { dayLabel, groupCalls, summarize, titleOf } from "#/packages/activity/activity-groups";
import type { Activity } from "#/packages/activity/activity-store";

const DAY_MS = 24 * 60 * 60_000;
const PREVIEW_LINES = 3;

const RANGES = [
    { value: "all", label: "Last 7 days", ms: Infinity },
    { value: "24h", label: "Last 24 hours", ms: DAY_MS },
    { value: "1h", label: "Last hour", ms: 60 * 60_000 },
];
const STATUSES = [
    { value: "all", label: "Any status" },
    { value: "done", label: "Done" },
    { value: "failed", label: "Failed" },
];
const ORDERS = [
    { value: "newest", label: "Newest first" },
    { value: "oldest", label: "Oldest first" },
];
const NO_FILTERS = { query: "", tool: "all", status: "all", range: "all" };

const formatTime = (date: Date) => date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
const formatDuration = (ms: number) => (ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`);

type FilterProps = {
    label: string;
    value: string;
    items: { value: string; label: string }[];
    onChange: (value: string) => void;
};

function Filter({ label, value, items, onChange }: FilterProps) {
    return (
        <select
            aria-label={label}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className="h-9 rounded-md border bg-background px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
            {items.map((item) => (
                <option key={item.value} value={item.value}>
                    {item.label}
                </option>
            ))}
        </select>
    );
}

const Dot = ({ isError, className }: { isError: boolean; className: string }) => (
    <span
        aria-hidden
        className={cn("absolute rounded-full", isError ? "bg-destructive" : "bg-procedural", className)}
    />
);

// One call: what it was about and what came of it, with how it ended underneath.
function CallBlock({ call, isOpenable }: { call: Activity; isOpenable: boolean }) {
    const [isExpanded, setIsExpanded] = useState(false);
    const lines = call.detail?.split("\n") ?? [];
    const hidden = Math.max(0, lines.length - PREVIEW_LINES);

    return (
        <li className="relative space-y-2 pl-5">
            <Dot isError={call.isError} className="top-1.5 -left-[4.5px] size-2" />
            <div className="flex items-baseline justify-between gap-4">
                <p className="text-sm font-semibold">{titleOf(call.tool)}</p>
                <p
                    className="shrink-0 text-xs text-muted-foreground tabular-nums"
                    title={call.createdAt.toLocaleString()}
                >
                    {formatTime(call.createdAt)}
                </p>
            </div>
            <div className="overflow-hidden rounded-lg border">
                {(call.target || lines.length > 0) && (
                    <div className="space-y-1 bg-muted/50 px-3 py-2.5 font-mono text-xs break-all">
                        {call.target &&
                            (isOpenable ? (
                                <FileLink path={call.target} className="underline underline-offset-4">
                                    {call.target}
                                </FileLink>
                            ) : (
                                <p>{call.target}</p>
                            ))}
                        {lines.length > 0 && (
                            <pre className="whitespace-pre-wrap text-muted-foreground">
                                {(isExpanded ? lines : lines.slice(0, PREVIEW_LINES)).join("\n")}
                            </pre>
                        )}
                        {hidden > 0 && (
                            <button
                                type="button"
                                aria-expanded={isExpanded}
                                onClick={() => setIsExpanded((open) => !open)}
                                className="font-sans text-muted-foreground underline underline-offset-4 hover:text-foreground"
                            >
                                {isExpanded ? "Show less" : `${hidden} more ${hidden === 1 ? "line" : "lines"}`}
                            </button>
                        )}
                    </div>
                )}
                <div className="flex items-start gap-2 border-t px-3 py-2 text-xs">
                    {call.isError ? (
                        <>
                            <X className="size-3.5 shrink-0 text-destructive" />
                            <span className="min-w-0 break-words text-destructive">
                                {call.error ?? "Failed"} ({formatDuration(call.durationMs)})
                            </span>
                        </>
                    ) : (
                        <>
                            <Check className="size-3.5 shrink-0 text-procedural" />
                            <span className="text-muted-foreground">Done in {formatDuration(call.durationMs)}</span>
                        </>
                    )}
                </div>
            </div>
        </li>
    );
}

// The calls as a timeline of bursts, with search and filters over what is loaded.
export function ActivityFeed({ calls, openable }: { calls: Activity[]; openable: Set<string> }) {
    const [filters, setFilters] = useState(NO_FILTERS);
    const [order, setOrder] = useState("newest");
    // Bursts are open until closed.
    const [closed, setClosed] = useState(new Set<number>());
    // While paused, the last call that was on the page.
    const [pausedAt, setPausedAt] = useState<number>();
    const [now, setNow] = useState(() => new Date());
    const searchRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const tick = setInterval(() => setNow(new Date()), 30_000);
        // "/" jumps to the search box.
        function onKey(event: KeyboardEvent) {
            const isTyping = (event.target as HTMLElement).closest("input, textarea, select, [contenteditable]");
            if (event.key !== "/" || isTyping || event.metaKey || event.ctrlKey) return;
            event.preventDefault();
            searchRef.current?.focus();
        }
        window.addEventListener("keydown", onKey);
        return () => {
            clearInterval(tick);
            window.removeEventListener("keydown", onKey);
        };
    }, []);

    const change = (part: Partial<typeof NO_FILTERS>) => setFilters((current) => ({ ...current, ...part }));
    const isFiltered = Object.entries(NO_FILTERS).some(
        ([key, value]) => filters[key as keyof typeof filters] !== value,
    );

    const visible = pausedAt === undefined ? calls : calls.filter((call) => call.id <= pausedAt);
    const words = filters.query.toLowerCase().split(/\s+/).filter(Boolean);
    const maxAge = RANGES.find((range) => range.value === filters.range)!.ms;
    const shown = visible.filter((call) => {
        const text = [titleOf(call.tool), call.tool, call.target, call.detail, call.error, call.app]
            .join(" ")
            .toLowerCase();
        return (
            (filters.tool === "all" || call.tool === filters.tool) &&
            (filters.status === "all" || call.isError === (filters.status === "failed")) &&
            now.getTime() - call.createdAt.getTime() <= maxAge &&
            words.every((word) => text.includes(word))
        );
    });
    const groups = groupCalls(shown);
    if (order === "oldest") groups.reverse();

    const recent = calls.filter((call) => now.getTime() - call.createdAt.getTime() < DAY_MS);
    const failed = recent.filter((call) => call.isError).length;
    const tools = [...new Set(calls.map((call) => call.tool))].sort();
    const anyClosed = groups.some((group) => closed.has(group.key));
    const held = calls.length - visible.length;

    function toggle(key: number) {
        const next = new Set(closed);
        if (!next.delete(key)) next.add(key);
        setClosed(next);
    }

    return (
        <div className="space-y-6">
            <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                    <div className="relative min-w-48 flex-1">
                        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            ref={searchRef}
                            type="search"
                            value={filters.query}
                            onChange={(event) => change({ query: event.target.value })}
                            placeholder="Search files, searches, errors (press /)"
                            aria-label="Search activity"
                            className="pl-8"
                        />
                    </div>
                    <Button
                        variant={pausedAt === undefined ? "outline" : "default"}
                        aria-pressed={pausedAt !== undefined}
                        onClick={() => setPausedAt(pausedAt === undefined ? (calls[0]?.id ?? 0) : undefined)}
                    >
                        {pausedAt === undefined ? <Pause /> : <Play />}
                        {pausedAt === undefined ? "Pause" : held > 0 ? `Resume, ${held} new` : "Resume"}
                    </Button>
                    <Button
                        variant="outline"
                        disabled={groups.length === 0}
                        onClick={() => setClosed(new Set(anyClosed ? [] : groups.map((group) => group.key)))}
                    >
                        {anyClosed ? <ChevronsUpDown /> : <ChevronsDownUp />}
                        {anyClosed ? "Expand all" : "Collapse all"}
                    </Button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <Filter
                        label="Tool"
                        value={filters.tool}
                        onChange={(tool) => change({ tool })}
                        items={[
                            { value: "all", label: "All tools" },
                            ...tools.map((tool) => ({ value: tool, label: titleOf(tool) })),
                        ]}
                    />
                    <Filter
                        label="Status"
                        value={filters.status}
                        onChange={(status) => change({ status })}
                        items={STATUSES}
                    />
                    <Filter
                        label="Time range"
                        value={filters.range}
                        onChange={(range) => change({ range })}
                        items={RANGES}
                    />
                    <Filter label="Order" value={order} onChange={setOrder} items={ORDERS} />
                    {isFiltered && (
                        <Button variant="ghost" size="sm" onClick={() => setFilters(NO_FILTERS)}>
                            Clear filters
                        </Button>
                    )}
                    <p className="ml-auto text-xs text-muted-foreground">
                        {recent.length} {recent.length === 1 ? "call" : "calls"} in the last 24 hours
                        {failed > 0 && <span className="text-destructive"> · {failed} failed</span>}
                    </p>
                </div>
            </div>

            {groups.length === 0 ? (
                <p className="rounded-lg border border-dashed p-8 text-center">Nothing matches these filters.</p>
            ) : (
                <ol className="ml-1 space-y-5 border-l">
                    {groups.map((group, index) => {
                        const latest = group.calls.at(-1)!.createdAt;
                        const day = dayLabel(latest, now);
                        const previous = groups[index - 1]?.calls.at(-1)!.createdAt;
                        const isOpen = !closed.has(group.key);
                        const errors = group.calls.filter((call) => call.isError).length;

                        return (
                            <Fragment key={group.key}>
                                {(!previous || dayLabel(previous, now) !== day) && (
                                    <li className="pl-7 text-xs font-medium text-muted-foreground">{day}</li>
                                )}
                                <li className="relative pl-7">
                                    <Dot isError={errors > 0} className="top-2 -left-[5.5px] size-2.5" />
                                    <button
                                        type="button"
                                        aria-expanded={isOpen}
                                        onClick={() => toggle(group.key)}
                                        className="flex w-full items-start justify-between gap-4 rounded-md py-1 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                                    >
                                        <span className="min-w-0">
                                            <span className="flex items-center gap-1.5 text-sm font-medium">
                                                {summarize(group.calls)}
                                                {errors > 0 && (
                                                    <span className="font-normal text-destructive">
                                                        · {errors} failed
                                                    </span>
                                                )}
                                                <ChevronRight
                                                    className={cn(
                                                        "size-4 shrink-0 text-muted-foreground transition-transform",
                                                        isOpen && "rotate-90",
                                                    )}
                                                />
                                            </span>
                                            <span className="block truncate text-xs text-muted-foreground">
                                                {group.app}
                                            </span>
                                        </span>
                                        <span className="shrink-0 pt-0.5 text-xs text-muted-foreground tabular-nums">
                                            {formatTime(latest)}
                                        </span>
                                    </button>
                                    {isOpen && (
                                        <ol className="mt-3 mb-2 ml-1 space-y-4 border-l">
                                            {group.calls.map((call) => (
                                                <CallBlock
                                                    key={call.id}
                                                    call={call}
                                                    isOpenable={openable.has(call.target ?? "")}
                                                />
                                            ))}
                                        </ol>
                                    )}
                                </li>
                            </Fragment>
                        );
                    })}
                </ol>
            )}
        </div>
    );
}
