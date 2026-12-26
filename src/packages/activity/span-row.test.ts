import { SpanStatusCode } from "@opentelemetry/api";
import type { ReadableSpan } from "@opentelemetry/sdk-trace";
import { describe, expect, it } from "vite-plus/test";

import { detailOf, CLIENT_ATTRIBUTE, rowFromSpan, TARGET_ATTRIBUTE, targetOf, USER_ATTRIBUTE } from "./span-row";

function span(attributes: Record<string, string> = {}, code = SpanStatusCode.UNSET, scope?: string) {
    return {
        instrumentationScope: { name: scope ?? "@modelcontextprotocol/server" },
        attributes: {
            "mcp.method.name": "tools/call",
            "gen_ai.tool.name": "memory_read",
            [USER_ATTRIBUTE]: "user-1",
            [CLIENT_ATTRIBUTE]: "client-1",
            ...attributes,
        },
        status: { code },
        duration: [1, 250_000_000],
    } as unknown as ReadableSpan;
}

describe("rowFromSpan", () => {
    it("turns a tool call into a row", () => {
        expect(rowFromSpan(span({ [TARGET_ATTRIBUTE]: "semantic/you/profile.md" }))).toEqual({
            userId: "user-1",
            clientId: "client-1",
            tool: "memory_read",
            target: "semantic/you/profile.md",
            detail: null,
            error: null,
            isError: false,
            durationMs: 1250,
        });
    });

    it("marks a failed tool and an unknown tool as errors", () => {
        expect(rowFromSpan(span({}, SpanStatusCode.ERROR))?.isError).toBe(true);
        expect(rowFromSpan(span({ "rpc.response.status_code": "-32602" }))?.isError).toBe(true);
    });

    it("ignores everything that isn't a tool call by a known caller", () => {
        expect(rowFromSpan(span({ "mcp.method.name": "tools/list" }))).toBeUndefined();
        expect(rowFromSpan(span({ "gen_ai.tool.name": "ping" }))).toBeUndefined();
        expect(rowFromSpan(span({}, SpanStatusCode.UNSET, "better-auth"))).toBeUndefined();
    });
});

describe("targetOf", () => {
    it("keeps the path or search words and leaves the contents out", () => {
        expect(targetOf({ path: "semantic/you/profile.md", content: "secret" })).toBe("semantic/you/profile.md");
        expect(targetOf({ query: "x".repeat(500) })).toHaveLength(200);
        expect(targetOf({ id: "1", content: "secret" })).toBeUndefined();
    });
});

describe("detailOf", () => {
    it("counts the bytes of what was read", () => {
        expect(detailOf({ path: "a" }, { version: 2, text: "tea" })).toBe("3 bytes, version 2");
    });
});
