import { describe, expect, it } from "vite-plus/test";

import { withPolicy } from "./preview-policy";

describe("withPolicy", () => {
    it("keeps the doctype first", () => {
        expect(withPolicy("<!DOCTYPE html><p>hi</p>")).toMatch(/^<!DOCTYPE html><meta http-equiv/);
    });

    it("comes before any script in a page without a doctype", () => {
        const page = withPolicy("<script>fetch('/')</script>");
        expect(page.indexOf("Content-Security-Policy")).toBeLessThan(page.indexOf("<script>"));
    });

    it("blocks network calls", () => {
        expect(withPolicy("")).toContain("default-src 'none'");
        expect(withPolicy("")).not.toContain("connect-src");
    });
});
