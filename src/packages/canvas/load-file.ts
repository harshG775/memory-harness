import { queryOptions } from "@tanstack/react-query";

import { openArtifact } from "#/packages/artifact/artifact.functions";
import { isArtifactPath } from "#/packages/artifact/artifact-path";
import { openMemory } from "#/packages/memory/memory.functions";
import { isMemoryPath } from "#/packages/memory/virtual-path";

// A memory or an artifact by its path, or null when there is no live file there.
export async function loadFile(path: string) {
    if (isMemoryPath(path)) return (await openMemory({ data: { path } })) ?? null;
    if (isArtifactPath(path)) return (await openArtifact({ data: { path } })) ?? null;
    return null;
}

export type OpenFile = NonNullable<Awaited<ReturnType<typeof loadFile>>>;

export const fileQuery = (path: string) => queryOptions({ queryKey: ["file", path], queryFn: () => loadFile(path) });
