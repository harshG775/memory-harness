import { z } from "zod";

// The browser checks these before uploading, so this file must stay free of server imports.
export const MAX_SKILL_FILE_BYTES = 1_000_000;
// The same as SKILL_LIMITS in the MCP SDK, which a test checks.
export const MAX_SKILL_FILES = 512;
export const MAX_SKILL_BYTES = 16 * 1024 * 1024;

export const MANIFEST = "SKILL.md";

// The Agent Skills rule for a skill's name, which is also its folder's name.
export const skillNameSchema = z
    .string()
    .max(64, "A skill name can be at most 64 characters.")
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "A skill name uses lowercase letters, numbers and single hyphens.");

// The server's own skill, served to every user. No upload can take its name.
export const BUILT_IN_SKILL = "memory-harness";

export const uploadNameSchema = skillNameSchema.refine(
    (name) => name !== BUILT_IN_SKILL,
    `${BUILT_IN_SKILL} is a built-in skill. Use another name.`,
);

// A file inside a skill. No "." or ".." segment, so it can't point outside the skill.
export const isSkillFile = (file: string) =>
    file.length <= 255 &&
    file.split("/").every((part) => /^[A-Za-z0-9._-]+$/.test(part) && part !== "." && part !== "..");

export const skillPath = (name: string, file: string) => `skills/${name}/${file}`;

const MIME: Record<string, string> = {
    md: "text/markdown",
    html: "text/html",
    css: "text/css",
    csv: "text/csv",
    js: "text/javascript",
    mjs: "text/javascript",
    json: "application/json",
    svg: "image/svg+xml",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    gif: "image/gif",
    webp: "image/webp",
    pdf: "application/pdf",
};

// Files that are valid UTF-8 are sent as text, whatever they are called. The rest go as bytes.
export function skillContent(file: string, bytes: Uint8Array) {
    const mimeType = MIME[file.slice(file.lastIndexOf(".") + 1).toLowerCase()];
    if (!bytes.includes(0)) {
        try {
            const text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
            return { text, mimeType: mimeType ?? "text/plain" };
        } catch {
            // Not UTF-8, so it is sent as bytes.
        }
    }
    return { bytes, mimeType: mimeType ?? "application/octet-stream" };
}
