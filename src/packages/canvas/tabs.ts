import { z } from "zod";

// The files open in the canvas, and whether it is showing.
export type CanvasState = { tabs: string[]; active: string | null; isOpen: boolean };

export const EMPTY_CANVAS: CanvasState = { tabs: [], active: null, isOpen: false };

export type CanvasAction =
    | { type: "open"; path: string }
    | { type: "activate"; path: string }
    | { type: "close"; path: string }
    | { type: "closeMany"; paths: string[] }
    | { type: "show" }
    | { type: "hide" }
    | { type: "restore"; state: CanvasState };

export function canvasReducer(state: CanvasState, action: CanvasAction): CanvasState {
    switch (action.type) {
        case "open": {
            const tabs = state.tabs.includes(action.path) ? state.tabs : [...state.tabs, action.path];
            return { tabs, active: action.path, isOpen: true };
        }
        case "activate":
            return state.tabs.includes(action.path) ? { ...state, active: action.path } : state;
        case "close": {
            const index = state.tabs.indexOf(action.path);
            if (index === -1) return state;
            const tabs = state.tabs.filter((path) => path !== action.path);
            // The tab that moves into the gap takes over, or the one before it at the end.
            const active = state.active === action.path ? (tabs[index] ?? tabs[index - 1] ?? null) : state.active;
            return { tabs, active, isOpen: state.isOpen && tabs.length > 0 };
        }
        case "closeMany": {
            const tabs = state.tabs.filter((path) => !action.paths.includes(path));
            const active = state.active && tabs.includes(state.active) ? state.active : (tabs[0] ?? null);
            return { tabs, active, isOpen: state.isOpen && tabs.length > 0 };
        }
        case "show":
            return { ...state, isOpen: true };
        case "hide":
            return { ...state, isOpen: false };
        case "restore":
            return action.state;
    }
}

const nameOf = (path: string) => path.slice(path.lastIndexOf("/") + 1);

// What each tab is called: the file name, with its folder when two open files share the name.
export function tabLabels(paths: string[]) {
    const names = paths.map(nameOf);
    return paths.map((path) => {
        const name = nameOf(path);
        const isShared = names.indexOf(name) !== names.lastIndexOf(name);
        return { path, name, folder: isShared ? path.split("/").at(-2) : undefined };
    });
}

const savedSchema = z.object({ tabs: z.array(z.string()), active: z.string().nullable(), isOpen: z.boolean() });

// Browser storage can hold anything, so it is checked before it is used.
export function parseSavedCanvas(json: string | null): CanvasState | null {
    if (!json) return null;
    try {
        return savedSchema.safeParse(JSON.parse(json)).data ?? null;
    } catch {
        return null;
    }
}
