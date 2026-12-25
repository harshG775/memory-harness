import { describe, expect, it } from "vite-plus/test";
import { z } from "zod";
import { isMemoryPath, memoryPathSchema, nameOf, toFileName } from "./virtual-path";

describe("memory path", () => {
    it("accepts a known folder with a kebab-case name or _meta", () => {
        expect(isMemoryPath("semantic/you/preferences.md")).toBe(true);
        expect(isMemoryPath("episodic/sessions/_meta.md")).toBe(true);
        expect(memoryPathSchema.parse("semantic/topics/code-review.md")).toBe("semantic/topics/code-review.md");
    });

    it("rejects everything else", () => {
        for (const path of [
            "you/preferences.md", // no memory type
            "semantic/sessions/a.md", // category under the wrong type
            "semantic/areas/My Note.md",
            "semantic/areas/sub/a.md",
            "semantic/areas/a.txt",
            "procedural/skills/a.md", // skills have their own storage
            "semantic/areas/../you/a.md",
        ]) {
            expect(isMemoryPath(path), path).toBe(false);
        }
    });

    it("takes the name from the path", () => {
        expect(nameOf("semantic/areas/anchor.md")).toBe("anchor");
    });

    it("makes a file name from a typed title", () => {
        expect(toFileName("  My Project (v2)! ")).toBe("my-project-v2");
        expect(toFileName("!!!")).toBe("");
        expect(isMemoryPath(`semantic/areas/${toFileName("A -- b")}.md`)).toBe(true);
    });

    it("still converts to JSON Schema for MCP clients", () => {
        expect(z.toJSONSchema(memoryPathSchema, { io: "input" })).toMatchObject({ type: "string" });
    });
});
