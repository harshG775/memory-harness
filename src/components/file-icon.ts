import { FileCode } from "lucide-react";

import { ARTIFACT_KINDS, kindOf, type ArtifactKind } from "#/components/artifact-kinds";
import { FOLDERS } from "#/components/memory-folders";
import { isArtifactPath, mimeTypeOf } from "#/packages/artifact/artifact-path";
import { isMemoryPath, type MemoryCategory } from "#/packages/memory/virtual-path";

export function iconOf(path: string) {
    if (isArtifactPath(path)) return ARTIFACT_KINDS[kindOf(mimeTypeOf(path))].icon;
    if (isMemoryPath(path)) return FOLDERS[path.split("/")[1] as MemoryCategory].icon;
    return FileCode;
}

// What each kind of artifact is called, and the colour token of its icon.
const LOOKS: Record<ArtifactKind, { label: string; tone: string }> = {
    html: { label: "Code", tone: "episodic" },
    react: { label: "Code", tone: "muted-foreground" },
    text: { label: "Code", tone: "muted-foreground" },
    markdown: { label: "Document", tone: "semantic" },
    typst: { label: "Document", tone: "semantic" },
    mermaid: { label: "Diagram", tone: "procedural" },
    svg: { label: "Image", tone: "procedural" },
    json: { label: "Data", tone: "muted-foreground" },
    csv: { label: "Data", tone: "muted-foreground" },
};

// A memory takes the colour of its type, the first folder of its path, as in the sidebar.
export const lookOf = (path: string) =>
    isArtifactPath(path) ? LOOKS[kindOf(mimeTypeOf(path))] : { label: "Memory", tone: path.split("/")[0]! };
