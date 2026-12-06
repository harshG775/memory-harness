import { RiArrowLeftLine, RiDeleteBinLine, RiMore2Fill, RiPencilLine } from "@remixicon/react";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";

import Markdown from "#/components/markdown";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu";
import { formatBytes, formatRelativeTime } from "#/lib/formatter";
import { getMemoryByIdFn } from "#/lib/server/memories.function";

const memoryQueryOptions = (id: string) =>
    queryOptions({
        queryKey: ["memory", id],
        queryFn: () => getMemoryByIdFn({ data: { id } }),
    });

export const Route = createFileRoute("/_authed/memories/$id/")({
    loader: async ({ context, params }) => {
        const memory = await context.queryClient.query(memoryQueryOptions(params.id));
        if (!memory) throw notFound();
    },
    component: RouteComponent,
});

/** Splits the leading `---\n...\n---` frontmatter block from the body. */
function splitFrontMatter(raw: string): { frontmatter: string; body: string } {
    const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n+([\s\S]*)$/);
    if (!match) return { frontmatter: "", body: raw };
    const [, frontmatter, body] = match;
    return { frontmatter, body };
}

function RouteComponent() {
    const { id } = Route.useParams();
    const { data: memory } = useSuspenseQuery(memoryQueryOptions(id));

    if (!memory) {
        return "not found";
    }

    const { frontmatter, body } = splitFrontMatter(
        `---\r\nname: "${memory.name}"\r\ndescription: "${memory.description}"\r\nsources: []\r\naliases: []\r\n---\r\n\r\n${memory.content}`,
    );

    return (
        <div className="mx-auto w-full max-w-4xl p-4">
            <Link
                to="/memories"
                className="mb-4 flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
            >
                <RiArrowLeftLine className="size-4" />
                Memories
            </Link>
            <div className="flex flex-row justify-between items-center">
                <div>
                    <h2 className="text-left font-heading text-base font-medium text-foreground">
                        {memory.categoryId}/{memory.name}
                    </h2>
                    <p className="text-left text-sm text-muted-foreground">
                        <span>v{memory.version}</span>
                        <span>&middot;</span>
                        <span>{formatBytes(memory.sizeBytes)}</span>
                        <span>&middot;</span>
                        <span>Updated {formatRelativeTime(new Date(memory.updatedAt))}</span>
                    </p>
                </div>
                <div className="flex items-center gap-1">
                    <DropdownMenu>
                        <DropdownMenuTrigger
                            render={
                                <button
                                    type="button"
                                    className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                                >
                                    <RiMore2Fill className="size-4" />
                                    <span className="sr-only">More</span>
                                </button>
                            }
                        />
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem>
                                <RiPencilLine className="size-4" />
                                Editing
                            </DropdownMenuItem>
                            <DropdownMenuItem variant="destructive">
                                <RiDeleteBinLine className="size-4" />
                                Delete
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>
            <div className="py-4">
                <div className="typeset typeset-docs">
                    <pre>{frontmatter}</pre>
                    <Markdown>{body}</Markdown>
                </div>
            </div>
        </div>
    );
}
