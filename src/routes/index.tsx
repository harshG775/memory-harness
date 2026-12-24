import { createFileRoute, Link } from "@tanstack/react-router";

import { CopyLine } from "#/components/copy-line";
import { MemoryDemo } from "#/components/memory-demo";
import { buttonVariants } from "#/components/ui/button";
import { getMcpUrl, getSession } from "#/packages/auth/auth.functions";

export const Route = createFileRoute("/")({
    loader: async () => {
        const [session, mcpUrl] = await Promise.all([getSession(), getMcpUrl()]);
        return { isSignedIn: Boolean(session), mcpUrl };
    },
    component: Home,
});

const SAFEGUARDS = [
    {
        title: "Found by meaning",
        body: "Ask about “the database switch” and your assistant finds the note, even if it never uses those words.",
    },
    {
        title: "No silent overwrites",
        body: "Every file has a version. A client working from an old one has to read it again before it can save.",
    },
    {
        title: "Deleting can be undone",
        body: "Deleted memories wait in a recycle bin. Restore them, or delete them forever from your dashboard.",
    },
    {
        title: "Readable by you",
        body: "Each memory is a markdown file in a folder you can browse. You always know what your assistants know.",
    },
];

function Home() {
    const { isSignedIn, mcpUrl } = Route.useLoaderData();

    return (
        <div className="mx-auto max-w-5xl px-4 sm:px-8">
            <header className="flex h-16 items-center justify-between">
                <span className="text-lg font-semibold tracking-tight">memory-harness</span>
                <Link to={isSignedIn ? "/dashboard" : "/sign-in"} className={buttonVariants({ variant: "outline" })}>
                    {isSignedIn ? "Dashboard" : "Sign in"}
                </Link>
            </header>

            <main className="space-y-24 pt-10 pb-24 sm:pt-16">
                <div className="space-y-12">
                    <div className="space-y-6">
                        <h1 className="font-said text-4xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-6xl">
                            Tell one assistant.
                            <br />
                            The others remember.
                        </h1>
                        <p className="max-w-xl text-lg text-muted-foreground">
                            memory-harness is one long-term memory for all your AI clients. They read and write it over
                            MCP, as plain markdown files.
                        </p>
                        <Link
                            to={isSignedIn ? "/dashboard" : "/sign-up"}
                            className={buttonVariants({ size: "lg", className: "px-5" })}
                        >
                            {isSignedIn ? "Open dashboard" : "Create your account"}
                        </Link>
                    </div>
                    <MemoryDemo />
                </div>

                <section className="grid gap-8 lg:grid-cols-[5fr_7fr]">
                    <h2 className="font-said text-3xl font-bold tracking-tight text-balance">
                        Your memory stays yours to check
                    </h2>
                    <dl className="divide-y border-y">
                        {SAFEGUARDS.map(({ title, body }) => (
                            <div key={title} className="grid gap-1 py-5 sm:grid-cols-[2fr_3fr] sm:gap-6">
                                <dt className="font-medium">{title}</dt>
                                <dd className="text-muted-foreground">{body}</dd>
                            </div>
                        ))}
                    </dl>
                </section>

                <section className="grid gap-8 lg:grid-cols-[5fr_7fr]">
                    <h2 className="font-said text-3xl font-bold tracking-tight text-balance">
                        Connect your first client
                    </h2>
                    <div className="min-w-0 space-y-6">
                        <div className="space-y-3">
                            <p>
                                In Claude Code, run this, then <code className="font-stored">/mcp</code> to sign in.
                            </p>
                            <CopyLine text={`claude mcp add --transport http memory-harness ${mcpUrl}`} />
                        </div>
                        <div className="space-y-3">
                            <p>In other clients, add this as a remote MCP server.</p>
                            <CopyLine text={mcpUrl} />
                        </div>
                    </div>
                </section>
            </main>
        </div>
    );
}
