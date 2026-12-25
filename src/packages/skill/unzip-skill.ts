import { unzipSync } from "fflate";

import type { Picked } from "./plan-upload";
import { MAX_SKILL_BYTES, MAX_SKILL_FILE_BYTES, MAX_SKILL_FILES } from "./skill-path";

// Opens a .zip or .skill archive. Sizes are checked before anything is unpacked, so a small archive
// can't fill the browser's memory.
export function unzipSkill(archive: Uint8Array): Picked[] {
    let files = 0;
    let bytes = 0;
    const entries = unzipSync(archive, {
        filter: ({ name, originalSize }) => {
            if (name.endsWith("/")) return false;
            files += 1;
            bytes += originalSize;
            if (originalSize > MAX_SKILL_FILE_BYTES) {
                throw new Error(`${name} is over the limit of ${MAX_SKILL_FILE_BYTES} bytes.`);
            }
            if (files > MAX_SKILL_FILES * 4 || bytes > MAX_SKILL_BYTES * 4)
                throw new Error("That archive is too large.");
            return true;
        },
    });
    return Object.entries(entries).map(([path, content]) => ({ path, content: new Blob([content.slice()]) }));
}
