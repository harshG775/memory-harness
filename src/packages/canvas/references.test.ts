import { describe, expect, it } from "vite-plus/test";

import { findReferences } from "./references";

const paths = new Set(["artifacts/app/home.html", "semantic/you/preferences.md"]);

describe("findReferences", () => {
    it("finds saved paths inside sentences and brackets", () => {
        const text = "See (artifacts/app/home.html) and semantic/you/preferences.md.";
        expect(findReferences(text, paths).map(({ from, to }) => text.slice(from, to))).toEqual([
            "artifacts/app/home.html",
            "semantic/you/preferences.md",
        ]);
    });

    it("leaves unknown paths and longer names alone", () => {
        expect(findReferences("artifacts/app/other.html artifacts/app/home.html.bak", paths)).toEqual([]);
    });
});
