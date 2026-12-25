import { SpanStatusCode } from "@opentelemetry/api";
import type { ReadableSpan } from "@opentelemetry/sdk-trace";

// What we add to the SDK's span. It records the tool and the result, not who called or what about.
export const USER_ATTRIBUTE = "enduser.id";
export const CLIENT_ATTRIBUTE = "memory_harness.client.id";
export const TARGET_ATTRIBUTE = "memory_harness.target";
export const DETAIL_ATTRIBUTE = "memory_harness.detail";
export const ERROR_ATTRIBUTE = "memory_harness.error";

const SKILL_URI = "skill://";

// The file or search a call is about, taken from its arguments. Never the file contents.
export function targetOf(args: Record<string, unknown> | undefined) {
    const named = [args?.path, args?.query, args?.folder, args?.project].find((value) => typeof value === "string");
    return named?.slice(0, 200);
}

// What a call did, in a few lines. Sizes, versions and paths only: never what is in a file.
export function detailOf(args: Record<string, unknown> | undefined, reply: unknown) {
    if (Array.isArray(reply)) {
        const paths = (reply as { path?: unknown; deletedAt?: unknown }[]).flatMap(({ path, deletedAt }) =>
            typeof path === "string" ? [deletedAt ? `${path} (deleted)` : path] : [],
        );
        const count = `${reply.length} ${reply.length === 1 ? "result" : "results"}`;
        return [count, ...paths].join("\n").slice(0, 1000);
    }
    const found = (reply ?? {}) as Record<string, unknown>;
    const content = [args?.content, found.content].find((value) => typeof value === "string");
    const facts = [
        content !== undefined && `${new TextEncoder().encode(content).length} bytes`,
        typeof found.version === "number" && `version ${found.version}`,
        found.isIndexed === false && "not added to search",
    ];
    return facts.filter(Boolean).join(", ") || undefined;
}

const textOf = (value: unknown) => (typeof value === "string" ? value : null);

// The Activity row for a span, or nothing when the span isn't a call worth showing: a tool call, or
// an app opening a skill.
export function rowFromSpan({ instrumentationScope, attributes, status, duration }: ReadableSpan) {
    if (instrumentationScope.name !== "@modelcontextprotocol/server") return;
    const method = attributes["mcp.method.name"];
    const uri = attributes["mcp.resource.uri"];
    const isSkillRead = method === "resources/read" && typeof uri === "string" && uri.startsWith(SKILL_URI);

    const tool = isSkillRead ? "skill_read" : method === "tools/call" ? attributes["gen_ai.tool.name"] : undefined;
    const userId = attributes[USER_ATTRIBUTE];
    const clientId = attributes[CLIENT_ATTRIBUTE];
    if (typeof tool !== "string" || typeof userId !== "string" || typeof clientId !== "string") return;
    // A health check says nothing about what an app is doing.
    if (tool === "ping") return;

    const [seconds, nanoseconds] = duration;
    return {
        userId,
        clientId,
        // An unknown tool's name is whatever the client sent.
        tool: tool.slice(0, 100),
        target: isSkillRead
            ? uri.slice(SKILL_URI.length, SKILL_URI.length + 200)
            : textOf(attributes[TARGET_ATTRIBUTE]),
        detail: textOf(attributes[DETAIL_ATTRIBUTE]),
        error: textOf(attributes[ERROR_ATTRIBUTE]) ?? status.message?.slice(0, 300) ?? null,
        // An unknown tool is answered with an error code but leaves the status unset.
        isError: status.code === SpanStatusCode.ERROR || "rpc.response.status_code" in attributes,
        durationMs: Math.round(seconds * 1000 + nanoseconds / 1e6),
    };
}
