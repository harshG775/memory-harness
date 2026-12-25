import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { SkillsExtension } from "@modelcontextprotocol/server/ext/skills";
import { describe, expect, it } from "vite-plus/test";

import { createSkillSource, toSkillMd } from "./skills";

const source = createSkillSource(async () => [
    { path: "procedural/skills/release.md", content: "# Cut a release\n\n1. Tag it.\n" },
    {
        path: "procedural/skills/review.md",
        content: "---\nname: other\ndescription: >\n  Review a change.\n---\nRead it.",
    },
    { path: "procedural/skills/broken.md", content: "---\ndescription: [\n---\n" },
    { path: "procedural/skills/_meta.md", content: "About this folder" },
]);

// Calls the server the way a client would, over HTTP.
async function call(method: string, params: object = {}) {
    const handler = createMcpHandler(
        () => new McpServer({ name: "test", version: "0" }, { extensions: [new SkillsExtension({ source })] }),
    );
    const response = await handler.fetch(
        new Request("http://localhost/mcp", {
            method: "POST",
            headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
            body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
        }),
    );
    const text = await response.text();
    return JSON.parse(text.slice(text.indexOf("{"))) as { result: any };
}

describe("skills", () => {
    it("lists each readable skill, named after its file", async () => {
        const { result } = await call("skills/list");
        expect(result.skills.map((skill: any) => skill.frontmatter)).toMatchObject([
            { name: "release", description: "Cut a release" },
            { name: "review", description: "Review a change.\n" },
        ]);
    });

    it("serves the SKILL.md of a listed skill", async () => {
        const { result } = await call("resources/read", { uri: "skill://release/SKILL.md" });
        expect(result.contents[0].text).toBe(
            toSkillMd({ path: "procedural/skills/release.md", content: "# Cut a release\n\n1. Tag it.\n" }),
        );
    });
});
