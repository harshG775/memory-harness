import { describe, expect, it } from "vite-plus/test";

import { closeMatches, descriptionOf, previewOf, replaceOnce } from "./text";

const withFrontmatter = (lines: string, body = "## Memory Content\n\nLikes tea.") => `---\n${lines}\n---\n\n${body}`;

describe("descriptionOf", () => {
    it("reads one line of the frontmatter, quoted or not", () => {
        expect(descriptionOf(withFrontmatter("description: Drinks"))).toBe("Drinks");
        expect(descriptionOf(withFrontmatter('description: "Drinks: tea"'))).toBe("Drinks: tea");
    });

    it("finds none in the body, a nested key or a multi-line value", () => {
        expect(descriptionOf("description: Drinks")).toBeUndefined();
        expect(descriptionOf(withFrontmatter("sources:\n  description: no"))).toBeUndefined();
        expect(descriptionOf(withFrontmatter("description: >\n  long"))).toBeUndefined();
    });
});

describe("previewOf", () => {
    it("prefers the description", () => {
        expect(previewOf(withFrontmatter("description: Drinks"))).toBe("Drinks");
    });

    it("otherwise starts the text, without the heading every memory has", () => {
        expect(previewOf(withFrontmatter("schema: memory/v1"))).toBe("Likes tea.");
        expect(previewOf("## Summary\n\nTalked.")).toBe("Talked.");
        expect(previewOf("a".repeat(500))).toHaveLength(200);
    });
});

describe("replaceOnce", () => {
    it("replaces the one match, taking the new text literally", () => {
        expect(replaceOnce("a b c", "b", "$& $1")).toBe("a $& $1 c");
        expect(replaceOnce("a b c", " b", "")).toBe("a c");
    });

    it("refuses text that is missing or repeated, without quoting it", () => {
        expect(() => replaceOnce("secret", "other", "x")).toThrow("old_text is not in this memory");
        expect(() => replaceOnce("secret secret", "secret", "x")).toThrow("more than once");
        expect(() => replaceOnce("aaa", "aa", "x")).toThrow("more than once");
    });
});

describe("closeMatches", () => {
    const paths = (results: { path: string; score: number; deletedAt?: string }[]) =>
        closeMatches(results).map(({ path }) => path);

    it("drops results far below the best", () => {
        const results = [
            { path: "a", score: 0.69 },
            { path: "b", score: 0.59 },
            { path: "c", score: 0.55 },
        ];
        expect(paths(results)).toEqual(["a", "b"]);
    });

    it("lets only a current memory set the bar", () => {
        const deleted = { path: "old", score: 0.9, deletedAt: "2026-01-01" };
        expect(paths([deleted, { path: "a", score: 0.5 }])).toEqual(["old", "a"]);
        expect(paths([deleted])).toEqual(["old"]);
        expect(paths([])).toEqual([]);
    });
});
