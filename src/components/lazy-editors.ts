import { createClientOnlyFn } from "@tanstack/react-start";
import { lazy } from "react";

// The editors are large. Only the pages that show one download it, and it is left out of the server.
const loadMarkdownEditor = createClientOnlyFn(() => import("#/components/markdown-editor"));
const loadSourceEditor = createClientOnlyFn(() => import("#/components/canvas/source-editor"));

export const MarkdownEditor = lazy(async () => ({ default: (await loadMarkdownEditor()).MarkdownEditor }));
export const SourceEditor = lazy(async () => ({ default: (await loadSourceEditor()).SourceEditor }));
