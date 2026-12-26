// Reading through the real server and store, on the local copy of D1. Only Workers AI and Vectorize are
// stand-ins, because they have no local version.
import { readdirSync, readFileSync } from "node:fs";

import { createMcpHandler, type McpServer } from "@modelcontextprotocol/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vite-plus/test";
import { getPlatformProxy } from "wrangler";

import { MEMORY_FOLDERS } from "#/packages/memory/virtual-path";

const env = vi.hoisted(() => ({}) as Record<string, unknown>);
vi.mock("cloudflare:workers", () => ({ env }));

const vectors = new Map<string, string>();
env.AI = { run: async () => ({ data: [[0]] }) };
env.VECTORIZE = {
    upsert: async (rows: { id: string; namespace: string }[]) =>
        rows.forEach(({ id, namespace }) => vectors.set(id, namespace)),
    query: async (_: number[], { namespace }: { namespace: string }) => ({
        matches: [...vectors].filter(([, owner]) => owner === namespace).map(([id]) => ({ id, score: 1 })),
    }),
};

let proxy: Awaited<ReturnType<typeof getPlatformProxy<{ DB: D1Database }>>>;
let createServer: (userId: string) => McpServer;

const run = (sql: string) => proxy.env.DB.prepare(sql).run();

beforeAll(async () => {
    proxy = await getPlatformProxy<{ DB: D1Database }>({ persist: false, remoteBindings: false });
    env.DB = proxy.env.DB;
    for (const folder of readdirSync("drizzle").sort()) {
        const migration = readFileSync(`drizzle/${folder}/migration.sql`, "utf8");
        for (const statement of migration.split("--> statement-breakpoint")) await run(statement);
    }
    for (const id of ["me", "someone-else"]) {
        await run(`INSERT INTO user (id, name, email) VALUES ('${id}', '${id}', '${id}@example.com')`);
    }
    // Imported late: the database client is made as soon as its module loads.
    ({ createServer } = await import("./server"));
}, 60_000);

afterAll(() => proxy.dispose());

async function call(name: string, args: object, userId = "me") {
    const handler = createMcpHandler(() => createServer(userId));
    const response = await handler.fetch(
        new Request("http://localhost/mcp", {
            method: "POST",
            headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
            body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }),
        }),
    );
    const body = await response.text();
    const { result } = JSON.parse(body.slice(body.indexOf("{")));
    const text: string = result.content[0].text;
    return { isError: Boolean(result.isError), text, value: result.isError ? undefined : JSON.parse(text) };
}

const write = (path: string, content: string, ifVersion: "new" | number = "new", userId = "me") =>
    call("memory_write", { path, content, if_version: ifVersion }, userId);
const read = (path: string, args: object = {}, userId = "me") => call("memory_read", { path, ...args }, userId);

const profile = '---\nschema: memory/v1\n---\n\n## Memory Content\n\nLikes "tea" — चाय \\ 🫖\n';

describe("memory_read", () => {
    it("returns an existing memory in full, with its version", async () => {
        await write("semantic/you/profile.md", profile);
        const { value } = await read("semantic/you/profile.md");
        expect(value).toMatchObject({ path: "semantic/you/profile.md", version: 1, text: profile });
    });

    // ChatGPT shows the model `{}` for a reply that has a `content` key of its own.
    it("has no `content` key in a reply, for a memory or an artifact", async () => {
        const memory = await read("semantic/you/profile.md");
        await call("artifact_write", { path: "artifacts/app/a.txt", content: "hi", if_version: "new" });
        const artifact = await call("artifact_read", { path: "artifacts/app/a.txt" });
        expect(Object.keys(memory.value)).not.toContain("content");
        expect(Object.keys(artifact.value)).not.toContain("content");
        expect(artifact.value.text).toBe("hi");
    });

    it("reads what search finds, in the same version", async () => {
        const [found] = (await call("memory_search", { query: "tea" })).value;
        expect((await read(found.path)).value.version).toBe(found.version);
    });

    it("returns the newest version and a memory of the largest size", async () => {
        const long = "a".repeat(16_000);
        await write("semantic/topics/long.md", "short");
        await write("semantic/topics/long.md", long, 1);
        expect((await read("semantic/topics/long.md")).value).toMatchObject({ version: 2, text: long });
    });

    it.each(MEMORY_FOLDERS)("reads from %s", async (folder) => {
        await write(`${folder}/one.md`, folder);
        expect((await read(`${folder}/one.md`)).value.text).toBe(folder);
    });

    it("says a missing memory is not there", async () => {
        expect(await read("semantic/you/nothing.md")).toMatchObject({
            isError: true,
            text: "No memory at semantic/you/nothing.md",
        });
    });

    it("does not show one user another's memory", async () => {
        const theirs = await read("semantic/you/profile.md", {}, "someone-else");
        expect(theirs).toMatchObject({ isError: true, text: "No memory at semantic/you/profile.md" });
    });

    it("says what is wrong with an invalid path", async () => {
        const invalid = await read("you/profile.md");
        expect(invalid.isError).toBe(true);
        expect(invalid.text).toContain("semantic/you");
    });

    it("marks a deleted memory, previews it, and returns it in full when asked", async () => {
        const content = "b".repeat(500);
        await write("semantic/areas/old.md", content);
        await call("memory_delete", { path: "semantic/areas/old.md", if_version: 1 });

        const { value } = await read("semantic/areas/old.md");
        expect(value).toMatchObject({ path: "semantic/areas/old.md", isDeleted: true });
        expect(value.text).toBeUndefined();
        expect(value.deletedCopies[0].preview).toHaveLength(200);

        const full = await read("semantic/areas/old.md", { include_deleted: true });
        expect(full.value.deletedCopies[0].text).toBe(content);
    });

    // Last, because it breaks the table for a moment.
    it("reports a database error as an error", async () => {
        await run("ALTER TABLE memory RENAME TO memory_gone");
        const failed = await read("semantic/you/profile.md");
        await run("ALTER TABLE memory_gone RENAME TO memory");
        expect(failed.isError).toBe(true);
        expect(failed.text).toContain("Failed query");
    });
});
