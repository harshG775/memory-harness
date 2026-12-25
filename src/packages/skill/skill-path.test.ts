import { SKILL_LIMITS } from "@modelcontextprotocol/server/ext/skills";
import { describe, expect, it } from "vite-plus/test";

import { manifestEntry } from "./skill-entry";
import { isSkillFile, MAX_SKILL_BYTES, MAX_SKILL_FILES, skillContent, skillNameSchema } from "./skill-path";

describe("skill files", () => {
    it("accepts files inside the skill only", () => {
        for (const file of ["SKILL.md", "references/themes/vellum.jpg", ".env.example"]) {
            expect(isSkillFile(file), file).toBe(true);
        }
        for (const file of ["", "../secret", "a/../../b", "/etc/passwd", "a//b", "a\\b", "my notes.md", "./a"]) {
            expect(isSkillFile(file), file).toBe(false);
        }
    });

    it("limits names the way Agent Skills does", () => {
        expect(skillNameSchema.safeParse("openspec-apply-change").success).toBe(true);
        for (const name of ["My Skill", "a--b", "a_b", "a".repeat(65)]) {
            expect(skillNameSchema.safeParse(name).success, name).toBe(false);
        }
    });

    it("sends UTF-8 as text and anything else as bytes", () => {
        expect(skillContent("run.py", new TextEncoder().encode("print(1)"))).toMatchObject({ text: "print(1)" });
        expect(skillContent("font.woff", new Uint8Array([0xff, 0xfe]))).toMatchObject({
            mimeType: "application/octet-stream",
        });
    });

    it("keeps the SDK's limits", () => {
        expect({ files: MAX_SKILL_FILES, bytes: MAX_SKILL_BYTES }).toEqual(SKILL_LIMITS);
    });

    it("refuses a SKILL.md whose name isn't the folder's", async () => {
        const manifest = new TextEncoder().encode("---\nname: other\ndescription: x\n---\n");
        await expect(manifestEntry("release", manifest)).rejects.toThrow();
    });
});
