import { describe, expect, it } from "vite-plus/test";

import { toTree } from "./file-tree";

describe("a skill's file tree", () => {
    it("nests folders, and lists them before files", () => {
        expect(toTree(["SKILL.md", "refs/b.md", "refs/themes/a.css"])).toEqual([
            {
                name: "refs",
                path: "refs",
                entries: [
                    { name: "themes", path: "refs/themes", entries: [{ name: "a.css", path: "refs/themes/a.css" }] },
                    { name: "b.md", path: "refs/b.md" },
                ],
            },
            { name: "SKILL.md", path: "SKILL.md" },
        ]);
    });
});
