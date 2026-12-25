import { z } from "zod";

// Memory type -> categories. This is the only list to edit: the types and the runtime check both come from it.
export const MEMORY_TREE = {
    semantic: ["you", "people", "topics", "areas"],
    episodic: ["sessions"],
    procedural: ["skills"],
} as const;

type Tree = typeof MEMORY_TREE;
export type MemoryType = keyof Tree;
export type MemoryCategory = Tree[MemoryType][number];
export type MemoryFolder = { [T in MemoryType]: `${T}/${Tree[T][number]}` }[MemoryType];
// Looser than PATTERN: TypeScript can't rule out capitals or extra folders in the file name.
export type MemoryPath = `${MemoryFolder}/${string}.md`;

export const MEMORY_FOLDERS = Object.entries(MEMORY_TREE).flatMap(([type, categories]) =>
    categories.map((category) => `${type}/${category}`),
) as MemoryFolder[];

// <type>/<category>/<kebab-case-name>.md, or a folder's _meta.md
const PATTERN = new RegExp(`^(${MEMORY_FOLDERS.join("|")})/(_meta|[a-z0-9]+(-[a-z0-9]+)*)\\.md$`);

export const isMemoryPath = (path: string): path is MemoryPath => PATTERN.test(path);

// The file name without ".md". There is no name column, so it can't disagree with the path.
export const nameOf = (path: MemoryPath) => path.slice(path.lastIndexOf("/") + 1, -".md".length);

// "My project!" -> "my-project". Empty if nothing usable is left.
export const toFileName = (title: string) =>
    title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

// For MCP input schemas and server functions. The message tells an AI client how to fix a bad path.
export const memoryPathSchema = z
    .string()
    .regex(PATTERN, `Use <folder>/<kebab-case-name>.md. Folders: ${MEMORY_FOLDERS.join(", ")}`) as z.ZodType<
    MemoryPath,
    string
>;
