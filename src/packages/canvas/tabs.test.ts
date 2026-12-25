import { describe, expect, it } from "vite-plus/test";

import { canvasReducer, EMPTY_CANVAS, parseSavedCanvas, tabLabels, type CanvasAction } from "./tabs";

const run = (...actions: CanvasAction[]) => actions.reduce(canvasReducer, EMPTY_CANVAS);
const open = (path: string): CanvasAction => ({ type: "open", path });

describe("canvasReducer", () => {
    it("opens each file once and shows it", () => {
        const state = run(open("a"), open("b"), { type: "hide" }, open("a"));
        expect(state).toEqual({ tabs: ["a", "b"], active: "a", isOpen: true });
    });

    it("moves to the next tab when the active one closes, or the previous at the end", () => {
        const three = [open("a"), open("b"), open("c")];
        expect(run(...three, { type: "activate", path: "b" }, { type: "close", path: "b" }).active).toBe("c");
        expect(run(...three, { type: "close", path: "c" }).active).toBe("b");
        expect(run(...three, { type: "close", path: "a" }).active).toBe("c");
    });

    it("hides itself when the last tab closes", () => {
        expect(run(open("a"), { type: "close", path: "a" })).toEqual({ tabs: [], active: null, isOpen: false });
    });

    it("closes several at once, and hides when none are left", () => {
        const three = [open("a"), open("b"), open("c")];
        expect(run(...three, { type: "closeMany", paths: ["a", "b"] })).toMatchObject({ tabs: ["c"], active: "c" });
        expect(run(...three, { type: "closeMany", paths: ["c"] }).active).toBe("a");
        expect(run(...three, { type: "closeMany", paths: ["a", "b", "c"] })).toEqual(EMPTY_CANVAS);
    });
});

describe("tabLabels", () => {
    it("adds the folder only to names that are open twice", () => {
        const labels = tabLabels(["artifacts/test/notes.md", "artifacts/canvas/notes.md", "artifacts/canvas/a.svg"]);
        expect(labels.map((label) => label.folder)).toEqual(["test", "canvas", undefined]);
    });
});

describe("parseSavedCanvas", () => {
    it("ignores anything that isn't a saved canvas", () => {
        for (const bad of [null, "", "nope", "{}", '{"tabs":[1],"active":null,"isOpen":true}']) {
            expect(parseSavedCanvas(bad)).toBeNull();
        }
    });
});
