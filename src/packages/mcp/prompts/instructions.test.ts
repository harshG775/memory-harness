import { describe, expect, it } from "vite-plus/test";

import { buildInstructions } from "./instructions";

describe("server instructions", () => {
    // Claude Code before 2.1.296 cuts them off there.
    it("stays under 2,048 characters with every placeholder filled", () => {
        const instructions = buildInstructions(16_000);
        expect(instructions.length).toBeLessThan(2048);
        expect(instructions).not.toContain("{{");
    });
});
