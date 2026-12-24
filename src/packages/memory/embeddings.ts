import { env } from "cloudflare:workers";

// 1024 dimensions, the same as the Vectorize index. A different model needs a new index and a re-embed.
export const EMBEDDING_MODEL = "@cf/baai/bge-m3";

async function embed(text: string) {
    const result = await env.AI.run(EMBEDDING_MODEL, { text: [text], truncate_inputs: true });
    const vector = "data" in result ? result.data?.[0] : undefined;
    if (!vector) throw new Error("Workers AI returned no embedding");
    return vector;
}

// Each user has a namespace, so a search can never match another user's vectors.
export async function upsertVector({ id, userId, text }: { id: string; userId: string; text: string }) {
    await env.VECTORIZE.upsert([{ id, namespace: userId, values: await embed(text) }]);
}

export async function queryVectors(userId: string, query: string, limit: number) {
    const { matches } = await env.VECTORIZE.query(await embed(query), { namespace: userId, topK: limit });
    return matches;
}

export async function deleteVector(id: string) {
    await env.VECTORIZE.deleteByIds([id]);
}
