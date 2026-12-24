import { SpanStatusCode } from "@opentelemetry/api";
import type { ReadableSpan } from "@opentelemetry/sdk-trace";

// What we add to the SDK's span. It records the tool and the result, not who called or what about.
export const USER_ATTRIBUTE = "enduser.id";
export const CLIENT_ATTRIBUTE = "memory_harness.client.id";
export const TARGET_ATTRIBUTE = "memory_harness.target";

// The file or search a call is about, taken from its arguments. Never the file contents.
export function targetOf(args: Record<string, unknown> | undefined) {
    const named = [args?.path, args?.query, args?.folder, args?.project].find((value) => typeof value === "string");
    return named?.slice(0, 200);
}

// The Activity row for a span, or nothing when the span isn't a tool call worth showing.
export function rowFromSpan({ instrumentationScope, attributes, status, duration }: ReadableSpan) {
    if (instrumentationScope.name !== "@modelcontextprotocol/server") return;
    if (attributes["mcp.method.name"] !== "tools/call") return;

    const tool = attributes["gen_ai.tool.name"];
    const userId = attributes[USER_ATTRIBUTE];
    const clientId = attributes[CLIENT_ATTRIBUTE];
    if (typeof tool !== "string" || typeof userId !== "string" || typeof clientId !== "string") return;
    // A health check says nothing about what an app is doing.
    if (tool === "ping") return;

    const target = attributes[TARGET_ATTRIBUTE];
    const [seconds, nanoseconds] = duration;
    return {
        userId,
        clientId,
        // An unknown tool's name is whatever the client sent.
        tool: tool.slice(0, 100),
        target: typeof target === "string" ? target : null,
        // An unknown tool is answered with an error code but leaves the status unset.
        isError: status.code === SpanStatusCode.ERROR || "rpc.response.status_code" in attributes,
        durationMs: Math.round(seconds * 1000 + nanoseconds / 1e6),
    };
}
