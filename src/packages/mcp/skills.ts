import { skillEntry, type Skill, type SkillSource } from "@modelcontextprotocol/server/ext/skills";

import { splitFrontmatter } from "#/packages/memory/frontmatter";
import { nameOf, type MemoryPath } from "#/packages/memory/virtual-path";

type SkillMemory = { path: MemoryPath; content: string };

// A skill needs a `name` matching its folder and a `description`. The name comes from the path,
// and a memory without a description is described by its first line.
export function toSkillMd({ path, content }: SkillMemory) {
    const { frontmatter, body } = splitFrontmatter(content);
    const lines = frontmatter.split(/\r?\n/).filter((line) => line && !line.startsWith("name:"));
    if (!lines.some((line) => line.startsWith("description:"))) {
        const firstLine = body
            .split("\n")
            .map((line) => line.replace(/^#+/, "").trim())
            .find(Boolean);
        lines.push(`description: ${JSON.stringify((firstLine ?? nameOf(path)).slice(0, 1024))}`);
    }
    return `---\n${[`name: ${nameOf(path)}`, ...lines].join("\n")}\n---\n${body}`;
}

// Serves the user's `procedural/skills` memories as MCP skills, one `SKILL.md` each.
// `load` runs per request, so an edit or a delete shows up at once.
export function createSkillSource(load: () => Promise<SkillMemory[]>): SkillSource {
    async function loadSkills() {
        const memories = (await load()).filter(({ path }) => nameOf(path) !== "_meta");
        const skills = await Promise.all(
            memories.map(async (memory) => {
                const text = toSkillMd(memory);
                try {
                    return { entry: await skillEntry(nameOf(memory.path), { "SKILL.md": text }), text };
                } catch (error) {
                    // One broken file (bad YAML, a name over 64 characters) must not hide the rest.
                    console.warn(`[skills] skipped ${memory.path}:`, error);
                    return undefined;
                }
            }),
        );
        return skills.filter((skill) => skill !== undefined);
    }

    const find = async (uri: string) => (await loadSkills()).find(({ entry }) => entry.uri === uri);

    return {
        list: async () => ({ skills: (await loadSkills()).map(({ entry }): Skill => entry) }),
        get: async (uri) => (await find(uri))?.entry,
        read: async (uri) => {
            const skill = await find(uri);
            return skill && { text: skill.text, mimeType: "text/markdown" };
        },
    };
}
