import { describe, expect, it } from "vite-plus/test";
import { z } from "zod";
import { artifactPathSchema, isArtifactPath, mimeTypeOf } from "./artifact-path";

describe("artifact path", () => {
    it("accepts a project and a kebab-case name with a known extension", () => {
        expect(isArtifactPath("artifacts/my-app/home.html")).toBe(true);
        expect(artifactPathSchema.parse("artifacts/notes/flow-2.mermaid")).toBe("artifacts/notes/flow-2.mermaid");
    });

    it("rejects everything else", () => {
        for (const path of [
            "my-app/home.html", // no artifacts/ prefix
            "artifacts/home.html", // no project
            "artifacts/my-app/sub/home.html",
            "artifacts/my-app/../home.html",
            "artifacts/My App/home.html",
            "artifacts/my-app/photo.png", // binary
            "artifacts/my-app/home",
        ]) {
            expect(isArtifactPath(path), path).toBe(false);
        }
    });

    it("takes the MIME type from the extension", () => {
        expect(mimeTypeOf("artifacts/a/b.md")).toBe("text/markdown");
        expect(mimeTypeOf("artifacts/a/b.typ")).toBe("text/vnd.typst");
        expect(mimeTypeOf("artifacts/a/b.py")).toBe("text/plain");
    });

    it("still converts to JSON Schema for MCP clients", () => {
        expect(z.toJSONSchema(artifactPathSchema, { io: "input" })).toMatchObject({ type: "string" });
    });
});
