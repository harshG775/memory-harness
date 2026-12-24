import { linkOptions } from "@tanstack/react-router";
import type { CSSProperties } from "react";

import { ARTIFACT_KINDS, kindOf } from "#/components/artifact-kinds";
import { FOLDERS, toneOf } from "#/components/memory-folders";
import { deleteArtifactFromBin, restoreArtifactFromBin } from "#/packages/artifact/artifact.functions";
import type { ArtifactMimeType } from "#/packages/artifact/artifact-path";
import { deleteFromBin, restoreFromBin } from "#/packages/memory/memory.functions";
import type { MemoryCategory } from "#/packages/memory/virtual-path";

type SavedFile = {
    id: string;
    path: string;
    version: number;
    updatedAt: Date;
    deletedAt: Date | null;
};

const ARTIFACT_TONE = { "--tone": "var(--muted-foreground)" } as CSSProperties;

// Memories and artifacts as one list, each with its sidebar icon and colour, and the page that opens it.
export function savedFiles(memories: SavedFile[], artifacts: (SavedFile & { mimeType: ArtifactMimeType })[]) {
    return [
        ...memories.map((file) => {
            // A memory path is `type/category/name.md`.
            const [type, category] = file.path.split("/") as [string, MemoryCategory];
            return {
                ...file,
                icon: FOLDERS[category].icon,
                tone: toneOf(type),
                page: linkOptions({ to: "/dashboard/files/$", params: { _splat: file.path } }),
                restore: restoreFromBin,
                purge: deleteFromBin,
            };
        }),
        ...artifacts.map((file) => {
            const kind = kindOf(file.mimeType);
            return {
                ...file,
                icon: ARTIFACT_KINDS[kind].icon,
                tone: ARTIFACT_TONE,
                page: linkOptions({ to: "/dashboard/files/$", params: { _splat: file.path } }),
                restore: restoreArtifactFromBin,
                purge: deleteArtifactFromBin,
            };
        }),
    ];
}
