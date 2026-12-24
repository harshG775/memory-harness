import { createFileRoute, getRouteApi, notFound } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";

import { ARTIFACT_KINDS, isArtifactKind, kindOf, type ArtifactKind } from "#/components/artifact-kinds";
import { CopyLine } from "#/components/copy-line";
import { FileTable } from "#/components/file-table";
import { trashArtifact } from "#/packages/artifact/artifact.functions";

export const Route = createFileRoute("/_authed/dashboard/artifacts/$kind")({
    beforeLoad: ({ params }) => {
        if (!isArtifactKind(params.kind)) throw notFound();
    },
    component: Artifacts,
});

const dashboard = getRouteApi("/_authed/dashboard");

function Artifacts() {
    const kind = Route.useParams().kind as ArtifactKind;
    const files = dashboard
        .useLoaderData()
        .artifacts.filter(({ mimeType, deletedAt }) => !deletedAt && kindOf(mimeType) === kind);
    const { title, about, extension } = ARTIFACT_KINDS[kind];
    const prompt = `Using memory-harness, save this as an artifact at artifacts/my-project/my-file.${extension}`;

    return (
        <div className="space-y-8">
            <div className="border-l-2 pl-4">
                <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
                <p className="text-muted-foreground">{about}</p>
            </div>
            {files.length === 0 ? (
                <div className="space-y-3">
                    <p>Nothing saved here yet. Paste this into a connected client:</p>
                    <CopyLine key={prompt} text={prompt} />
                </div>
            ) : (
                <FileTable
                    dateLabel="Updated"
                    rows={files.map((file) => {
                        const name = file.path.slice("artifacts/".length);
                        return {
                            id: file.id,
                            path: file.path,
                            name,
                            date: file.updatedAt.toISOString().slice(0, 10),
                            sizeBytes: file.sizeBytes,
                            actions: [
                                {
                                    label: "Move to bin",
                                    icon: Trash2,
                                    isDestructive: true,
                                    title: `Move ${name} to the bin?`,
                                    description:
                                        "Connected clients will see it as deleted and can restore it. You can too, from the recycle bin.",
                                    run: () => trashArtifact({ data: { path: file.path, version: file.version } }),
                                },
                            ],
                        };
                    })}
                />
            )}
        </div>
    );
}
