import { and, eq, gte, like, lt, sql } from "drizzle-orm";

import { db } from "#/packages/db";
import { skillFile } from "#/packages/db/schema";

import { manifestEntry } from "./skill-entry";
import { MANIFEST, MAX_SKILL_BYTES, MAX_SKILL_FILE_BYTES, MAX_SKILL_FILES, skillPath } from "./skill-path";

// Every path that starts with "skills/<name>/" ("0" is the character after "/"). Not LIKE, because D1
// refuses a pattern over 50 bytes and a skill name can be longer than that.
const inSkill = (userId: string, name: string) =>
    and(eq(skillFile.userId, userId), gte(skillFile.path, `skills/${name}/`), lt(skillFile.path, `skills/${name}0`));

const atPath = (userId: string, path: string) => and(eq(skillFile.userId, userId), eq(skillFile.path, path));

// Every file, or one skill's, without content.
export function listSkillFiles(userId: string, name?: string) {
    return db
        .select({ path: skillFile.path, sizeBytes: skillFile.sizeBytes, digest: skillFile.digest })
        .from(skillFile)
        .where(name ? inSkill(userId, name) : eq(skillFile.userId, userId))
        .orderBy(skillFile.path);
}

// The SKILL.md of every skill, or of one. A skill exists only if it has one.
export async function readManifests(userId: string, name?: string) {
    const rows = await db
        .select({ path: skillFile.path, content: skillFile.content })
        .from(skillFile)
        .where(
            name
                ? atPath(userId, skillPath(name, MANIFEST))
                : and(eq(skillFile.userId, userId), like(skillFile.path, `skills/%/${MANIFEST}`)),
        )
        .orderBy(skillFile.path);
    // The pattern also matches a SKILL.md in a subfolder, which belongs to the skill around it.
    return rows.flatMap(({ path, content }) => {
        const [, skill, ...file] = path.split("/");
        return file.length === 1 ? [{ name: skill!, content }] : [];
    });
}

export async function readSkillFile(userId: string, path: string) {
    const [row] = await db.select({ content: skillFile.content }).from(skillFile).where(atPath(userId, path));
    return row?.content;
}

export async function deleteSkill(userId: string, name: string) {
    await db.delete(skillFile).where(inSkill(userId, name));
}

// Adds or replaces one file. The limits are checked here because an upload arrives file by file.
export async function putSkillFile(
    userId: string,
    { name, file, content }: { name: string; file: string; content: Uint8Array<ArrayBuffer> },
) {
    if (content.byteLength > MAX_SKILL_FILE_BYTES) {
        throw new Error(`${file} is over the limit of ${MAX_SKILL_FILE_BYTES} bytes.`);
    }
    if (file === MANIFEST) await manifestEntry(name, content);

    const path = skillPath(name, file);
    const [total] = await db
        .select({ files: sql<number>`count(*)`, bytes: sql<number>`coalesce(sum(${skillFile.sizeBytes}), 0)` })
        .from(skillFile)
        .where(and(inSkill(userId, name), sql`${skillFile.path} <> ${path}`));
    if (total!.files >= MAX_SKILL_FILES || total!.bytes + content.byteLength > MAX_SKILL_BYTES) {
        throw new Error(`A skill can have up to ${MAX_SKILL_FILES} files and ${MAX_SKILL_BYTES} bytes.`);
    }

    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", content));
    const digest = `sha256:${Array.from(hash, (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
    const values = { sizeBytes: content.byteLength, digest, content };
    await db
        .insert(skillFile)
        .values({ userId, path, ...values })
        .onConflictDoUpdate({ target: [skillFile.userId, skillFile.path], set: values });
}
