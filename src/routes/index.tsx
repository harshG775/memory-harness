import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { BackgroundBoxes } from "#/components/background-boxes";
import { CanvasDemo } from "#/components/canvas-demo";
import { ConnectDiagram } from "#/components/connect-diagram";
import { ConnectTabs } from "#/components/connect-tabs";
import { Logo } from "#/components/logo";
import { MemoryDemo } from "#/components/memory-demo";
import { toneOf } from "#/components/memory-folders";
import { ThemeToggle } from "#/components/theme-toggle";
import { buttonVariants } from "#/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "#/components/ui/card";
import { Separator } from "#/components/ui/separator";
import { cn } from "#/lib/utils";
import { getMcpUrl, getSession } from "#/packages/auth/auth.functions";
import { embedCode } from "#/packages/canvas/embed";

export const Route = createFileRoute("/")({
    loader: async () => {
        const [session, mcpUrl] = await Promise.all([getSession(), getMcpUrl()]);
        return { isSignedIn: Boolean(session), mcpUrl };
    },
    component: Home,
});

const SECTION_LINK = cn(buttonVariants({ variant: "ghost" }), "px-3 font-normal text-muted-foreground");
const SECTION_LINKS = (
    <>
        <a href="#memory" className={SECTION_LINK}>
            Memory
        </a>
        <a href="#canvas" className={SECTION_LINK}>
            Canvas
        </a>
        <a href="#sharing" className={SECTION_LINK}>
            Sharing
        </a>
        <a href="#connect" className={SECTION_LINK}>
            Connect
        </a>
    </>
);

const SHARING_RULES = [
    "Anyone with the link can read it. Nobody can edit it.",
    "It shows the version you published until you press Update.",
    "Other sites can embed it only if you add their domain.",
    "Move the file to the recycle bin and the link stops working.",
];

// The paths the two demos on this page use, so a folder of memories looks like one.
const SAMPLE_PATHS = [
    { type: "semantic", path: "semantic/you/preferences.md" },
    { type: "semantic", path: "semantic/areas/launch.md" },
    { type: "episodic", path: "episodic/sessions/database-move.md" },
    { type: "episodic", path: "episodic/sessions/first-release.md" },
];

const SAFEGUARDS = [
    {
        title: "Found by meaning",
        body: "Ask about “the database switch” and your assistant finds the note, even if it never uses those words.",
        span: "lg:col-span-7",
        shown: (
            <div className="space-y-3">
                <p className="ml-auto w-fit rounded-lg rounded-br-sm border px-3 py-1.5 text-sm">
                    “the database switch”
                </p>
                <div style={toneOf("episodic")} className="font-stored space-y-1 rounded-lg border p-3 text-sm">
                    <p className="break-all text-(--tone)">episodic/sessions/database-move.md</p>
                    <p>- Why: slow cold starts</p>
                </div>
            </div>
        ),
    },
    {
        title: "Readable by you",
        body: "Each memory is a markdown file in a folder you can browse. You always know what your assistants know.",
        span: "lg:col-span-5",
        shown: (
            <ul className="font-stored space-y-2 text-sm">
                {SAMPLE_PATHS.map(({ type, path }) => (
                    <li key={path} style={toneOf(type)} className="break-all text-(--tone)">
                        {path}
                    </li>
                ))}
            </ul>
        ),
    },
    {
        title: "No silent overwrites",
        body: "Every file has a version. A client working from an old one has to read it again before it can save.",
        span: "lg:col-span-4",
    },
    {
        title: "Deleting can be undone",
        body: "Deleted memories and files wait in a recycle bin. Restore them, or delete them forever yourself.",
        span: "lg:col-span-4",
    },
    {
        title: "Watch it happen",
        body: "A live activity page lists what each client reads and writes as it does it, without the contents.",
        span: "lg:col-span-4",
    },
    {
        title: "Cut off any app",
        body: "See every client you’ve connected, and remove its access from your dashboard.",
        span: "lg:col-span-6",
    },
    {
        title: "Previews are boxed in",
        body: "A web page your assistant wrote runs in a sandbox. It can’t reach your account or your memory.",
        span: "lg:col-span-6",
    },
];

const CONTAINER = "mx-auto w-full max-w-6xl px-4 sm:px-6";
const HEADING = "font-said min-w-0 text-2xl leading-tight font-semibold tracking-tight text-balance lg:text-3xl";
const LEAD = "text-base text-pretty";
// One high-contrast focus outline for every control on the page.
const FOCUS =
    "**:focus-visible:outline-2 **:focus-visible:outline-offset-2 **:focus-visible:outline-foreground **:focus-visible:outline-solid";
const ACTION = "h-10 bg-foreground px-5 text-background hover:bg-foreground/85";

/** Every section under the hero has the same rule, spacing and heading. */
function Section({ id, title, lead, children }: { id: string; title: string; lead: string; children: ReactNode }) {
    return (
        <section id={id} className="border-t py-14 lg:py-20">
            <div className={cn(CONTAINER, "space-y-8")}>
                <div className="max-w-2xl space-y-3">
                    <h2 className={HEADING}>{title}</h2>
                    <p className={cn(LEAD, "text-muted-foreground")}>{lead}</p>
                </div>
                {children}
            </div>
        </section>
    );
}

function Home() {
    const { isSignedIn, mcpUrl } = Route.useLoaderData();
    const shareUrl = `${new URL(mcpUrl).origin}/public/artifacts/4b7e91c2d05a`;

    const signInLink = (
        <Link
            to={isSignedIn ? "/dashboard" : "/sign-in"}
            className={cn(buttonVariants({ variant: "outline" }), "px-4")}
        >
            {isSignedIn ? "Dashboard" : "Sign in"}
        </Link>
    );

    return (
        <div className={cn("overflow-x-clip selection:bg-primary/35", FOCUS)}>
            <header className="border-b">
                <div className={cn(CONTAINER, "flex h-14 items-center gap-6")}>
                    <Logo className="mr-auto text-base" />
                    <nav aria-label="On this page" className="flex gap-2 max-sm:hidden">
                        {SECTION_LINKS}
                    </nav>
                    {signInLink}
                </div>
            </header>

            <main>
                <div className="relative isolate">
                    <BackgroundBoxes />
                    <section
                        className={cn(CONTAINER, "grid items-center gap-10 py-14 lg:grid-cols-2 lg:gap-16 lg:py-20")}
                    >
                        <div data-quiet className="min-w-0 space-y-5">
                            <h1 className="font-said text-4xl leading-[1.1] font-semibold tracking-tight wrap-break-word text-balance sm:text-5xl">
                                Tell one assistant. The others remember.
                            </h1>
                            <p className={cn(LEAD, "max-w-md text-muted-foreground")}>
                                One long-term memory for every AI app that supports MCP.
                            </p>
                            <Link to={isSignedIn ? "/dashboard" : "/sign-up"} className={cn(buttonVariants(), ACTION)}>
                                {isSignedIn ? "Open dashboard" : "Create your account"}
                            </Link>
                        </div>
                        <MemoryDemo />
                    </section>
                </div>

                <Section
                    id="memory"
                    title="Your memory stays yours to check"
                    lead="Read what your assistants save, undo what they delete and cut off any app."
                >
                    <ul className="grid gap-3 lg:grid-cols-12">
                        {SAFEGUARDS.map(({ title, body, span, shown }) => (
                            <li key={title} className={cn("flex min-w-0", span)}>
                                <Card className="w-full justify-between gap-5 bg-transparent shadow-none [--card-spacing:--spacing(5)]">
                                    <CardHeader className="gap-2">
                                        <CardTitle className="font-said text-base leading-tight font-semibold text-balance">
                                            <h3>{title}</h3>
                                        </CardTitle>
                                        <CardDescription className="max-w-[56ch] text-sm text-pretty text-muted-foreground">
                                            {body}
                                        </CardDescription>
                                    </CardHeader>
                                    {shown && <CardContent>{shown}</CardContent>}
                                </Card>
                            </li>
                        ))}
                    </ul>
                </Section>

                <Section
                    id="canvas"
                    title="Open what they make"
                    lead="Pages, diagrams, documents and code your assistants save open in a canvas, beside the memory that mentions them. Keep several open, edit them, and see the result. Try clicking a file name."
                >
                    <CanvasDemo />
                </Section>

                <Section
                    id="sharing"
                    title="Share one file, not your memory"
                    lead="Publish a file from your dashboard to get a public link. Your assistants can’t publish anything for you."
                >
                    <dl className="space-y-6 text-sm">
                        <div className="space-y-2">
                            <dt className="text-muted-foreground">As a link</dt>
                            <dd className="font-stored wrap-anywhere">{shareUrl}</dd>
                        </div>
                        <div className="space-y-2">
                            <dt className="text-muted-foreground">On your own site</dt>
                            <dd className="font-stored rounded-lg border p-4 wrap-anywhere">
                                {embedCode(`${shareUrl}/embed`, "signup.html")}
                            </dd>
                        </div>
                    </dl>
                    <ul className="grid gap-6 text-sm sm:grid-cols-2 lg:grid-cols-4">
                        {SHARING_RULES.map((rule) => (
                            <li key={rule} className="space-y-3 text-pretty">
                                <Separator />
                                <p className="text-muted-foreground">{rule}</p>
                            </li>
                        ))}
                    </ul>
                </Section>

                <Section id="connect" title="Connect any MCP app" lead="Add one address to your app, then sign in.">
                    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
                        <ConnectDiagram />
                        <div className="min-w-0 space-y-6">
                            <ConnectTabs mcpUrl={mcpUrl} />
                            {!isSignedIn && (
                                <Link to="/sign-up" className={cn(buttonVariants(), ACTION)}>
                                    Create your account
                                </Link>
                            )}
                        </div>
                    </div>
                </Section>
            </main>

            <footer>
                <Separator />
                <div className={cn(CONTAINER, "flex flex-wrap items-center gap-x-6 gap-y-4 py-8")}>
                    <Logo className="mr-auto text-base" />
                    <nav aria-label="Footer" className="flex flex-wrap gap-2">
                        {SECTION_LINKS}
                    </nav>
                    <ThemeToggle />
                    {signInLink}
                </div>
            </footer>
        </div>
    );
}
