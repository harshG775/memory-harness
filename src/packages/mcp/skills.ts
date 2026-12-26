import type { Skill, SkillSource } from "@modelcontextprotocol/server/ext/skills";

import { manifestEntry } from "#/packages/skill/skill-entry";
import { BUILT_IN_SKILL, isSkillFile, MANIFEST, skillContent, skillPath } from "#/packages/skill/skill-path";

import builtInManifest from "./prompts/skills/memory-harness/SKILL.md?raw";

// What the source reads from, already limited to one user. See packages/skill/skill-store.ts.
export type SkillStore = {
    manifests(name?: string): Promise<{ name: string; content: Uint8Array }[]>;
    files(name?: string): Promise<{ path: string; sizeBytes: number; digest: string }[]>;
    read(path: string): Promise<Uint8Array | undefined>;
};

// Adds the server's own skill to a user's. An uploaded skill of the same name is left out.
export function withBuiltInSkill(store: SkillStore): SkillStore {
    const content = new TextEncoder().encode(builtInManifest);
    const folder = skillPath(BUILT_IN_SKILL, "");
    const manifestPath = skillPath(BUILT_IN_SKILL, MANIFEST);
    const isWanted = (name?: string) => !name || name === BUILT_IN_SKILL;

    async function describe() {
        const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", content));
        const digest = `sha256:${Array.from(hash, (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
        return { path: manifestPath, sizeBytes: content.length, digest };
    }

    return {
        manifests: async (name) => [
            ...(isWanted(name) ? [{ name: BUILT_IN_SKILL, content }] : []),
            ...(await store.manifests(name)).filter((manifest) => manifest.name !== BUILT_IN_SKILL),
        ],
        files: async (name) => [
            ...(isWanted(name) ? [await describe()] : []),
            ...(await store.files(name)).filter(({ path }) => !path.startsWith(folder)),
        ],
        read: async (path) => {
            if (!path.startsWith(folder)) return store.read(path);
            return path === manifestPath ? content : undefined;
        },
    };
}

const URI = /^skill:\/\/([a-z0-9-]+)\/(.+)$/;

// Serves a store's skills as MCP skills. The store is read per request, so an upload or a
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
        // Lists each SKILL.md in resources/list, for apps without skills support.
        listResources: async () =>
            (await loadSkills()).map(({ uri, frontmatter }) => ({
                uri,
                name: frontmatter.name,
                description: frontmatter.description,
                mimeType: "text/markdown",
            })),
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
