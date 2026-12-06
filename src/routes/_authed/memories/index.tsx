import { RiAddLine, RiBrainLine, RiSearchLine } from "@remixicon/react";
import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";

import { Button } from "#/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "#/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupInput } from "#/components/ui/input-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "#/components/ui/select";
import { formatRelativeTime } from "#/lib/formatter";
import { CATEGORY_LABELS, type CategoryId } from "#/lib/memory/category";
import { getMemoriesFn } from "#/lib/server/memories.function";

const CATEGORY_IDS = Object.keys(CATEGORY_LABELS) as [CategoryId, ...CategoryId[]];

const SORT_OPTIONS = {
    "updated-desc": { label: "Recently updated", sortBy: "updatedAt", sortOrder: "desc" },
    "updated-asc": { label: "Least recently updated", sortBy: "updatedAt", sortOrder: "asc" },
    "created-desc": { label: "Newest", sortBy: "createdAt", sortOrder: "desc" },
    "created-asc": { label: "Oldest", sortBy: "createdAt", sortOrder: "asc" },
    "name-asc": { label: "Name A-Z", sortBy: "name", sortOrder: "asc" },
    "name-desc": { label: "Name Z-A", sortBy: "name", sortOrder: "desc" },
} as const;
type SortKey = keyof typeof SORT_OPTIONS;
const SORT_KEYS = Object.keys(SORT_OPTIONS) as [SortKey, ...SortKey[]];
const DEFAULT_SORT: SortKey = "updated-desc";

type Filters = { q?: string; category?: CategoryId; sort?: SortKey };

const memoriesQueryOptions = ({ q, category, sort = DEFAULT_SORT }: Filters) =>
    queryOptions({
        queryKey: ["memories", { categoryId: category ?? "all", q: q ?? "", sort }],
        queryFn: () =>
            getMemoriesFn({
                data: {
                    categoryId: category,
                    q,
                    sortBy: SORT_OPTIONS[sort].sortBy,
                    sortOrder: SORT_OPTIONS[sort].sortOrder,
                    limit: 100,
                    offset: 0,
                },
            }),
    });

export const Route = createFileRoute("/_authed/memories/")({
    // Filters live in the URL (?q=...&category=...&sort=...) so they survive reloads and can be shared.
    validateSearch: z.object({
        q: z.string().optional().catch(undefined),
        category: z.enum(CATEGORY_IDS).optional().catch(undefined),
        sort: z.enum(SORT_KEYS).optional().catch(undefined),
    }),
    loaderDeps: ({ search }) => ({ q: search.q, category: search.category, sort: search.sort }),
    loader: ({ context, deps }) => context.queryClient.query(memoriesQueryOptions(deps)),
    component: RouteComponent,
});

function RouteComponent() {
    const { q, category, sort = DEFAULT_SORT } = Route.useSearch();
    const navigate = Route.useNavigate();
    // keepPreviousData: the list stays on screen (and the input stays focused) while a new search loads.
    const { data } = useQuery({ ...memoriesQueryOptions({ q, category, sort }), placeholderData: keepPreviousData });
    const memories = data?.memories ?? [];
    const filtered = Boolean(q || category);

    // Debounce typing into the URL.
    const [query, setQuery] = useState(q ?? "");
    useEffect(() => {
        const next = query.trim() || undefined;
        if (next === q) return;
        const timer = setTimeout(() => void navigate({ search: (prev) => ({ ...prev, q: next }), replace: true }), 250);
        return () => clearTimeout(timer);
    }, [query, q, navigate]);

    return (
        <div className="mx-auto w-full max-w-2xl p-4">
            <div className="mb-4 flex items-center justify-between">
                <h1 className="font-heading text-2xl font-medium">Memories</h1>
                <Button nativeButton={false} render={<Link to="/memories/new" />}>
                    <RiAddLine />
                    New memory
                </Button>
            </div>

            <div className="mb-4 flex flex-wrap gap-2">
                <InputGroup className="min-w-48 flex-1">
                    <InputGroupAddon>
                        <RiSearchLine />
                    </InputGroupAddon>
                    <InputGroupInput
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Search memories..."
                        aria-label="Search memories"
                    />
                </InputGroup>
                <Select
                    value={category ?? "all"}
                    onValueChange={(value) =>
                        void navigate({
                            search: (prev) => ({
                                ...prev,
                                category: value === "all" ? undefined : (value as CategoryId),
                            }),
                            replace: true,
                        })
                    }
                >
                    <SelectTrigger className="w-36" aria-label="Filter by category">
                        <SelectValue>
                            {(value: string) =>
                                value === "all" ? "All categories" : CATEGORY_LABELS[value as CategoryId]
                            }
                        </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All categories</SelectItem>
                        {CATEGORY_IDS.map((value) => (
                            <SelectItem key={value} value={value}>
                                {CATEGORY_LABELS[value]}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <Select
                    value={sort}
                    onValueChange={(value) =>
                        void navigate({
                            // The default sort is left out of the URL.
                            search: (prev) => ({
                                ...prev,
                                sort: value === DEFAULT_SORT ? undefined : (value as SortKey),
                            }),
                            replace: true,
                        })
                    }
                >
                    <SelectTrigger className="w-48" aria-label="Sort by">
                        <SelectValue>{(value: SortKey) => SORT_OPTIONS[value].label}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                        {SORT_KEYS.map((key) => (
                            <SelectItem key={key} value={key}>
                                {SORT_OPTIONS[key].label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {memories.length === 0 ? (
                <Empty>
                    <EmptyHeader>
                        <EmptyMedia variant="icon">
                            <RiBrainLine />
                        </EmptyMedia>
                        <EmptyTitle>{filtered ? "No matches" : "No memories yet"}</EmptyTitle>
                        <EmptyDescription>
                            {filtered
                                ? "Try a different search or category."
                                : "Create your first memory to get started."}
                        </EmptyDescription>
                    </EmptyHeader>
                </Empty>
            ) : (
                <ul className="flex flex-col divide-y rounded-2xl border">
                    {memories.map((memory) => (
                        <li key={memory.id}>
                            <Link
                                to="/memories/$id"
                                params={{ id: memory.id }}
                                className="flex flex-col gap-0.5 px-4 py-3 hover:bg-muted/50"
                            >
                                <span className="font-medium">
                                    {memory.categoryId}/{memory.name}
                                </span>
                                <span className="text-sm text-muted-foreground">
                                    {memory.description} &middot; Updated{" "}
                                    {formatRelativeTime(new Date(memory.updatedAt))}
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
