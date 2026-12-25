import { createFileRoute, notFound, useBlocker } from "@tanstack/react-router";
import { useState } from "react";

import { FileView } from "#/components/file-view";
import { LeaveDialog } from "#/components/leave-dialog";
import { isDirty, type Draft } from "#/packages/canvas/draft";
import { loadFile, type OpenFile } from "#/packages/canvas/load-file";

export const Route = createFileRoute("/_authed/dashboard/files/$")({
    // Drawn in the browser only, so a large file doesn't use up the server's CPU time.
    ssr: "data-only",
    loader: async ({ params }) => {
        const file = await loadFile(params._splat ?? "");
        if (!file) throw notFound();
        return file;
    },
    component: FilePage,
});

function FilePage() {
    const file = Route.useLoaderData();
    return <FullPageFile key={file.path} file={file} />;
}

function FullPageFile({ file }: { file: OpenFile }) {
    const [draft, setDraft] = useState<Draft>();
    const isChanged = isDirty(draft);
    const blocker = useBlocker({
        shouldBlockFn: () => isChanged,
        enableBeforeUnload: () => isChanged,
        withResolver: true,
    });

    return (
        <>
            <FileView file={file} draft={draft} setDraft={setDraft} />
            <LeaveDialog blocker={blocker} />
        </>
    );
}
