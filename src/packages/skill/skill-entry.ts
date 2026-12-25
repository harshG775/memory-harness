import { skillEntry } from "@modelcontextprotocol/server/ext/skills";

import { MANIFEST } from "./skill-path";

// Checks a SKILL.md and builds its MCP entry. Throws, saying why, if it isn't a valid skill:
// it needs `name` (the folder's name) and `description` in its frontmatter.
export function manifestEntry(name: string, manifest: Uint8Array) {
    return skillEntry(name, { [MANIFEST]: manifest });
}
