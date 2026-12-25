import { createFileRoute, getRouteApi, Link, useRouterState } from "@tanstack/react-router";
import { Wrench, type LucideIcon } from "lucide-react";
import type { CSSProperties, ReactElement, ReactNode, SubmitEvent } from "react";
import { z } from "zod";

import { FileLink } from "#/components/file-link";
import { toneOf } from "#/components/memory-folders";
import { savedFiles } from "#/components/saved-files";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "#/components/ui/item";
import { findMemories } from "#/packages/memory/memory.functions";

export const Route = createFileRoute("/_authed/dashboard/search")({
    validateSearch: z.object({ q: z.string().trim().max(500).optional().catch(undefined) }),
    loaderDeps: ({ search: { q } }) => ({ q }),
    // `closest` is null if the search by meaning failed. Names are still matched in the page.
    loader: async ({ deps: { q } }) => ({
        closest: q ? await findMemories({ data: { query: q } }).catch(() => null) : [],
    }),
    component: SearchPage,
});

const dashboard = getRouteApi("/_authed/dashboard");

// "My project" finds "my-project".
const plain = (text: string) => text.toLowerCase().replaceAll("-", " ");

function SearchPage() {
    const { q = "" } = Route.useSearch();
    const { closest } = Route.useLoaderData();
    const { memories, artifacts, skills } = dashboard.useLoaderData();
    const navigate = Route.useNavigate();
    const isSearching = useRouterState({ select: (state) => state.isLoading });

    function submit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        const input = event.currentTarget.elements.namedItem("q") as HTMLInputElement;
        void navigate({ search: { q: input.value.trim() || undefined } });
    }

    const files = savedFiles(memories, artifacts).filter((file) => !file.deletedAt);
    const byMeaning = (closest ?? []).flatMap(({ path, preview }) => {
        const file = files.find((candidate) => candidate.path === path);
        return file ? [{ ...file, preview }] : [];
    });
    const byName = q
        ? files.filter(({ path }) => plain(path).includes(plain(q)) && !byMeaning.some((file) => file.path === path))
        : [];
    const bySkill = q
        ? skills.filter(({ name, description }) => plain(`${name} ${description}`).includes(plain(q)))
        : [];
    const hasResults = byMeaning.length + byName.length + bySkill.length > 0;

    return (
        <div className="max-w-3xl space-y-8">
            <form onSubmit={submit} role="search" className="flex gap-2">
                {/* The key refills the box when going back to an earlier search. */}
                <Input
                    key={q}
                    name="q"
                    type="search"
                    defaultValue={q}
                    maxLength={500}
                    autoFocus
                    autoComplete="off"
                    aria-label="Search"
                    placeholder="Search your memories, files and skills"
                />
                <Button type="submit" disabled={isSearching}>
                    {isSearching ? "Searching..." : "Search"}
                </Button>
            </form>

            {!q && (
                <p className="text-muted-foreground">
                    Memories are found by meaning. Artifacts and skills are found by name.
                </p>
            )}
            {closest === null && <p role="alert">Searching by meaning didn't work. These are name matches only.</p>}
            {q && !isSearching && !hasResults && <p>Nothing matches “{q}”.</p>}

            {byMeaning.length > 0 && (
                <Results title="Closest memories">
                    {byMeaning.map((file) => (
                        <Result
                            key={file.id}
                            link={<FileLink path={file.path} />}
                            icon={file.icon}
                            tone={file.tone}
                            title={file.path}
                            description={file.preview}
                        />
                    ))}
                </Results>
            )}
            {byName.length > 0 && (
                <Results title="Matching names">
                    {byName.map((file) => (
                        <Result
                            key={file.id}
                            link={<FileLink path={file.path} />}
                            icon={file.icon}
                            tone={file.tone}
                            title={file.path}
                        />
                    ))}
                </Results>
            )}
            {bySkill.length > 0 && (
                <Results title="Skills">
                    {bySkill.map(({ name, description }) => (
                        <Result
                            key={name}
                            link={<Link to="/dashboard/skills/$name" params={{ name }} />}
                            icon={Wrench}
                            tone={toneOf("procedural")}
                            title={name}
                            description={description}
                        />
                    ))}
                </Results>
            )}
        </div>
    );
}

function Results({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="space-y-3">
            <h2 className="font-said text-lg font-bold">{title}</h2>
            <ul className="divide-y overflow-hidden rounded-lg border">{children}</ul>
        </section>
    );
}

type ResultProps = {
    link: ReactElement;
    icon: LucideIcon;
    tone: CSSProperties;
    title: string;
    description?: string;
};

function Result({ link, icon: Icon, tone, title, description }: ResultProps) {
    return (
        <li>
            <Item size="sm" className="rounded-none border-0" render={link}>
                <ItemMedia variant="icon" style={tone} className="text-(--tone)">
                    <Icon />
                </ItemMedia>
                <ItemContent className="min-w-0">
                    <ItemTitle className="line-clamp-none font-mono font-normal break-all">{title}</ItemTitle>
                    {description && <ItemDescription className="break-words">{description}</ItemDescription>}
                </ItemContent>
            </Item>
        </li>
    );
}
