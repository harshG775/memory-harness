import { FileCode } from "lucide-react";

import { ARTIFACT_KINDS, kindOf } from "#/components/artifact-kinds";
import { FOLDERS } from "#/components/memory-folders";
import { isArtifactPath, mimeTypeOf } from "#/packages/artifact/artifact-path";
import { isMemoryPath, type MemoryCategory } from "#/packages/memory/virtual-path";

export function iconOf(path: string) {
    if (isArtifactPath(path)) return ARTIFACT_KINDS[kindOf(mimeTypeOf(path))].icon;
    if (isMemoryPath(path)) return FOLDERS[path.split("/")[1] as MemoryCategory].icon;
    return FileCode;
}
