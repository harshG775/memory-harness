import { createFileRoute, notFound } from "@tanstack/react-router";
import { cn } from "cn";

import { kindOf } from "#/components/artifact-kinds";
import { isPreviewKind } from "#/components/canvas/artifact-preview";
import { PublishedContent } from "#/components/published-content";
import { openPublished } from "#/packages/artifact/artifact.functions";
import { frameAncestors } from "#/packages/canvas/embed";

// A published artifact and nothing else, for another site to show in a frame.
export const Route = createFileRoute("/public/artifacts/$id_/embed")({
    ssr: "data-only",
    loader: async ({ params }) => {
        const published = await openPublished({ data: { id: params.id } });
        if (!published) throw notFound();
        return published;
    },
    // Only the domains its owner added may frame it. This replaces the header set for every other page.
    headers: ({ loaderData }) => ({ "Content-Security-Policy": frameAncestors(loaderData?.embedDomains ?? []) }),
    head: ({ loaderData }) => ({
        meta: [
            { title: loaderData?.title ?? "memory-harness" },
            { name: "robots", content: "noindex, nofollow" },
            { name: "referrer", content: "no-referrer" },
        ],
    }),
    component: EmbeddedPage,
});

function EmbeddedPage() {
    const { title, mimeType, content } = Route.useLoaderData();

    return (
        <main className={cn("flex h-svh flex-col overflow-auto", !isPreviewKind(kindOf(mimeType)) && "p-4")}>
            <PublishedContent title={title} mimeType={mimeType} content={content} isBare />
        </main>
    );
}
