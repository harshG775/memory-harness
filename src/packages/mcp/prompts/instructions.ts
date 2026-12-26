import { FOLDER_ABOUT, MEMORY_FOLDERS, type MemoryCategory } from "#/packages/memory/virtual-path";
import { BUILT_IN_SKILL, MANIFEST } from "#/packages/skill/skill-path";

import { SERVER_NAME, SERVER_SHORT_NAME } from "../server-name";
import template from "./instructions.md?raw";

const folders = MEMORY_FOLDERS.map((folder) => {
    const category = folder.slice(folder.indexOf("/") + 1) as MemoryCategory;
    return `- ${folder}: ${FOLDER_ABOUT[category]}`;
}).join("\n");

// The text of instructions.md with its {{placeholders}} filled in.
export function buildInstructions(maxMemoryBytes: number) {
    const values: Record<string, string> = {
        server_name: SERVER_NAME,
        short_name: SERVER_SHORT_NAME,
        max_bytes: String(maxMemoryBytes),
        folders,
        skill: BUILT_IN_SKILL,
        manifest: MANIFEST,
    };
    // A Windows checkout ends lines with CRLF, which would count against the client's length limit.
    const text = template.replace(/\r\n/g, "\n").trim();
    return text.replace(/\{\{(\w+)\}\}/g, (placeholder, name: string) => {
        const value = values[name];
        if (value === undefined) throw new Error(`instructions.md has an unknown placeholder: ${placeholder}`);
        return value;
    });
}
