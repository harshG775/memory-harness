import { z } from "zod";

// File extension -> MIME type. This is the only list to edit: the types and the path check both come from it.
// Code and config files are "text/plain", because the extension already says what they are.
// Text only, because content is a D1 text column. Add `charset=utf-8` when serving.
export const EXTENSION_MIME = {
    txt: "text/plain",
    md: "text/markdown",
    html: "text/html",
    csv: "text/csv",
    json: "application/json",
    svg: "image/svg+xml",
    jsx: "text/jsx",
    tsx: "text/tsx",
    mermaid: "application/vnd.mermaid",
    typ: "text/vnd.typst",
    css: "text/plain",
    js: "text/plain",
    ts: "text/plain",
    py: "text/plain",
    sql: "text/plain",
    xml: "text/plain",
    yaml: "text/plain",
    toml: "text/plain",
} as const;

export type ArtifactExtension = keyof typeof EXTENSION_MIME;
export type ArtifactMimeType = (typeof EXTENSION_MIME)[ArtifactExtension];
// Looser than PATTERN: TypeScript can't rule out capitals or extra folders.
export type ArtifactPath = `artifacts/${string}/${string}.${ArtifactExtension}`;

const SLUG = "[a-z0-9]+(-[a-z0-9]+)*";
const EXTENSIONS = Object.keys(EXTENSION_MIME);
const PATTERN = new RegExp(`^artifacts/${SLUG}/${SLUG}\\.(${EXTENSIONS.join("|")})$`);

export const isArtifactPath = (path: string): path is ArtifactPath => PATTERN.test(path);

export const mimeTypeOf = (path: ArtifactPath) =>
    EXTENSION_MIME[path.slice(path.lastIndexOf(".") + 1) as ArtifactExtension];

// For MCP input schemas. The message tells an AI client how to fix a bad path.
export const artifactPathSchema = z
    .string()
    .regex(
        PATTERN,
        `Use artifacts/<project>/<name>.<ext> in kebab-case. Extensions: ${EXTENSIONS.join(", ")}`,
    ) as z.ZodType<ArtifactPath, string>;

export const projectSchema = z.string().regex(new RegExp(`^${SLUG}$`), "Use the project name in kebab-case");
