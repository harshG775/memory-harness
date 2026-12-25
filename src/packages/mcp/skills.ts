import type { Skill, SkillSource } from "@modelcontextprotocol/server/ext/skills";

import { manifestEntry } from "#/packages/skill/skill-entry";
import { isSkillFile, MANIFEST, skillContent, skillPath } from "#/packages/skill/skill-path";

// What the source reads from, already limited to one user. See packages/skill/skill-store.ts.
export type SkillStore = {
    manifests(name?: string): Promise<{ name: string; content: Uint8Array }[]>;
    files(name?: string): Promise<{ path: string; sizeBytes: number; digest: string }[]>;
    read(path: string): Promise<Uint8Array | undefined>;
};

const URI = /^skill:\/\/([a-z0-9-]+)\/(.+)$/;

// Serves the user's uploaded skills as MCP skills. The store is read per request, so an upload or a
// delete shows up at once.
export function createSkillSource(store: SkillStore): SkillSource {
    // Only the SKILL.md files are read. The other files are described from what was saved about them.
    async function loadSkills(name?: string): Promise<Skill[]> {
        const [manifests, files] = await Promise.all([store.manifests(name), store.files(name)]);
        const skills = await Promise.all(
            manifests.map(async (manifest) => {
                try {
                    const entry = await manifestEntry(manifest.name, manifest.content);
                    const folder = skillPath(manifest.name, "");
                    return {
                        ...entry,
                        resources: files
                            .filter(({ path }) => path.startsWith(folder))
                            .map(({ path, sizeBytes, digest }) => ({
                                uri: `skill://${manifest.name}/${path.slice(folder.length)}`,
                                digest,
                                size: sizeBytes,
                            })),
                    };
                } catch (error) {
                    // One broken skill must not hide the rest.
                    console.warn(`[skills] skipped ${manifest.name}:`, error);
                    return undefined;
                }
            }),
        );
        return skills.filter((skill) => skill !== undefined);
    }

    return {
        list: async () => ({ skills: await loadSkills() }),
        get: async (uri) => {
            const [, name, file] = URI.exec(uri) ?? [];
            if (!name || file !== MANIFEST) return undefined;
            return (await loadSkills(name))[0];
        },
        read: async (uri) => {
            const [, name, file] = URI.exec(uri) ?? [];
            if (!name || !file || !isSkillFile(file)) return undefined;
            // Without a SKILL.md an upload hasn't finished, so none of its files are served.
            if ((await store.manifests(name)).length === 0) return undefined;
            const bytes = await store.read(skillPath(name, file));
            return bytes && skillContent(file, bytes);
        },
    };
}
