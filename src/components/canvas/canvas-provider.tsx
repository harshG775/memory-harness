import { useBlocker } from "@tanstack/react-router";
import { useEffect, useReducer, useState, type ReactNode } from "react";

import { CanvasContext, type References } from "#/components/canvas/canvas-context";
import { LeaveDialog } from "#/components/leave-dialog";
import { DESKTOP_QUERY } from "#/hooks/use-is-desktop";
import { isDirty, type Draft, type SetDraft } from "#/packages/canvas/draft";
import { canvasReducer, EMPTY_CANVAS, parseSavedCanvas } from "#/packages/canvas/tabs";

type CanvasProviderProps = { userId: string; paths: ReadonlySet<string>; children: ReactNode };

// Lives in the dashboard layout, so tabs and unsaved text stay while pages change.
export function CanvasProvider({ userId, paths, children }: CanvasProviderProps) {
    const [state, dispatch] = useReducer(canvasReducer, EMPTY_CANVAS);
    const [drafts, setDrafts] = useState<Partial<Record<string, Draft>>>({});
    const [isRestored, setIsRestored] = useState(false);
    const key = `canvas:${userId}`;

    // The open tabs are remembered in the browser. Unsaved text is not.
    useEffect(() => {
        let saved = null;
        try {
            saved = parseSavedCanvas(localStorage.getItem(key));
        } catch {
            // Storage can be turned off.
        }
        // On a small screen the canvas would cover the page, so it starts hidden there.
        if (saved) {
            const isOpen = saved.isOpen && matchMedia(DESKTOP_QUERY).matches;
            dispatch({ type: "restore", state: { ...saved, isOpen } });
        }
        setIsRestored(true);
    }, [key]);

    useEffect(() => {
        if (!isRestored) return;
        try {
            localStorage.setItem(key, JSON.stringify(state));
        } catch {
            // Tabs still work, they just aren't remembered.
        }
    }, [key, state, isRestored]);

    function setDraft(path: string, update: Parameters<SetDraft>[0]) {
        setDrafts((current) => {
            const next = { ...current, [path]: update(current[path]) };
            if (next[path] === undefined) delete next[path];
            return next;
        });
    }

    const references: References = { paths, open: (path) => dispatch({ type: "open", path }) };
    const hasUnsaved = Object.values(drafts).some(isDirty);

    const blocker = useBlocker({
        shouldBlockFn: ({ next }) => {
            const isLeaving = hasUnsaved && !next.pathname.startsWith("/dashboard");
            // The drawer would keep the question below from being answered.
            if (isLeaving && !matchMedia(DESKTOP_QUERY).matches) dispatch({ type: "hide" });
            return isLeaving;
        },
        enableBeforeUnload: () => hasUnsaved,
        withResolver: true,
    });

    return (
        <CanvasContext value={{ state, dispatch, references, drafts, setDraft }}>
            {children}
            <LeaveDialog blocker={blocker} />
        </CanvasContext>
    );
}
