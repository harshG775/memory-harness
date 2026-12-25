import { createFileRoute, notFound } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { Suspense, useRef } from "react";

import { kindOf } from "#/components/artifact-kinds";
import { ArtifactPreview, isPreviewKind } from "#/components/canvas/artifact-preview";
import { download } from "#/components/download";
import { MarkdownEditor } from "#/components/lazy-editors";
import { Button } from "#/components/ui/button";
import { openPublished } from "#/packages/artifact/artifact.functions";

// Anyone with the link can open this page. It only ever shows: nothing here writes.
export const Route = createFileRoute("/public/artifacts/$id")({
    ssr: "data-only",
    loader: async ({ params }) => {
        const published = await openPublished({ data: { id: params.id } });
        if (!published) throw notFound();
        return published;
    },
    head: ({ loaderData }) => ({
        meta: [
            { title: loaderData?.title ?? "memory-harness" },
            { name: "robots", content: "noindex, nofollow" },
            // The address is the key to the page, so it isn't passed on to other sites.
            { name: "referrer", content: "no-referrer" },
        ],
    }),
    component: PublishedPage,
});

const ignore = () => {};

function PublishedPage() {
    const { title, mimeType, content } = Route.useLoaderData();
    const writeRef = useRef<() => string | undefined>(null);
    const kind = kindOf(mimeType);

    return (
        <div className="@container flex min-h-svh flex-col">
            <header className="flex min-h-14 items-center gap-2 border-b px-6 py-2">
                <h1 className="min-w-0 font-mono font-medium break-all">{title}</h1>
                <Button
                    variant="ghost"
                    size="sm"
                    className="ml-auto"
                    onClick={() => download(title, content, mimeType)}
                >
                    <Download />
                    Download
                </Button>
            </header>
            <main className="flex flex-1 flex-col p-4">
                {kind === "markdown" ? (
                    <div className="mx-auto w-full max-w-208 sm:px-6">
                        <Suspense fallback={<p className="text-muted-foreground">Loading...</p>}>
                            <MarkdownEditor
                                content={content.replaceAll("\r\n", "\n")}
                                label={title}
                                readOnly
                                hasToolbar={false}
                                onEdit={ignore}
                                onChange={ignore}
                                writeRef={writeRef}
                            />
                        </Suspense>
                    </div>
                ) : isPreviewKind(kind) ? (
                    <ArtifactPreview kind={kind} text={content} title={title} />
                ) : (
                    <pre className="overflow-x-auto rounded-xl bg-muted/50 p-4 font-stored text-sm">{content}</pre>
                )}
            </main>
        </div>
    );
}
