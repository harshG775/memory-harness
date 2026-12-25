import { createFileRoute, notFound } from "@tanstack/react-router";
import { Download } from "lucide-react";

import { download } from "#/components/download";
import { PublishedContent } from "#/components/published-content";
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

function PublishedPage() {
    const { title, mimeType, content } = Route.useLoaderData();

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
                <PublishedContent title={title} mimeType={mimeType} content={content} />
            </main>
        </div>
    );
}
