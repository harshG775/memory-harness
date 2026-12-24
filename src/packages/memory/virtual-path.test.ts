import { describe, expect, it } from "vite-plus/test";
import { z } from "zod";
import { isMemoryPath, memoryPathSchema, nameOf } from "./virtual-path";

describe("memory path", () => {
    it("accepts a known folder with a kebab-case name or _meta", () => {
        expect(isMemoryPath("semantic/you/preferences.md")).toBe(true);
        expect(isMemoryPath("episodic/sessions/_meta.md")).toBe(true);
        expect(memoryPathSchema.parse("procedural/skills/code-review.md")).toBe("procedural/skills/code-review.md");
    });

    it("rejects everything else", () => {
        for (const path of [
            "you/preferences.md", // no memory type
            "semantic/sessions/a.md", // category under the wrong type
            "semantic/areas/My Note.md",
            "semantic/areas/sub/a.md",
            "semantic/areas/a.txt",
            "semantic/areas/../you/a.md",
        ]) {
            expect(isMemoryPath(path), path).toBe(false);
        }
    });

    it("takes the name from the path", () => {
        expect(nameOf("semantic/areas/anchor.md")).toBe("anchor");
    });

    it("still converts to JSON Schema for MCP clients", () => {
        expect(z.toJSONSchema(memoryPathSchema, { io: "input" })).toMatchObject({ type: "string" });
    });
});
