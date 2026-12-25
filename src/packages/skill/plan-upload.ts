import { splitFrontmatter } from "#/packages/memory/frontmatter";

import {
    isSkillFile,
    MANIFEST,
    MAX_SKILL_BYTES,
    MAX_SKILL_FILE_BYTES,
    MAX_SKILL_FILES,
    uploadNameSchema,
} from "./skill-path";

// Folders and files that are never part of a skill.
export const SKIPPED = new Set([".git", "node_modules", ".DS_Store", "__MACOSX"]);

// A file the user picked, with its path inside the folder or archive it came from.
export type Picked = { path: string; content: Blob };

export type SkillPlan = {
    name: string;
    manifest: Blob;
    others: { file: string; content: Blob }[];
    sizeBytes: number;
};

// The text of a SKILL.md made from the create page's fields. JSON quoting is valid YAML.
export const skillMd = (name: string, description: string, body: string) =>
    `---\nname: ${name}\ndescription: ${JSON.stringify(description)}\n---\n\n${body}`;

async function planSkill(root: string, picked: Picked[]): Promise<SkillPlan> {
    const files = picked.map(({ path, content }) => ({ file: path.slice(root.length), content }));
    const manifest = files.find(({ file }) => file === MANIFEST)!.content;

    // The skill is named by its SKILL.md, so a single file or a renamed folder works too.
    const { frontmatter } = splitFrontmatter(await manifest.text());
    const written = /^name:[ \t]*["']?([^"'\r\n#]*)/m.exec(frontmatter)?.[1]?.trim();
    if (!written) throw new Error(`A ${MANIFEST} has no name. It needs "name" and "description" in its frontmatter.`);
    const name = uploadNameSchema.safeParse(written);
    if (!name.success) throw new Error(`${written}: ${name.error.issues[0]!.message}`);

    for (const { file, content } of files) {
        if (!isSkillFile(file)) {
            throw new Error(
                `${name.data}/${file}: file names can use letters, numbers, dots, hyphens and underscores.`,
            );
        }
        if (content.size > MAX_SKILL_FILE_BYTES) {
            throw new Error(`${name.data}/${file} is over the limit of ${MAX_SKILL_FILE_BYTES} bytes.`);
        }
    }
    const sizeBytes = files.reduce((total, { content }) => total + content.size, 0);
    if (files.length > MAX_SKILL_FILES || sizeBytes > MAX_SKILL_BYTES) {
        throw new Error(`${name.data}: a skill can have up to ${MAX_SKILL_FILES} files and ${MAX_SKILL_BYTES} bytes.`);
    }

    return { name: name.data, manifest, others: files.filter(({ file }) => file !== MANIFEST), sizeBytes };
}

// Splits what was picked into skills: each outermost folder holding a SKILL.md is one. Everything is
// checked before anything is sent, so a bad pick doesn't replace a good skill.
export async function planSkills(picked: Picked[]) {
    const kept = picked.filter(({ path }) => !path.split("/").some((part) => SKIPPED.has(part)));
    const roots = kept
        .filter(({ path }) => path === MANIFEST || path.endsWith(`/${MANIFEST}`))
        .map(({ path }) => path.slice(0, -MANIFEST.length))
        .sort((a, b) => a.length - b.length);
    // A SKILL.md inside another skill is one of that skill's files.
    const outer = roots.filter((root, index) => !roots.slice(0, index).some((other) => root.startsWith(other)));
    if (outer.length === 0) {
        throw new Error(`No ${MANIFEST} found. Pick a skill's own folder (not a shortcut to it) or its archive.`);
    }

    return Promise.all(
        outer.map((root) =>
            planSkill(
                root,
                kept.filter(({ path }) => path.startsWith(root)),
            ),
        ),
    );
}
