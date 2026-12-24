import { createFileRoute, getRouteApi, Link } from "@tanstack/react-router";
import { Activity as ActivityIcon, Eye, List, PenLine, RotateCcw, Search, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "#/components/ui/empty";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "#/components/ui/item";
import type { Activity } from "#/packages/activity/activity-store";
import { listRecentActivity } from "#/packages/activity/activity.functions";
import { isArtifactPath } from "#/packages/artifact/artifact-path";
import { isMemoryPath } from "#/packages/memory/virtual-path";

export const Route = createFileRoute("/_authed/dashboard/activity")({
    loader: () => listRecentActivity(),
    component: ActivityPage,
});

const dashboard = getRouteApi("/_authed/dashboard");

// Tool names end in what they do, such as `memory_write`.
const ACTION_ICONS = {
    write: PenLine,
    read: Eye,
    search: Search,
    list: List,
    delete: Trash2,
    restore: RotateCcw,
};

const STATUS = { connecting: "Connecting...", live: "Live", closed: "Disconnected. Reload the page." };

// The loaded calls plus the ones that arrive while the page is open.
function useLiveActivity(loaded: Activity[]) {
    const [arrived, setArrived] = useState<Activity[]>([]);
    const [status, setStatus] = useState<keyof typeof STATUS>("connecting");
    const lastId = useRef(loaded[0]?.id ?? 0);

    useEffect(() => {
        let source: EventSource | undefined;
        let lost: ReturnType<typeof setTimeout> | undefined;

        function connect() {
            source = new EventSource(`/api/activity?after=${lastId.current}`);
            source.onopen = () => {
                clearTimeout(lost);
                setStatus("live");
            };
            source.onmessage = ({ data }) => {
                const call = JSON.parse(data) as Activity;
                lastId.current = call.id;
                setArrived((calls) => [{ ...call, createdAt: new Date(call.createdAt) }, ...calls].slice(0, 100));
            };
            source.onerror = () => {
                clearTimeout(lost);
                // The server ends each stream on purpose, so only a reconnect that takes long is worth showing.
                if (source?.readyState === EventSource.CLOSED) setStatus("closed");
                else lost = setTimeout(() => setStatus("connecting"), 5000);
            };
        }

        function disconnect() {
            clearTimeout(lost);
            source?.close();
        }

        // A hidden tab stops asking, and catches up when it is shown again.
        function onVisibilityChange() {
            disconnect();
            if (!document.hidden) connect();
        }

        onVisibilityChange();
        document.addEventListener("visibilitychange", onVisibilityChange);
        return () => {
            document.removeEventListener("visibilitychange", onVisibilityChange);
            disconnect();
        };
    }, []);

    const byId = new Map([...loaded, ...arrived].map((call) => [call.id, call]));
    return { calls: [...byId.values()].sort((a, b) => b.id - a.id).slice(0, 100), arrived, status };
}

// The files that can be opened. Calls that arrived after the dashboard loaded its lists change them.
function liveFiles(saved: { path: string; deletedAt: Date | null }[], arrived: Activity[]) {
    const live = new Set(saved.filter(({ deletedAt }) => !deletedAt).map(({ path }) => path));
    for (const { tool, target, isError } of [...arrived].reverse()) {
        if (isError || !target || !(isMemoryPath(target) || isArtifactPath(target))) continue;
        if (tool.endsWith("_delete")) live.delete(target);
        else live.add(target);
    }
    return live;
}

function ActivityPage() {
    const { calls, arrived, status } = useLiveActivity(Route.useLoaderData());
    const { memories, artifacts } = dashboard.useLoaderData();
    const openable = liveFiles([...memories, ...artifacts], arrived);

    return (
        <div className="space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p>Recent calls from your connected apps, kept for 7 days.</p>
                <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span
                        aria-hidden
                        className={`size-2 rounded-full ${status === "live" ? "bg-procedural" : "bg-muted-foreground"}`}
                    />
                    {STATUS[status]}
                </p>
            </div>
            {calls.length === 0 ? (
                <Empty className="border">
                    <EmptyHeader>
                        <EmptyMedia variant="icon">
                            <ActivityIcon />
                        </EmptyMedia>
                        <EmptyTitle>No activity yet.</EmptyTitle>
                        <EmptyDescription>
                            Ask a connected app to save or search a memory. It shows up here as it happens.
                        </EmptyDescription>
                    </EmptyHeader>
                </Empty>
            ) : (
                <ul className="divide-y rounded-lg border">
                    {calls.map((call) => {
                        const action = call.tool.slice(call.tool.lastIndexOf("_") + 1);
                        const Icon = ACTION_ICONS[action as keyof typeof ACTION_ICONS] ?? ActivityIcon;
                        return (
                            <li key={call.id}>
                                <Item size="sm" className="rounded-none border-0">
                                    <ItemMedia variant="icon" className="text-muted-foreground">
                                        <Icon />
                                    </ItemMedia>
                                    <ItemContent className="min-w-0">
                                        <ItemTitle className="line-clamp-none flex-wrap font-mono">
                                            {call.tool}
                                            {call.isError && (
                                                <span className="ml-2 font-sans text-destructive">Failed</span>
                                            )}
                                        </ItemTitle>
                                        {call.target &&
                                            (openable.has(call.target) ? (
                                                <Link
                                                    to="/dashboard/files/$"
                                                    params={{ _splat: call.target }}
                                                    className="font-mono break-all underline underline-offset-4"
                                                >
                                                    {call.target}
                                                </Link>
                                            ) : (
                                                <p className="font-mono break-all">{call.target}</p>
                                            ))}
                                        <ItemDescription className="line-clamp-none">
                                            {call.app}, {call.createdAt.toISOString().slice(0, 19).replace("T", " ")}{" "}
                                            UTC, took {call.durationMs} ms
                                        </ItemDescription>
                                    </ItemContent>
                                </Item>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
