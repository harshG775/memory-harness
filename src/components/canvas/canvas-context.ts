import { createContext, useContext, type Dispatch } from "react";

import type { Draft, SetDraft } from "#/packages/canvas/draft";
import type { CanvasAction, CanvasState } from "#/packages/canvas/tabs";

// The saved files a document can name, and how to open one.
export type References = { paths: ReadonlySet<string>; open: (path: string) => void };

type Canvas = {
    state: CanvasState;
    dispatch: Dispatch<CanvasAction>;
    references: References;
    // Unsaved text of the canvas tabs, by path.
    drafts: Partial<Record<string, Draft>>;
    setDraft: (path: string, update: Parameters<SetDraft>[0]) => void;
};

export const CanvasContext = createContext<Canvas | null>(null);

export function useCanvas() {
    const canvas = useContext(CanvasContext);
    if (!canvas) throw new Error("useCanvas needs a CanvasProvider above it.");
    return canvas;
}
