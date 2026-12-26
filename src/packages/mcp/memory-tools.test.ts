import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { registerArtifactTools } from "./artifact-tools";
import { registerMemoryTools } from "./memory-tools";

// The stores need D1 and Vectorize, so the tools are tested against these.
const memories = vi.hoisted(() => ({
    deleteMemory: vi.fn(),
    listAllMemories: vi.fn(),
    readDeletedMemories: vi.fn(),
    readMemory: vi.fn(),
    restoreMemory: vi.fn(),
    searchMemories: vi.fn(),
    writeMemory: vi.fn(),
}));
const artifacts = vi.hoisted(() => ({
    MAX_ARTIFACT_BYTES: 1_000_000,
    deleteArtifact: vi.fn(),
    listArtifacts: vi.fn(),
    readArtifact: vi.fn(),
    restoreArtifact: vi.fn(),
    writeArtifact: vi.fn(),
}));
vi.mock("#/packages/memory/memory-store", () => memories);
vi.mock("#/packages/artifact/artifact-store", () => artifacts);

async function call(name: string, args: object) {
    const handler = createMcpHandler(() => {
        const server = new McpServer({ name: "test", version: "0" });
        registerMemoryTools(server, "user");
        registerArtifactTools(server, "user");
        return server;
    });
    const response = await handler.fetch(
        new Request("http://localhost/mcp", {
            method: "POST",
            headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
            body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }),
        }),
    );
    const text = await response.text();
    // The reply comes as plain JSON or as one server-sent event.
    const { result } = JSON.parse(text.slice(text.indexOf("{")));
    const [first] = result.content;
    return result.isError ? { error: first.text as string } : JSON.parse(first.text);
}

const path = "semantic/you/a.md";
const at = new Date("2026-03-04T05:06:07.000Z");

beforeEach(() => vi.resetAllMocks());

describe("memory_patch", () => {
    const patch = (ifVersion: number) =>
        call("memory_patch", { path, old_text: "tea", new_text: "coffee", if_version: ifVersion });

    beforeEach(() => memories.readMemory.mockResolvedValue({ path, version: 2, content: "Likes tea." }));

    it("writes the whole memory with the one change", async () => {
        memories.writeMemory.mockResolvedValue({ version: 3, isIndexed: true });
        expect(await patch(2)).toEqual({ version: 3, isIndexed: true });
        expect(memories.writeMemory).toHaveBeenCalledWith("user", { path, content: "Likes coffee.", ifVersion: 2 });
    });

    it("writes nothing over a newer version", async () => {
        expect((await patch(1)).error).toContain("not at version 1");
        expect(memories.writeMemory).not.toHaveBeenCalled();
    });
});

describe("deleted items", () => {
    const rows = [
        { id: "1", path, version: 2, updatedAt: at, deletedAt: null },
        { id: "2", path: "semantic/you/b.md", version: 4, updatedAt: at, deletedAt: at },
    ];

    it("are listed only when asked for", async () => {
        memories.listAllMemories.mockResolvedValue(rows);
        const current = { path, version: 2, updatedAt: "2026-03-04" };
        expect(await call("memory_list", {})).toEqual([current]);
        expect(await call("memory_list", { include_deleted: true })).toEqual([
            current,
            { id: "2", path: "semantic/you/b.md", deletedAt: at.toISOString() },
        ]);
    });

    it("are previewed by memory_read, and given in full when asked for", async () => {
        const content = "x".repeat(500);
        memories.readMemory.mockResolvedValue({ path, version: 2, content: "now" });
        memories.readDeletedMemories.mockResolvedValue([{ id: "2", content, deletedAt: at }]);
        const [copy] = (await call("memory_read", { path })).deletedCopies;
        expect(copy.text).toBeUndefined();
        expect(copy.preview).toHaveLength(200);
        expect((await call("memory_read", { path, include_deleted: true })).deletedCopies[0].text).toBe(content);
    });

    it("are searched only when asked for, and don't take a current result's place", async () => {
        memories.searchMemories.mockResolvedValue([
            { path: "old", score: 0.7, id: "2", deletedAt: at },
            { path, score: 0.69 },
        ]);
        expect(await call("memory_search", { query: "tea", limit: 1 })).toEqual([{ path, score: 0.69 }]);
        expect(memories.searchMemories).toHaveBeenLastCalledWith("user", "tea", 2);
        const [first] = await call("memory_search", { query: "tea", limit: 1, include_deleted: true });
        expect(first.path).toBe("old");
    });

    it("of artifacts are listed only when asked for", async () => {
        artifacts.listArtifacts.mockResolvedValue([
            { id: "1", path: "artifacts/a/b.md", version: 1, sizeBytes: 3, updatedAt: at, deletedAt: at },
        ]);
        expect(await call("artifact_list", {})).toEqual([]);
        expect(await call("artifact_list", { include_deleted: true })).toHaveLength(1);
    });
});

describe("artifact_read", () => {
    const file = "artifacts/a/b.txt";
    const read = (args: object = {}) => call("artifact_read", { path: file, ...args });
    const save = (content: string) => artifacts.readArtifact.mockResolvedValue({ path: file, version: 7, content });

    it("returns a short file whole, with its version", async () => {
        save("short");
        expect(await read()).toEqual({ path: file, version: 7, text: "short" });
    });

    it("returns a long file in parts, without a version", async () => {
        save("a".repeat(20_000) + "end");
        const first = await read();
        expect(first).toMatchObject({ totalChars: 20_003, nextOffset: 20_000 });
        expect(first.text).toHaveLength(20_000);
        expect(first.version).toBeUndefined();

        const last = await read({ offset: first.nextOffset });
        expect(last).toMatchObject({ text: "end", offset: 20_000 });
        expect(last.nextOffset).toBeUndefined();
        expect(last.version).toBeUndefined();

        expect((await read({ max_chars: 30_000 })).version).toBe(7);
    });
});
