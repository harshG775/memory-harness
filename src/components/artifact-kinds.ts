import { Atom, Braces, FileCode, FileText, Globe, Shapes, Table, Type, Workflow, type LucideIcon } from "lucide-react";

import type { ArtifactExtension, ArtifactMimeType } from "#/packages/artifact/artifact-path";

// How the dashboard groups artifacts. `extension` is only used in the example for an empty page.
type Kind = { title: string; icon: LucideIcon; about: string; extension: ArtifactExtension };

export const ARTIFACT_KINDS = {
    html: { title: "HTML", icon: Globe, about: "Web pages.", extension: "html" },
    markdown: { title: "Markdown", icon: FileText, about: "Documents and write-ups.", extension: "md" },
    react: { title: "React", icon: Atom, about: "React components.", extension: "tsx" },
    svg: { title: "SVG", icon: Shapes, about: "Vector images.", extension: "svg" },
    mermaid: { title: "Mermaid", icon: Workflow, about: "Diagrams written in Mermaid.", extension: "mermaid" },
    typst: { title: "Typst", icon: Type, about: "Typst documents.", extension: "typ" },
    json: { title: "JSON", icon: Braces, about: "Structured data.", extension: "json" },
    csv: { title: "CSV", icon: Table, about: "Tables of data.", extension: "csv" },
    text: { title: "Text and code", icon: FileCode, about: "Plain text, source and config files.", extension: "txt" },
} satisfies Record<string, Kind>;

export type ArtifactKind = keyof typeof ARTIFACT_KINDS;

// A Record, so a new MIME type doesn't type check until it has a place here.
const KIND_BY_MIME: Record<ArtifactMimeType, ArtifactKind> = {
    "text/html": "html",
    "text/markdown": "markdown",
    "text/jsx": "react",
    "text/tsx": "react",
    "image/svg+xml": "svg",
    "application/vnd.mermaid": "mermaid",
    "text/vnd.typst": "typst",
    "application/json": "json",
    "text/csv": "csv",
    "text/plain": "text",
};

export const kindOf = (mimeType: ArtifactMimeType) => KIND_BY_MIME[mimeType];

export const isArtifactKind = (kind: string): kind is ArtifactKind => Object.hasOwn(ARTIFACT_KINDS, kind);
