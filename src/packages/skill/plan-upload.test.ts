import { zipSync, strToU8 } from "fflate";
import { describe, expect, it } from "vite-plus/test";

import { planSkills, skillMd } from "./plan-upload";
import { manifestEntry } from "./skill-entry";
import { unzipSkill } from "./unzip-skill";

const file = (path: string, text = "x") => ({ path, content: new Blob([text]) });
const manifest = (path: string, name: string) => file(path, skillMd(name, "Does a thing.", "# Steps\n"));

describe("planning a skill upload", () => {
    it("names each skill from its SKILL.md and leaves out junk", async () => {
        const plans = await planSkills([
            file("all/release/references/checks.md"),
            manifest("all/release/SKILL.md", "release"),
            file("all/release/.git/config"),
            file("all/release/node_modules/x/index.js"),
            manifest("all/release/examples/SKILL.md", "nested"),
            manifest("all/my-folder/SKILL.md", "review"),
        ]);
        expect(plans.map((plan) => plan.name).sort()).toEqual(["release", "review"]);
        const release = plans.find((plan) => plan.name === "release")!;
        expect(release.others.map((other) => other.file)).toEqual(["references/checks.md", "examples/SKILL.md"]);
    });

    it("refuses what can't be a skill", async () => {
        await expect(planSkills([file("a/notes.md")])).rejects.toThrow("No SKILL.md");
        await expect(planSkills([file("a/SKILL.md", "# no frontmatter")])).rejects.toThrow("has no name");
        await expect(planSkills([manifest("a/SKILL.md", "My Skill")])).rejects.toThrow("lowercase");
        await expect(planSkills([manifest("a/SKILL.md", "memory-harness")])).rejects.toThrow("built-in");
        await expect(planSkills([manifest("a/SKILL.md", "a"), file("a/my notes.md")])).rejects.toThrow("file names");
        const big = file("a/big.bin", "x".repeat(1_000_001));
        await expect(planSkills([manifest("a/SKILL.md", "a"), big])).rejects.toThrow("over the limit");
    });

    it("reads an archive", async () => {
        const zip = zipSync({ release: { "SKILL.md": strToU8(skillMd("release", "Ship it.", "")) } });
        const plans = await planSkills(unzipSkill(zip));
        expect(plans.map((plan) => plan.name)).toEqual(["release"]);
    });

    it("writes a SKILL.md the SDK accepts", async () => {
        const text = skillMd("release", 'Use "this": when shipping # now', "# Release\n");
        const entry = await manifestEntry("release", new TextEncoder().encode(text));
        expect(entry.frontmatter.description).toBe('Use "this": when shipping # now');
    });
});
