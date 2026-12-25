import { describe, expect, it } from "vite-plus/test";

import { frameAncestors, parseDomains } from "./embed";

describe("parseDomains", () => {
    it("splits on commas and new lines, and keeps only the site", () => {
        const typed = "www.Example.com, https://blog.example.com/posts/1\nlocalhost:4321,*.example.org www.example.com";
        expect(parseDomains(typed)).toEqual({
            domains: ["www.example.com", "https://blog.example.com", "localhost:4321", "*.example.org"],
            invalid: undefined,
        });
    });

    it("points out what isn't a website", () => {
        for (const bad of ["*", "example", "'self'", "a.com;script-src", "javascript:alert(1)", "*.com"]) {
            expect(parseDomains(bad).invalid).toBeDefined();
        }
    });
});

describe("frameAncestors", () => {
    it("lets nobody frame the page until a domain is added", () => {
        expect(frameAncestors([])).toBe("frame-ancestors 'none'");
    });

    it("lists the domains, and drops anything that could change the header", () => {
        expect(frameAncestors(["a.com", "b.com; default-src *", "https://c.com"])).toBe(
            "frame-ancestors a.com https://c.com",
        );
    });
});
