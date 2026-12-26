// How the Activity page arranges calls. Runs in the browser, so nothing from the server.

// Calls from one app closer together than this read as one piece of work.
export const GROUP_GAP_MS = 90_000;

type Call = { id: number; app: string; tool: string; createdAt: Date };

// Splits calls (newest first) into bursts, newest burst first, each in the order things happened.
export function groupCalls<T extends Call>(calls: T[]) {
    const groups: { key: number; app: string; calls: T[] }[] = [];
    for (const call of calls) {
        const group = groups.at(-1);
        const earliest = group?.calls[0];
        if (
            earliest &&
            group.app === call.app &&
            earliest.createdAt.getTime() - call.createdAt.getTime() <= GROUP_GAP_MS
        ) {
            group.calls.unshift(call);
            group.key = call.id;
        } else {
            groups.push({ key: call.id, app: call.app, calls: [call] });
        }
    }
    return groups;
}

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const memories = (n: number) => count(n, "memory", "memories");
const artifacts = (n: number) => count(n, "artifact");

// Each tool's name on the page, and how a burst of its calls reads.
const TOOLS: Record<string, { title: string; did: (n: number) => string }> = {
    memory_write: { title: "Write memory", did: (n) => `saved ${memories(n)}` },
    memory_patch: { title: "Edit memory", did: (n) => `edited ${memories(n)}` },
    memory_read: { title: "Read memory", did: (n) => `read ${memories(n)}` },
    memory_search: { title: "Search memory", did: (n) => (n === 1 ? "searched once" : `searched ${n} times`) },
    memory_list: { title: "List memories", did: () => "listed memories" },
    memory_delete: { title: "Delete memory", did: (n) => `deleted ${memories(n)}` },
    memory_restore: { title: "Restore memory", did: (n) => `restored ${memories(n)}` },
    artifact_write: { title: "Write artifact", did: (n) => `saved ${artifacts(n)}` },
    artifact_read: { title: "Read artifact", did: (n) => `read ${artifacts(n)}` },
    artifact_list: { title: "List artifacts", did: () => "listed artifacts" },
    artifact_delete: { title: "Delete artifact", did: (n) => `deleted ${artifacts(n)}` },
    artifact_restore: { title: "Restore artifact", did: (n) => `restored ${artifacts(n)}` },
    skill_read: { title: "Read skill", did: (n) => `read ${count(n, "skill file")}` },
};

export const titleOf = (tool: string) => TOOLS[tool]?.title ?? tool;

// "Searched once, read 2 memories"
export function summarize(calls: { tool: string }[]) {
    const totals = new Map<string, number>();
    for (const { tool } of calls) totals.set(tool, (totals.get(tool) ?? 0) + 1);
    const text = [...totals].map(([tool, n]) => TOOLS[tool]?.did(n) ?? `called ${tool}`).join(", ");
    return text.charAt(0).toUpperCase() + text.slice(1);
}

export function dayLabel(date: Date, now: Date) {
    const day = date.toDateString();
    if (day === now.toDateString()) return "Today";
    if (day === new Date(now.getTime() - 24 * 60 * 60_000).toDateString()) return "Yesterday";
    return date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}
