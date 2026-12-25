import type { CallToolResult, McpServer } from "@modelcontextprotocol/server";
import { trace } from "@opentelemetry/api";

import { DETAIL_ATTRIBUTE, detailOf, ERROR_ATTRIBUTE, TARGET_ATTRIBUTE, targetOf } from "#/packages/activity/span-row";

// Every tool answers with JSON, except ping.
function parsed(text: string): unknown {
    try {
        return JSON.parse(text);
    } catch {
        return undefined;
    }
}

// The SDK records each call but not its arguments or result, so the Activity page's details are added here.
export function recordDetails(server: McpServer) {
    server.server.use("tools/call", async (request, ctx, next) => {
        const span = trace.getActiveSpan();
        const args = request.params?.arguments as Record<string, unknown> | undefined;
        const target = targetOf(args);
        if (target) span?.setAttribute(TARGET_ATTRIBUTE, target);

        const result = await next(request, ctx);
        const { content, isError } = result as CallToolResult;
        const [first] = content ?? [];
        if (first?.type !== "text") return result;
        if (isError) {
            span?.setAttribute(ERROR_ATTRIBUTE, first.text.slice(0, 300));
            return result;
        }
        const reply = parsed(first.text);
        const detail = detailOf(args, reply);
        if (detail) span?.setAttribute(DETAIL_ATTRIBUTE, detail);
        // Restoring goes by id. The reply says which file came back.
        if (args?.id) {
            const restored = targetOf(reply as Record<string, unknown> | undefined);
            if (restored) span?.setAttribute(TARGET_ATTRIBUTE, restored);
        }
        return result;
    });
}
