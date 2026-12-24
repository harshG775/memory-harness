import { describe, expect, it } from "vite-plus/test";

import { splitFrontmatter } from "./frontmatter";

describe("splitFrontmatter", () => {
    it("separates the block at the top from the rest", () => {
        expect(splitFrontmatter("---\nname: a\ntags: b\n---\n# Title\n")).toEqual({
            frontmatter: "name: a\ntags: b",
            body: "# Title\n",
        });
        expect(splitFrontmatter("---\r\nname: a\r\n---\r\nText")).toEqual({ frontmatter: "name: a", body: "Text" });
    });

    it("leaves a file without one as it is", () => {
        for (const content of ["# Title", "---\nnever closed", "Text\n\n---\n\nMore\n\n---\n"]) {
            expect(splitFrontmatter(content)).toEqual({ frontmatter: "", body: content });
        }
    });
});
