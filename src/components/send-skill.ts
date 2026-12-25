import type { SkillPlan } from "#/packages/skill/plan-upload";
import { MANIFEST } from "#/packages/skill/skill-path";
import { startSkillUpload, uploadSkillFile } from "#/packages/skill/skill.functions";

function toForm(fields: Record<string, string | Blob>) {
    const form = new FormData();
    for (const [key, value] of Object.entries(fields)) form.set(key, value);
    return form;
}

// Saves a skill file by file, replacing one of the same name.
export async function sendSkill({ name, manifest, others }: SkillPlan, onProgress: (message: string) => void) {
    onProgress(`Saving ${name}...`);
    await startSkillUpload({ data: toForm({ name, content: manifest }) });
    // SKILL.md goes last, so a skill only appears once all of it is there.
    const queue = [...others, { file: MANIFEST, content: manifest }];
    for (const [index, { file, content }] of queue.entries()) {
        onProgress(`Saving ${name}: file ${index + 1} of ${queue.length}`);
        await uploadSkillFile({ data: toForm({ name, file, content }) });
    }
}
