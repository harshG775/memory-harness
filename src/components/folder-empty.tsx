import { Link } from "@tanstack/react-router";

import { CopyLine } from "#/components/copy-line";
import { FOLDERS } from "#/components/memory-folders";
import type { MemoryCategory } from "#/packages/memory/virtual-path";

export function FolderEmpty({ category }: { category: MemoryCategory }) {
    const prompt = `Using memory-harness, ${FOLDERS[category].prompt}`;

    return (
        <div className="space-y-3">
            <p>Nothing saved here yet. Paste this into a connected client:</p>
            <CopyLine key={prompt} text={prompt} />
            <p className="text-sm text-muted-foreground">
                No client yet?{" "}
                <Link
                    to="/dashboard"
                    activeOptions={{ exact: true }}
                    className="text-foreground underline underline-offset-4"
                >
                    Connect one
                </Link>
            </p>
        </div>
    );
}
