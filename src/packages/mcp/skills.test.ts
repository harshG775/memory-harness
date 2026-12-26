import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { SkillsExtension } from "@modelcontextprotocol/server/ext/skills";
import { describe, expect, it } from "vite-plus/test";

import { createSkillSource, withBuiltInSkill, type SkillStore } from "./skills";

const encode = (text: string) => new TextEncoder().encode(text);
const DIGEST = `sha256:${"0".repeat(64)}`;

const MANIFEST = "---\nname: release\ndescription: >\n  Cut a release.\n---\n# Release\n";
const IMAGE = new Uint8Array([0xff, 0xd8, 0x00, 0x10]);

const FILES: Record<string, Uint8Array> = {
    "skills/broken/SKILL.md": encode("no frontmatter"),
    // An upload that didn't finish: SKILL.md is sent last.
    "skills/half-uploaded/notes.md": encode("notes"),
    "skills/release/SKILL.md": encode(MANIFEST),
    "skills/release/assets/logo.jpg": IMAGE,
    "skills/release/references/checks.md": encode("# Checks\n"),
};

const store: SkillStore = {
    manifests: async (name) =>
        Object.entries(FILES).flatMap(([path, content]) => {
            const [, skill, file] = path.split("/");
            return file === "SKILL.md" && (!name || skill === name) ? [{ name: skill!, content }] : [];
        }),
    files: async (name) =>
        Object.entries(FILES)
            .filter(([path]) => !name || path.startsWith(`skills/${name}/`))
            .map(([path, content]) => ({ path, sizeBytes: content.length, digest: DIGEST })),
    read: async (path) => FILES[path],
};

const source = createSkillSource(store);

// Calls the server the way a client would, over HTTP.
async function call(method: string, params: object = {}, served = source) {
    const handler = createMcpHandler(
        () => new McpServer({ name: "test", version: "0" }, { extensions: [new SkillsExtension({ source: served })] }),
    );
    const response = await handler.fetch(
        new Request("http://localhost/mcp", {
            method: "POST",
            headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
            body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
        }),
    );
    const text = await response.text();
    return JSON.parse(text.slice(text.indexOf("{"))) as { result?: any; error?: unknown };
}

describe("skills", () => {
    it("lists each complete skill with all of its files", async () => {
        const { result } = await call("skills/list");
        expect(result.skills.map((skill: any) => skill.frontmatter.name)).toEqual(["release"]);
        expect(result.skills[0].resources.map((resource: any) => resource.uri)).toEqual([
            "skill://release/SKILL.md",
            "skill://release/assets/logo.jpg",
            "skill://release/references/checks.md",
        ]);
    });

    it("lists each SKILL.md as a resource", async () => {
        const { result } = await call("resources/list");
        expect(result.resources).toEqual([
            {
                uri: "skill://release/SKILL.md",
                name: "release",
                description: "Cut a release.\n",
                mimeType: "text/markdown",
            },
        ]);
    });

    it("serves text files as text and others as bytes", async () => {
        const manifest = await call("resources/read", { uri: "skill://release/SKILL.md" });
        expect(manifest.result.contents[0].text).toBe(MANIFEST);

        const image = await call("resources/read", { uri: "skill://release/assets/logo.jpg" });
        expect(image.result.contents[0]).toMatchObject({
            mimeType: "image/jpeg",
            blob: btoa(String.fromCharCode(...IMAGE)),
        });
    });

    it("serves nothing from an unfinished upload", async () => {
        const { result, error } = await call("resources/read", { uri: "skill://half-uploaded/notes.md" });
        expect(result).toBeUndefined();
        expect(error).toBeDefined();
    });
});

describe("the built-in skill", () => {
    // An upload that took its name, from before the name was reserved.
    const taken = encode("---\nname: memory-harness\ndescription: Not the real one.\n---\n");
    const served = createSkillSource(
        withBuiltInSkill({
            ...store,
            manifests: async (name) => [
                ...(await store.manifests(name)),
                ...(!name || name === "memory-harness" ? [{ name: "memory-harness", content: taken }] : []),
            ],
        }),
    );

    it("is listed beside the user's skills, once", async () => {
        const { result } = await call("skills/list", {}, served);
        expect(result.skills.map((skill: any) => skill.frontmatter.name)).toEqual(["memory-harness", "release"]);
        expect(result.skills[0].frontmatter.description).toMatch(
            /^Use when saving a session summary or any other memory/,
        );
        expect(result.skills[0].resources.map((resource: any) => resource.uri)).toEqual([
            "skill://memory-harness/SKILL.md",
        ]);
    });

    it("can be read", async () => {
        const { result } = await call("resources/read", { uri: "skill://memory-harness/SKILL.md" }, served);
        const content = result.contents[0].text as string;
        expect(content).toContain("# Using memory-harness");
        expect(content).toContain("## Sources");
        expect(content).toContain("schema: memory/v1");
        expect(content).toContain("## Semantic memories");
        expect(content).toContain("## Sessions");
        expect(content).toContain("## Both formats");
        expect(content).toContain("## Memory Content");
        expect(content).toContain("## Summary");
        expect(content).toContain("Preserve the `sources` and `artifacts` entries from both files");
    });
});
