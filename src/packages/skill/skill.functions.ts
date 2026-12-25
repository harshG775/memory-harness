import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireUserId } from "#/packages/auth/require-user-id";

import { manifestEntry } from "./skill-entry";
import { isSkillFile, skillContent, skillNameSchema, skillPath, uploadNameSchema } from "./skill-path";
import { deleteSkill, listSkillFiles, putSkillFile, readManifests, readSkillFile } from "./skill-store";

const nameInput = z.object({ name: skillNameSchema });

// Name, description, size and file names of each skill, for the sidebar and the list page.
export const listSkills = createServerFn({ method: "GET" }).handler(async () => {
    const userId = await requireUserId();
    const [manifests, files] = await Promise.all([readManifests(userId), listSkillFiles(userId)]);
    return Promise.all(
        manifests.map(async ({ name, content }) => {
            const own = files.filter(({ path }) => path.startsWith(skillPath(name, "")));
            // A bad SKILL.md is refused on upload. If one is here anyway, it can still be deleted.
            const entry = await manifestEntry(name, content).catch(() => undefined);
            return {
                name,
                description: String(entry?.frontmatter.description ?? "SKILL.md can't be read."),
                files: own.map(({ path }) => path.slice(skillPath(name, "").length)),
                sizeBytes: own.reduce((total, file) => total + file.sizeBytes, 0),
            };
        }),
    );
});

// One file of a skill. `text` is null when the file isn't text.
export const openSkill = createServerFn({ method: "GET" })
    .validator(z.object({ name: skillNameSchema, file: z.string().refine(isSkillFile) }))
    .handler(async ({ data: { name, file } }) => {
        const userId = await requireUserId();
        const bytes = await readSkillFile(userId, skillPath(name, file));
        if (!bytes) return null;
        const content = skillContent(file, bytes);
        return { file, sizeBytes: bytes.length, text: "text" in content ? content.text : null };
    });

function formFile(form: FormData) {
    const content = form.get("content");
    if (!(content instanceof Blob)) throw new Error("No file was sent.");
    return content;
}

function formData(data: unknown) {
    if (!(data instanceof FormData)) throw new Error("Expected a form.");
    return data;
}

// The first step of an upload. A good SKILL.md replaces the old skill; a bad one changes nothing.
export const startSkillUpload = createServerFn({ method: "POST" })
    .validator((data: unknown) => {
        const form = formData(data);
        return { name: uploadNameSchema.parse(form.get("name")), content: formFile(form) };
    })
    .handler(async ({ data: { name, content } }) => {
        const userId = await requireUserId();
        await manifestEntry(name, new Uint8Array(await content.arrayBuffer()));
        await deleteSkill(userId, name);
    });

// One file per request, so a large skill stays within the limits of a request. SKILL.md goes last:
// until then the skill isn't listed or served.
export const uploadSkillFile = createServerFn({ method: "POST" })
    .validator((data: unknown) => {
        const form = formData(data);
        const file = z.string().refine(isSkillFile, "Not a usable file name.").parse(form.get("file"));
        return { name: uploadNameSchema.parse(form.get("name")), file, content: formFile(form) };
    })
    .handler(async ({ data: { name, file, content } }) => {
        const userId = await requireUserId();
        await putSkillFile(userId, { name, file, content: new Uint8Array(await content.arrayBuffer()) });
    });

export const removeSkill = createServerFn({ method: "POST" })
    .validator(nameInput)
    .handler(async ({ data: { name } }) => {
        await deleteSkill(await requireUserId(), name);
    });
