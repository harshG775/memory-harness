import { describe, expect, it } from "vite-plus/test";

import { groupCalls, summarize } from "./activity-groups";

const call = (id: number, seconds: number, tool = "memory_read", app = "Claude") => ({
    id,
    app,
    tool,
    createdAt: new Date(seconds * 1000),
});

describe("activity groups", () => {
    it("puts calls close together from one app into one burst, in the order they happened", () => {
        const groups = groupCalls([call(4, 500), call(3, 100, "memory_read", "Codex"), call(2, 80), call(1, 0)]);
        expect(groups.map((group) => group.calls.map(({ id }) => id))).toEqual([[4], [3], [1, 2]]);
        expect(groups[2]!.key).toBe(1);
    });

    it("says what a burst did", () => {
        const calls = [call(1, 0, "memory_search"), call(2, 1), call(3, 2), call(4, 3, "mystery")];
        expect(summarize(calls)).toBe("Searched once, read 2 memories, called mystery");
    });
});
