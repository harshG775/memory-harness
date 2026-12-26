import { McpServer } from "@modelcontextprotocol/server";
import { SkillsExtension } from "@modelcontextprotocol/server/ext/skills";

import { MAX_MEMORY_BYTES } from "#/packages/memory/memory-store";
import { BUILT_IN_SKILL, MANIFEST } from "#/packages/skill/skill-path";
import { listSkillFiles, readManifests, readSkillFile } from "#/packages/skill/skill-store";
import { FOLDER_ABOUT, MEMORY_FOLDERS, type MemoryCategory } from "#/packages/memory/virtual-path";

import { registerArtifactTools } from "./artifact-tools";
import { recordDetails } from "./call-details";
import { registerMemoryTools } from "./memory-tools";
import { SERVER_NAME, SERVER_SHORT_NAME } from "./server-name";
import { createSkillSource, withBuiltInSkill, type SkillStore } from "./skills";

const FOLDER_LIST = MEMORY_FOLDERS.map((folder) => {
    const category = folder.slice(folder.indexOf("/") + 1) as MemoryCategory;
    return `- ${folder}: ${FOLDER_ABOUT[category]}`;
}).join("\n");

// Sent to AI clients when they connect. It's advice: anything that must hold is checked in the tools.
const INSTRUCTIONS = `Long-term memory about the user, kept across conversations.
This server is ${SERVER_NAME}. The user may call it "${SERVER_SHORT_NAME}".

## Memory
- Search before asking the user for context or creating a memory. Update an existing one rather than duplicating it.
- Save lasting facts, not routine chat. Each memory is at most ${MAX_MEMORY_BYTES} bytes.
- Start each memory with frontmatter \`schema: memory/v1\` and \`sources\` (each has \`platform\`, \`source_type\`, and \`source_id\` only if you were given one).
- semantic/ memories are current facts: \`## Memory Content\`, then optional \`## Context\`, \`## Evidence\`, \`## Notes\`.
- A session records one conversation at episodic/sessions/YYYY-MM-DD-topic.md: \`## Summary\`, then optional \`## Decisions\`, \`## Open Items\`, \`## Notes\`. Don't rewrite old sessions.
- When rewriting or merging, keep the content and the \`sources\` and \`artifacts\` entries.

Folders ("you" below means the user):
${FOLDER_LIST}

## Artifacts
- A file you make for the user (a page, document, diagram or code) is an artifact, not a memory: use artifact_write.

## Skills
- Skills are instructions from the user and this server. You can read them but not create or change them.
- Before writing or merging memories, or restoring something deleted, use the ${BUILT_IN_SKILL} skill (skill://${BUILT_IN_SKILL}/${MANIFEST}) if your app supports skills.`;

const skillsOf = (userId: string): SkillStore => ({
    manifests: (name) => readManifests(userId, name),
    files: (name) => listSkillFiles(userId, name),
    read: (path) => readSkillFile(userId, path),
});

export function createServer(userId: string) {
    // With a provider registered (telemetry.ts), the SDK records each call for the Activity page.
    const server = new McpServer(
        { name: SERVER_NAME, version: "1.0.0" },
        {
            openTelemetry: true,
            instructions: INSTRUCTIONS,
            extensions: [new SkillsExtension({ source: createSkillSource(withBuiltInSkill(skillsOf(userId))) })],
        },
    );

    recordDetails(server);

    server.registerTool(
        "ping",
        {
            title: "Ping",
            description: "Health check. Replies 'pong' when the MCP server is reachable.",
        },
        () => ({
            content: [{ type: "text", text: "pong" }],
        }),
    );

    registerMemoryTools(server, userId);
    registerArtifactTools(server, userId);

    return server;
}
