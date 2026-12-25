import { createFileRoute, Link } from "@tanstack/react-router";

import { CanvasDemo } from "#/components/canvas-demo";
import { CopyLine } from "#/components/copy-line";
import { Logo } from "#/components/logo";
import { MemoryDemo } from "#/components/memory-demo";
import { buttonVariants } from "#/components/ui/button";
import { getMcpUrl, getSession } from "#/packages/auth/auth.functions";
import { embedCode } from "#/packages/canvas/embed";

export const Route = createFileRoute("/")({
    loader: async () => {
        const [session, mcpUrl] = await Promise.all([getSession(), getMcpUrl()]);
        return { isSignedIn: Boolean(session), mcpUrl };
    },
    component: Home,
});

const SHARING_RULES = [
    "Anyone with the link can read it. Nobody can edit it.",
    "It shows the version you published until you press Update.",
    "Other sites can embed it only if you add their domain.",
    "Move the file to the recycle bin and the link stops working.",
];

const SAFEGUARDS = [
    {
        title: "Found by meaning",
        body: "Ask about “the database switch” and your assistant finds the note, even if it never uses those words.",
    },
    {
        title: "Readable by you",
        body: "Each memory is a markdown file in a folder you can browse. You always know what your assistants know.",
    },
    {
        title: "No silent overwrites",
        body: "Every file has a version. A client working from an old one has to read it again before it can save.",
    },
    {
        title: "Deleting can be undone",
        body: "Deleted memories and files wait in a recycle bin. Restore them, or delete them forever yourself.",
    },
    {
        title: "Watch it happen",
        body: "A live activity page lists what each client reads and writes as it does it, without the contents.",
    },
    {
        title: "Cut off any app",
        body: "See every client you've connected, and remove its access from your dashboard.",
    },
    {
        title: "Previews are boxed in",
        body: "A web page your assistant wrote runs in a sandbox. It can't reach your account or your memory.",
    },
];

const HEADING = "font-said text-3xl font-bold tracking-tight text-balance";

function Home() {
    const { isSignedIn, mcpUrl } = Route.useLoaderData();
    const shareUrl = `${new URL(mcpUrl).origin}/public/artifacts/4b7e91c2d05a`;

    return (
        <div className="mx-auto max-w-5xl px-4 sm:px-8">
            <header className="flex h-16 items-center gap-6">
                <Logo className="mr-auto" />
                <nav aria-label="On this page" className="flex gap-6 text-muted-foreground max-sm:hidden">
                    <a href="#canvas" className="hover:text-foreground">
                        Canvas
                    </a>
                    <a href="#sharing" className="hover:text-foreground">
                        Sharing
                    </a>
                    <a href="#connect" className="hover:text-foreground">
                        Connect
                    </a>
                </nav>
                <Link to={isSignedIn ? "/dashboard" : "/sign-in"} className={buttonVariants({ variant: "outline" })}>
                    {isSignedIn ? "Dashboard" : "Sign in"}
                </Link>
            </header>

            <main className="space-y-28 pt-10 pb-24 sm:pt-16">
                <div className="space-y-12">
                    <div className="space-y-6">
                        <h1 className="font-said text-4xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-6xl">
                            Tell one assistant.
                            <br />
                            The others remember.
                        </h1>
                        <p className="max-w-xl text-lg text-muted-foreground">
                            memory-harness is one long-term memory for all your AI clients. They save what they learn
                            and the files they make over MCP, and you can read, edit and share every one.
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

                <section id="canvas" className="scroll-mt-8 space-y-8">
                    <div className="space-y-3">
                        <h2 className={HEADING}>Open what they make</h2>
                        <p className="max-w-2xl text-muted-foreground">
                            Pages, diagrams, documents and code your assistants save open in a canvas, beside the memory
                            that mentions them. Keep several open, edit them, and see the result. Try clicking a file
                            name.
                        </p>
                    </div>
                    <CanvasDemo />
                </section>

                <section id="sharing" className="grid scroll-mt-8 gap-8 lg:grid-cols-[5fr_7fr]">
                    <div className="space-y-3">
                        <h2 className={HEADING}>Share one file, not your memory</h2>
                        <p className="text-muted-foreground">
                            Publish a file from your dashboard to get a public link. Your assistants can't publish
                            anything for you.
                        </p>
                    </div>
                    <div className="min-w-0 space-y-6">
                        <dl className="space-y-4">
                            <div className="space-y-2">
                                <dt className="font-medium">As a link</dt>
                                <dd className="font-stored rounded-lg border bg-muted/50 p-3 text-sm wrap-anywhere">
                                    {shareUrl}
                                </dd>
                            </div>
                            <div className="space-y-2">
                                <dt className="font-medium">On your own site</dt>
                                <dd className="font-stored rounded-lg border bg-muted/50 p-3 text-sm wrap-anywhere">
                                    {embedCode(`${shareUrl}/embed`, "signup.html")}
                                </dd>
                            </div>
                        </dl>
                        <ul className="divide-y border-y">
                            {SHARING_RULES.map((rule) => (
                                <li key={rule} className="py-3">
                                    {rule}
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                <section className="grid gap-8 lg:grid-cols-[5fr_7fr]">
                    <h2 className={HEADING}>Your memory stays yours to check</h2>
                    <dl className="divide-y border-y">
                        {SAFEGUARDS.map(({ title, body }) => (
                            <div key={title} className="grid gap-1 py-5 sm:grid-cols-[2fr_3fr] sm:gap-6">
                                <dt className="font-medium">{title}</dt>
                                <dd className="text-muted-foreground">{body}</dd>
                            </div>
                        ))}
                    </dl>
                </section>

                <section id="connect" className="grid scroll-mt-8 gap-8 lg:grid-cols-[5fr_7fr]">
                    <h2 className={HEADING}>Connect your first client</h2>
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
                        {!isSignedIn && (
                            <Link to="/sign-up" className={buttonVariants({ size: "lg", className: "px-5" })}>
                                Create your account
                            </Link>
                        )}
                    </div>
                </section>
            </main>
        </div>
    );
}
