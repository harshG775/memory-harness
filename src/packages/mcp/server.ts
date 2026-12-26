import { McpServer } from "@modelcontextprotocol/server";
import { SkillsExtension } from "@modelcontextprotocol/server/ext/skills";

import { MAX_MEMORY_BYTES } from "#/packages/memory/memory-store";
import { listSkillFiles, readManifests, readSkillFile } from "#/packages/skill/skill-store";

import { registerArtifactTools } from "./artifact-tools";
import { recordDetails } from "./call-details";
import { registerMemoryTools } from "./memory-tools";
import { buildInstructions } from "./prompts/instructions";
import { TOOL_TEXT } from "./prompts/tools";
import { SERVER_NAME } from "./server-name";
import { createSkillSource, withBuiltInSkill, type SkillStore } from "./skills";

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
            // Advice only: anything that must hold is checked in the tools.
            instructions: buildInstructions(MAX_MEMORY_BYTES),
            extensions: [new SkillsExtension({ source: createSkillSource(withBuiltInSkill(skillsOf(userId))) })],
        },
    );

    recordDetails(server);

    server.registerTool("ping", TOOL_TEXT.ping, () => ({
        content: [{ type: "text", text: "pong" }],
    }));

    registerMemoryTools(server, userId);
    registerArtifactTools(server, userId);

    return server;
}
